import http from 'node:http'
import {readFile} from 'node:fs/promises'
import {promisify} from 'node:util'
import {execFile} from 'node:child_process'
import {extname} from 'node:path'
import {readParcel} from './public/files.mjs'
import {audit,nextMove} from './public/agent.mjs'
const exec=promisify(execFile)
const base='/repos/cyber6058/deadline-tree'
const dir='public/parcel/'
const publicDir=new URL('./public/',import.meta.url)
const mime={'.html':'text/html','.css':'text/css','.mjs':'text/javascript','.js':'text/javascript','.svg':'image/svg+xml','.woff2':'font/woff2','.txt':'text/plain','.png':'image/png','.mp4':'video/mp4','.json':'application/json'}
const headers={
  'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY',
  'Content-Security-Policy':"default-src 'self'; img-src 'self' blob: data:; font-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; media-src 'self' blob:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"
}
async function scan(){
  const {stdout}=await exec('sprite-env',['connectors','find','github'],{timeout:2600})
  const {match,connector}=JSON.parse(stdout)
  if(match!=='connected'||connector.provider!=='github')throw Error('Connector unavailable')
  const gateway=connector.gateway_base_url.replace(/\/$/,'')
  const get=async path=>{
    const res=await fetch(gateway+base+path,{
      redirect:'error',signal:AbortSignal.timeout(7500),
      headers:{Accept:'application/vnd.github+json','User-Agent':'deadline-tree'}
    })
    if(!res.ok) throw Error('Connector HTTP '+res.status)
    return res.json()
  }
  // No client-provided addresses or request paths. Read one commit even if main moves.
  const tree=await get('/git/trees/main?recursive=1')
  if(tree.truncated||!/^([a-f0-9]{40})$/.test(tree.sha))throw Error('Incomplete tree')
  const entries=tree.tree.filter(e=>e.type==='blob'&&e.path.startsWith(dir))
  const paths=entries.map(e=>e.path.slice(dir.length))
  if(!paths.includes('brief.txt')||paths.length>24||entries.some(e=>e.size>900000||e.mode!=='100644')||
    paths.some(p=>! /^(brief\.txt|(fixes|inbox)\/[A-Za-z0-9][A-Za-z0-9._-]{0,90})$/.test(p)))throw Error('Unexpected parcel')
  const parcel=await readParcel(paths,async p=>{
    const f=await get('/contents/'+dir+p+'?ref='+tree.sha)
    if(f.sha!==entries.find(e=>e.path===dir+p).sha||f.encoding!=='base64')throw Error('File changed')
    return Buffer.from(f.content,'base64')
  })
  const report=audit(parcel.brief,parcel.files)
  const actions=report.snags.map(r=>({rule:r.id,replacement:nextMove(r,parcel.files,parcel.spares)?.name||null}))
  return {...parcel,sha:tree.sha,checked:new Date().toISOString(),actions,readCount:entries.length}
}
let cache,until=0
function sample(){
  if(!cache||Date.now()>until){
    until=Date.now()+60000
    cache=scan().catch(e=>{
      console.warn('Live check unavailable:',e.code||e.message)
      throw e
    })
  }
  return cache
}
const server=http.createServer(async(req,res)=>{
  function send(code,data,type='text/plain'){
    res.writeHead(code,{...headers,'Content-Type':type,'Cache-Control':'no-store'})
    res.end(req.method==='HEAD'?null:data)
  }
  try{
    if(!['GET','HEAD'].includes(req.method))return send(405,'Read only')
    const path=req.url.split('?')[0]
    if(path==='/api/audit'){
      try{return send(200,JSON.stringify(await sample()),mime['.json'])}
      catch{return send(503,'{"error":"Live check unavailable"}',mime['.json'])}
    }
    const file=path==='/'?'index.html':path.slice(1)
    const type=mime[extname(file)]
    if(!type||!/^([a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_.-]+$/.test(file)||file.includes('..'))return send(404,'Missing')
    return send(200,await readFile(new URL(file,publicDir)),type)
  }catch{return send(404,'Missing')}
})
const port=Number(process.env.PORT||8080)
server.listen(port,process.env.HOST||'127.0.0.1',()=>console.log('Deadline Tree on port '+port))
