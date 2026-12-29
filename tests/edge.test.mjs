import test from 'node:test'
import assert from 'node:assert/strict'
import { createWorker } from '../apps/edge/http.mjs'
const origin='https://ocm.example', img='data:image/png;base64,AAAA'
const payload={provider:'openai',model:'gpt-image-2',key:'synthetic-not-real',prompt:'Blue body',images:[img]}
const request=(path,body,headers={})=>new Request(origin+path,body===undefined?{headers}:{method:'POST',headers:{'content-type':'application/json',...headers},body:JSON.stringify(body)})
test('Edge adapter: same-origin BYOK edit and identification, provider failures never leak secrets',async()=>{
  let calls=[]
  const edge=createWorker({},async(url,init)=>{calls.push(url);assert.equal(init.redirect,'error');if(url.endsWith('/responses'))return Response.json({output:[{type:'message',content:[{type:'output_text',text:JSON.stringify({make:'BMW',model:'M4',generation:'',trim:'',year:''})}]}]});return Response.json({data:[{b64_json:'AAAA'}]})})
  assert.equal((await edge.fetch(request('/health'))).status,200)
  assert.equal((await edge.fetch(request('/api/providers'))).status,200)
  assert.equal((await edge.fetch(request('/api/edit',payload,{'origin':'https://evil.example'}))).status,403)
  assert.equal((await edge.fetch(request('/api/edit',{...payload,provider:'custom'}))).status,400)
  assert.equal((await edge.fetch(request('/api/edit',{...payload,images:['https://evil.example/photo.png']}))).status,400)
  assert.equal(calls.length,0)
  const r=await edge.fetch(request('/api/edit',payload));assert.equal(r.status,200);assert.equal(r.headers.get('cache-control'),'no-store');assert.equal((await r.json()).image,img)
  const id=await edge.fetch(request('/api/identify',{provider:'openai',key:payload.key,image:img}));assert.equal(id.status,200);assert.equal((await id.json()).model,'M4')
  assert.deepEqual(calls,['https://api.openai.com/v1/images/edits','https://api.openai.com/v1/responses'])
  const failing=createWorker({},async()=>Response.json({secret:payload.key},{status:401})); const bad=await failing.fetch(request('/api/edit',payload));assert.equal(bad.status,401);assert(!(await bad.text()).includes(payload.key))
})
test('Edge adapter streams partial/final image and no provider diagnostic',async()=>{
  const edge=createWorker({},async()=>new Response('data: '+JSON.stringify({type:'image_edit.partial_image',b64_json:'AAAA',debug:'private'})+'\n'+'data: '+JSON.stringify({type:'image_edit.completed',b64_json:'AAAA'})+'\n',{headers:{'content-type':'text/event-stream'}}))
  const r=await edge.fetch(request('/api/edit',{...payload,progress:true}));assert.equal(r.status,200);assert.match(r.headers.get('content-type'),/ndjson/);assert.deepEqual((await r.text()).trim().split('\n').map(JSON.parse),[{image:img,done:false},{image:img,done:true}])
})
test('Edge adapter retains public catalog allowlist and binary response',async()=>{
  const calls=[]
  const edge=createWorker({},async(url,init)=>{calls.push(url);assert.equal(init.redirect,'error');if(url.endsWith('.jpg'))return new Response('reference',{headers:{'content-type':'image/jpeg'}});return Response.json([{id:123,name:'OZ RACING 7.00×15.00',sku:'ABC',permalink:'https://dkperformance.co.uk/shop/wheel/oz/',is_purchasable:true,prices:{price:'24998',currency_minor_unit:2,currency_code:'GBP'},images:[{src:'https://cdn.boughtofeed.co.uk/images/wheels/brands/oz/1.jpg'}]}],{headers:{'x-wp-totalpages':'5'}})})
  assert.equal((await edge.fetch(request('/api/catalog',{store:'https://evil.test'}))).status,400)
  assert.equal((await edge.fetch(request('/api/part-photo?store=dk&path=..%2Fsecret.jpg'))).status,400)
  assert.equal((await edge.fetch(request('/api/product',{url:'http://127.0.0.1/'}))).status,400)
  assert.equal(calls.length,0)
  const r=await edge.fetch(request('/api/catalog',{store:'dk',q:'oz',page:2}));assert.equal(r.status,200)
  const {results,more}=await r.json();assert.equal(results[0].item.price,249.98);assert.equal(more,true)
  const photo=await edge.fetch(request(results[0].image));assert.equal(photo.status,200);assert.equal(photo.headers.get('content-type'),'image/jpeg');assert.equal(await photo.text(),'reference')
})
test('Edge serves real assets, no directory browsing or open proxy',async()=>{
  const edge=createWorker({'/index.html':['text/html','aGk=','test'],'/try/index.html':['text/html','aGk=','demo']})
  const r=await edge.fetch(request('/'));assert.equal(await r.text(),'hi');assert.match(r.headers.get('content-security-policy'),/frame-ancestors 'none'/)
  assert.equal((await edge.fetch(request('/try'))).status,308);assert.equal((await edge.fetch(request('/try/?from=press'))).status,200)
  assert.equal((await edge.fetch(request('/.env'))).status,404);assert.equal((await edge.fetch(request('/api/edit',payload,{'sec-fetch-site':'cross-site'}))).status,403)
  assert.equal((await edge.fetch(request('/api/undefined'))).status,404)
})
