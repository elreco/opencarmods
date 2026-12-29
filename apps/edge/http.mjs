import { registerStores } from '../server/stores.mjs'
import { productURL, fetchProduct } from '../server/product.mjs'
import { identify, identification } from '../../packages/core/identify.mjs'
import { buildRequest, defaults, relay, unpack } from '../../packages/core/providers.mjs'
import { frames } from '../server/frames.mjs'

// A same-origin, bounded, stateless HTTP adapter for Workers. All credentials
// belong to the caller. Never keep keys, photos or provider errors in logs.
const CSP = "default-src 'self'; media-src 'self' blob:; img-src 'self' data: blob:; font-src 'self' data:; worker-src 'self' blob:; connect-src 'self' https://openrouter.ai; frame-ancestors 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'self'; form-action 'self'"
const standard = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
  'X-Frame-Options': 'DENY',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
}
const json = (body,status=200,extra={}) => Response.json(body,{status,headers:{...standard,'Cache-Control':'no-store',...extra}})
const fail = (status,message) => json({error:message},status)
async function boundedJSON(req,max) {
  if (!req.headers.get('content-type')?.toLowerCase().startsWith('application/json')) throw Error('content type')
  const declared=Number(req.headers.get('content-length'))
  if(declared>max) throw new RangeError('size')
  const reader=req.body?.getReader()
  if(!reader) throw Error('no body')
  let size=0; const chunks=[]
  try {
    while(true){const {value,done}=await reader.read();if(done)break;size+=value.length;if(size>max){await reader.cancel();throw new RangeError('size')};chunks.push(value)}
  } finally {reader.releaseLock()}
  const bytes=new Uint8Array(size);let offset=0
  for(const c of chunks){bytes.set(c,offset);offset+=c.length}
  return JSON.parse(new TextDecoder().decode(bytes))
}
const decode = b64 => {
  if(typeof Uint8Array.fromBase64==='function')return Uint8Array.fromBase64(b64)
  const str=atob(b64), bytes=new Uint8Array(str.length)
  for(let i=0;i<str.length;i++)bytes[i]=str.charCodeAt(i)
  return bytes
}
const streamFrames = body => {
  const gen=frames(body)[Symbol.asyncIterator](), enc=new TextEncoder()
  return new ReadableStream({
    async pull(ctrl){ try {const {value,done}=await gen.next();if(done)ctrl.close();else ctrl.enqueue(enc.encode(value))} catch {ctrl.error(Error('Image provider unavailable'))} },
    async cancel(){await gen.return?.()}
  })
}
export function createWorker(assets={},transport=fetch) {
  const routes=new Map(), buckets=new Map(), active=new Map()
  // Keep the original fixed-site catalog handler and validation. Adapt only
  // its Fastify request/reply interface, not its permitted destinations.
  registerStores({route(route){routes.set(route.method+' '+route.url,route)}},transport)
  function limited(req,path,max) {
    // CF-Connecting-IP is supplied by the edge. Bound memory and requests per isolate.
    const now=Date.now(), key=(req.headers.get('cf-connecting-ip')||'unknown')+' '+path
    const old=buckets.get(key); const item=old&&old.until>now?old:{count:0,until:now+60000}
    if(item.count>=max)return true
    if(buckets.size>=4096&&!buckets.has(key)){for(const [k,v] of buckets){if(v.until<=now)buckets.delete(k)};if(buckets.size>=4096)return true}
    item.count++;buckets.set(key,item);return false
  }
  async function storeRoute(req,url,route) {
    let code=200, headers=new Headers({...standard,'Cache-Control':'no-store'}), output
    const res={
      raw:{once(event,cb){if(event==='close')req.signal.addEventListener('abort',cb,{once:true})}},
      code(status){code=status;return this},
      header(name,value){headers.set(name,value);return this},
      type(value){headers.set('Content-Type',value);return this},
      send(value){output=value;return this},
    }
    const value=await route.handler({headers:Object.fromEntries(req.headers),query:Object.fromEntries(url.searchParams),body:req.method==='POST'?await boundedJSON(req,route.bodyLimit):undefined},res)
    const result=output===undefined?value:output
    if(result instanceof Uint8Array)return new Response(result,{status:code,headers})
    return json(result===res||result===undefined?null:result,code,Object.fromEntries(headers))
  }
  return {async fetch(req,env={}) {
    const url=new URL(req.url),path=url.pathname
    if(path==='/health'&&req.method==='GET')return json({ok:true,version:'1.2.0'})
    if(path==='/api/providers'&&req.method==='GET')return json(defaults)
    if(path.startsWith('/api/')) {
      if(req.headers.get('sec-fetch-site')==='cross-site'||(req.headers.has('origin')&&req.headers.get('origin')!==url.origin))return fail(403,'Origin')
      const route=routes.get(req.method+' '+path)
      if(!route&&!(req.method==='POST'&&['/api/edit','/api/identify','/api/product'].includes(path)))return fail(404,'Not found')
      if(limited(req,path,route?.config?.rateLimit?.max||(path==='/api/identify'?8:path==='/api/product'?24:15)))return fail(429,'Busy')
      const maxActive=path==='/api/edit'?3:route?24:6, count=active.get(path)||0
      if(count>=maxActive)return fail(429,'Busy')
      active.set(path,count+1)
      try {
        if(route)return await storeRoute(req,url,route)
        const limit=path==='/api/product'?2048:path==='/api/identify'?3000000:16*1024*1024
        const input=await boundedJSON(req,limit)
        const signal=AbortSignal.any([req.signal,AbortSignal.timeout(path==='/api/edit'?210000:path==='/api/product'?15000:60000)])
        if(path==='/api/product'){
          let target;try{target=productURL(input?.url)}catch{return fail(400,'Invalid request')}
          try{return json(await fetchProduct(transport,target,signal))}catch{return fail(502,'Unavailable')}
        }
        if(path==='/api/identify'){
          const parsed=identification.safeParse(input);if(!parsed.success)return fail(400,'Invalid request')
          try{return json(await identify(transport,parsed.data,signal))}catch{return fail(502,'Unavailable')}
        }
        const parsed=relay.safeParse(input)
        if(!parsed.success||parsed.data.provider==='custom')return fail(400,'Invalid request')
        let target,init; try{[target,init]=buildRequest(parsed.data)}catch{return fail(400,'Invalid request')}
        try {
          const r=await transport(target,{...init,signal})
          if(!r.ok){await r.body?.cancel();return fail(r.status>=400&&r.status<=599?r.status:502,'Provider rejected request')}
          if(parsed.data.provider==='openai'&&parsed.data.progress&&r.headers.get('content-type')?.includes('text/event-stream'))return new Response(streamFrames(r.body),{headers:{...standard,'Content-Type':'application/x-ndjson','Cache-Control':'no-store','X-Accel-Buffering':'no'}})
          return json(unpack(parsed.data.provider,await r.json()))
        }catch(e){return fail(e.name==='TimeoutError'?504:502,'Image provider unavailable')}
      }catch(e){return fail(e instanceof RangeError?413:400,'Invalid request')}
      finally{active.set(path,Math.max(0,(active.get(path)||1)-1))}
    }
    if(req.method!=='GET'&&req.method!=='HEAD')return fail(405,'Method not allowed')
    if(path==='/try')return Response.redirect(url.origin+'/try/'+url.search,308)
    const key=path.endsWith('/')?path+'index.html':path
    const asset=Object.hasOwn(assets,key)?assets[key]:null
    if(!asset)return fail(404,'Not found')
    const [type,b64,hash]=asset
    const policy=/^\/assets\/car\.worker-[\w-]+\.js$/.test(path)?CSP.replace("script-src 'self'","script-src 'self' 'wasm-unsafe-eval'"):CSP
    const headers={...standard,'Content-Type':type,'Content-Security-Policy':policy,'Cache-Control':path.startsWith('/assets/')?'public, max-age=31536000, immutable':path==='/sw.js'||type.startsWith('text/html')?'no-cache':'public, max-age=3600',ETag:'"'+hash+'"'}
    if(req.headers.get('if-none-match')===headers.ETag)return new Response(null,{status:304,headers})
    return new Response(req.method==='HEAD'?null:decode(b64),{headers})
  }}
}
