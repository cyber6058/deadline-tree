import {audit,nextMove,receipt} from './agent.mjs'
import {localFile,example,readParcel} from './files.mjs'
import {knit} from './knit.mjs'
const $=id=>document.getElementById(id)
const el=(tag,text,cl='')=>{const e=document.createElement(tag);e.textContent=text;e.className=cl;return e}
const icon=name=>{
  const e=document.createElementNS('http://www.w3.org/2000/svg','svg')
  const u=document.createElementNS(e.namespaceURI,'use');u.setAttribute('href','#'+name);e.append(u);return e
}
let sample,state,report,active,urgent=false,rush=false
const liveSite='https://deadline-tree-caov5.sprites.app/'
const own=()=>state?.private
const clock=()=>{
  if(!state)return
  const left=state.deadline?Math.max(0,Math.ceil((state.deadline-Date.now())/1000)):null
  const next=left!==null&&left<=60
  const pad=n=>String(Math.floor(n)).padStart(2,'0')
  $('count').textContent=left===null?'Not set':!left?'Time’s up':(left>=86400?Math.floor(left/86400)+'d ':'')+pad(left/3600%24)+':'+pad(left/60%60)+':'+pad(left%60)
  $('art').classList.toggle('urgent',next)
  if(next!==urgent){urgent=next;paint()}
}
const paint=()=>knit(report.snags,active,id=>select(id,true),urgent)
function select(id,scroll=false) {
  active=id
  render()
  if(scroll&&innerWidth<=755)document.querySelector('.sel')?.scrollIntoView({block:'center'})
}
function showStatus(){
  const privateMode=own()
  $('via').textContent=privateMode?'On this device · No upload':sample?.sha?'Fly Sprite · GitHub connected':sample?'Offline sample · See source':'Reading the demo folder…'
  $('dot').className=privateMode?'private':sample?.sha?'live':''
}
function render(){
  report=audit(state.brief,state.files)
  const {rows,snags,passed}=report
  if(!snags.some(r=>r.id===active))active=snags[0]?.id
  const n=snags.length
  $('headline').replaceChildren()
  if(n)$('headline').append(el('em',n+' '),n===1?'snag left.':'snags left.')
  else $('headline').textContent='Tree lit!'
  $('name').textContent=own()?'YOUR SUBMISSION':'MIDNIGHT MITTEN'
  $('mode').textContent=own()?'PRIVATE':'DEMO'
  $('lede').textContent=n?('I checked '+state.files.length+' files against '+rows.length+' rules. Pick a stocking to see what needs fixing.'):'Every file check passed. The sweater can relax.'
  $('checks').replaceChildren()
  snags.forEach((s,i)=>{
    const sel=s.id===active
    const group=el('article','','issue'+(sel?' sel':''))
    const button=el('button','','pick')
    button.setAttribute('aria-expanded',String(sel))
    button.append(el('span',i+1,'badge'),el('span',s.title,'title'),el('span',s.note,'note'))
    button.onclick=()=>select(s.id)
    group.append(button)
    if(sel){
      const detail=el('div','','detail')
      detail.append(el('p','“'+s.text+'”','quote'),el('p',s.detail,'proof'))
      const action=state.actions?.find(a=>a.rule===s.id)
      const candidate=nextMove(s,state.files,action?state.spares.filter(f=>f.name===action.replacement):state.spares)
      const label=candidate?(candidate.seconds?'Use the '+candidate.seconds+'-second cut':candidate.width?'Use the '+candidate.width+' × '+candidate.height+' poster':'Add '+candidate.name):own()?'Update brief or files':'Review the brief'
      const fix=el('button',own()&&candidate?'Preview backup · '+candidate.name:label)
      fix.id='fix';fix.append(icon('arrow'))
      fix.onclick=()=>candidate?swap(s,candidate):own()?personal():brief()
      detail.append(fix); group.append(detail)
    }
    $('checks').append(group)
  })
  $('ready').hidden=n>0
  $('success').textContent=own()?'Preview only. Apply any backup swaps to the actual files yourself. Review the full brief before entering.':'All five checks passed. Try your own entry or save this sample report.'
  $('passCount').replaceChildren(icon('tick'),passed+' of '+rows.length+' checks passed')
  $('passList').replaceChildren()
  for(const r of rows.filter(r=>r.status==='ok')){
    const line=el('div','','pass')
    line.append(el('span',r.title),el('span',r.note))
    $('passList').append(line)
  }
  if(!passed)$('passList').append(el('p','No passing checks yet.'))
  $('own').lastChild.textContent=own()?'Update files':'Check my files'
  $('reset').lastChild.textContent=own()?'Back to demo':'Restart demo'
  $('rush').hidden=own()
  $('rush').lastChild.textContent=rush?'Normal time':'Last minute'
  $('clockLabel').textContent=own()?'YOUR DEADLINE':'DEMO DEADLINE'
  $('report').disabled=false
  showStatus();clock();paint()
}
function swap(s,replacement){
  state.files=state.files.filter(f=>f.name!==replacement.name&&f.name!==s.file).concat(replacement)
  state.log.push('Rechecked '+s.title.toLowerCase()+' using '+replacement.name+(own()?' from the backup selection.':' from the sample fixes folder.'))
  active=undefined
  render()
  $('announce').textContent=s.title+' rechecked. '+report.snags.length+' outstanding.'
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
    $('art').animate([{transform:'rotate(0)'},{transform:'rotate(1.5deg)'},{transform:'rotate(-1deg)'},{transform:'rotate(0)'}],{duration:420})
  if(!report.snags.length&&innerWidth<=755)$('art').scrollIntoView({block:'start'})
}
function demo(){
  if(!sample)return
  active=undefined;rush=false
  state={...sample,files:[...sample.files],log:[],deadline:Date.now()+3694000}
  $('passed').open=false
  render()
}
function openPanel(title,edit=false){
  $('dialogTitle').textContent=title;$('formBox').hidden=!edit
  $('info').replaceChildren()
  $('panel').showModal()
}
function link(label,href){
  const a=el('a',label);a.href=href;a.target='_blank';a.rel='noopener';return a
}
function brief(){
  if(!state)return
  openPanel(own()?'Your brief':'Midnight Mitten')
  const box=$('info')
  box.append(el('p',own()?'Files selected for this local check.':'A fictional film festival entry. The sample folder has a first cut and three replacement files.'))
  const list=el('ol','')
  report.rows.forEach(row=>list.append(el('li',row.text+' — '+(row.status==='ok'?'Passed':row.note))))
  box.append(list,el('h3','Checked files'))
  for(const f of state.files)box.append(el('p',[f.name,(f.bytes/1000).toFixed(1)+' KB',f.seconds&&f.seconds+' s',f.width&&f.width+' × '+f.height,f.words&&f.words+' words'].filter(Boolean).join(' · ')))
  if(!own())box.append(link('Inspect the demo files ↗','https://github.com/cyber6058/deadline-tree/tree/main/public/parcel'))
}
function log(){
  openPanel('How the check ran')
  const box=$('info')
  if(own())box.append(el('p','Private mode. Your files and rules were checked in this tab. There is no upload, account or cloud storage.'))
  else if(sample?.sha){
    box.append(el('p','A Fly Sprite used its GitHub connector to read '+sample.readCount+' sample files at '+new Date(sample.checked).toLocaleString()+'. The result is cached for one minute.'),
      link('Inspect this snapshot ↗','https://github.com/cyber6058/deadline-tree/tree/'+sample.sha+'/public/parcel'),
      el('p','The agent proposed '+sample.actions.filter(r=>r.replacement).length+' replacements. Changes are previewed only in this tab.'))
  }else{
    box.append(el('p','This is the bundled demo. It runs the same file checks locally. No live repository check is claimed.'),link('Open the Fly Sprite ↗',liveSite))
  }
  box.append(el('p','A small text classifier labels each rule. File headers, size, dimensions, duration and word counts are checked separately. Review any content requirements and deadlines yourself.'))
  state?.log.forEach(v=>box.append(el('p',v)))
  box.append(link('Read the source ↗',$('repo').href))
}
function personal(){
  if(!state)return
  openPanel('Check my files',true)
  $('rules').value=state.brief;$('when').value=own()?state.when:''
  $('fileState').textContent=own()?'Choose the full updated batch. This replaces the current file selection.':''
  $('files').value='';$('spares').value=''
}
$('form').onsubmit=async e=>{
  e.preventDefault()
  const brief=$('rules').value.trim()
  const files=[...$('files').files]
  const when=$('when').value, backups=[...$('spares').files]
  if(!brief||brief.split('\n').filter(s=>s.trim()).length>12||files.length+backups.length>24){
    $('fileState').textContent='Use 1–12 rules and at most 24 files.';return
  }
  $('run').disabled=true
  try{
    const metadata=[],spares=[]
    for(const file of files)metadata.push(await localFile(file))
    for(const file of backups)spares.push(await localFile(file))
    if(!$('panel').open)return
    state={private:true,brief,files:metadata,spares,log:[],when,deadline:when?+new Date(when):null,source:'Private browser check'}
    $('files').value='';$('spares').value='';$('passed').open=false;active=undefined;render();$('panel').close()
  }catch{$('fileState').textContent='Could not read this selection. Choose your files again.'}
  finally{$('run').disabled=false}
}
$('panel').addEventListener('click',e=>{if(e.target===$('panel')&&e.clientX<$('panel').getBoundingClientRect().left)$('panel').close()})
$('closeBtn').onclick=()=>$('panel').close()
$('own').onclick=personal;$('brief').onclick=brief;$('reset').onclick=demo;$('audit').onclick=log
$('report').onclick=()=>{
  if(!state)return
  const text=receipt(state)+'\n'+state.log.join('\n')
  const url=URL.createObjectURL(new Blob([text],{type:'text/plain'})),a=document.createElement('a')
  a.download='deadline-tree-check.txt';a.href=url;a.click();setTimeout(()=>URL.revokeObjectURL(url),5000)
}
$('rush').onclick=()=>{
  rush=!rush;state.deadline=Date.now()+(rush?59000:3694000);render()
}
async function start(){
  $('report').disabled=true
  const bundle=await readParcel(example,async p=>{
    const r=await fetch('./parcel/'+p)
    if(!r.ok)throw Error('Missing sample')
    return new Uint8Array(await r.arrayBuffer())
  })
  sample={...bundle,source:'Bundled sample · offline file check'}
  demo()
  setInterval(clock,1000)
  if(location.hostname.endsWith('github.io'))return
  try{
    const r=await fetch('./api/audit',{signal:AbortSignal.timeout(14000)})
    if(!r.ok)return
    const live=await r.json()
    if(!live.sha||!live.files?.length||!Array.isArray(live.actions))return
    const same=live.brief===sample.brief&&[...live.files,...live.spares].every(f=>
      [...sample.files,...sample.spares].some(v=>v.name===f.name&&v.bytes===f.bytes))
    sample={...live,source:'Fly Sprite · GitHub tree '+live.sha}
    if(!own()&&(!state.log.length||same)){
      const keep=state.log.length>0?{files:state.files}:{}
      state={...state,...sample,...keep};render()
    }
  }catch{/* Leave the visibly labelled offline path usable. */}
}
start().catch(()=>{$('headline').textContent='Check interrupted.';$('lede').textContent='Could not load the sample. Refresh to try again.'})
