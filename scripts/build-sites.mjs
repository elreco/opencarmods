import { readdir, readFile, mkdir, writeFile } from 'node:fs/promises'
import { resolve, extname, relative } from 'node:path'
import { createHash } from 'node:crypto'
import { build } from 'esbuild'
const root=resolve('apps/web/dist')
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'application/javascript; charset=utf-8','.json':'application/json','.webmanifest':'application/manifest+json','.xml':'application/xml','.txt':'text/plain; charset=utf-8','.svg':'image/svg+xml','.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2','.wasm':'application/wasm','.bin':'application/octet-stream'}
const assets={}
for(const entry of await readdir(root,{recursive:true,withFileTypes:true})){
  if(!entry.isFile())continue
  const path=resolve(entry.parentPath||entry.path,entry.name)
  const name='/'+relative(root,path).replaceAll('\\','/')
  const data=await readFile(path)
  assets[name]=[types[extname(name)]||'application/octet-stream',data.toString('base64'),createHash('sha256').update(data).digest('hex').slice(0,20)]
}
await writeFile('apps/edge/assets.generated.mjs','export default '+JSON.stringify(assets))
await mkdir('dist/server',{recursive:true})
await build({entryPoints:['apps/edge/index.mjs'],bundle:true,minify:true,format:'esm',platform:'browser',target:'es2022',outfile:'dist/server/index.js',legalComments:'none'})
console.log(Object.keys(assets).length+' embedded public assets')
