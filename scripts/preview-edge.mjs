import { createServer } from 'node:http'
import { Readable } from 'node:stream'
import site from '../dist/server/index.js'
const s=createServer(async(req,res)=>{
  try{
    const origin='http://127.0.0.1:'+process.env.OCM_EDGE_PORT
    const input=new Request(origin+req.url,{method:req.method,headers:req.headers,...(!['GET','HEAD'].includes(req.method)&&{body:Readable.toWeb(req),duplex:'half'})})
    const r=await site.fetch(input)
    res.writeHead(r.status,Object.fromEntries(r.headers))
    if(r.body) Readable.fromWeb(r.body).pipe(res);else res.end()
  }catch{res.writeHead(500).end()}
})
s.listen(Number(process.env.OCM_EDGE_PORT),'127.0.0.1',()=>console.log('Edge local '+process.env.OCM_EDGE_PORT))
