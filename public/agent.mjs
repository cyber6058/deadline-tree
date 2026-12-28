// A small intent model + verifiable constraints. Everything needed for a private check
// runs in this module, including training. No model downloads or hidden network calls.
const training = {
  movie: ['a short movie or video clip','submit film teaser','demo trailer recording','screencast seconds duration','trailer video mp4 webm movie'],
  art: ['send the poster','cover photo thumbnail artwork','image illustration graphic still','pixels wide resolution height','screenshot banner png jpg poster'],
  ai: ['artificial intelligence declaration','generative tools','describe use of ai','ai disclosure statement tools','model prompt report automation'],
  credits: ['team credits acknowledgements','cast crew contributors','names list of creators','attribution credits author'],
  pitch: ['synopsis pitch outline','logline summary description','text words abstract short synopsis','written story blurb'],
  docs: ['readme instructions setup guide','installation how to run','project documentation readme']
}
const tokens = s => s.toLowerCase().match(/[a-z]+/g) || []
// Multinomial naive Bayes with smoothing and uniform class priors. A weak
// prediction can suggest a label but can never waive a file requirement.
const vocabulary = new Set(tokens(Object.values(training).flat().join(' ')))
const models = Object.entries(training).map(([k,rows]) => {
  const ws=tokens(rows.join(' ')), counts=new Map()
  for(const w of ws) counts.set(w,(counts.get(w)||0)+1)
  return [k,w=>Math.log(((counts.get(w)||0)+.3)/(ws.length+.3*vocabulary.size))]
})
export function predict(s) {
  const words=tokens(s).filter(w=>vocabulary.has(w))
  if(!words.length) return 'file'
  const scores=models.map(([kind,log])=>[kind,words.reduce((sum,w)=>sum+log(w),0)])
                       .sort((a,b)=>b[1]-a[1])
  return scores[0][1]-scores[1][1]>.55 ? scores[0][0] : 'file'
}
const formats=['mp4','webm','png','jpg','jpeg','txt','md','pdf','zip']
const titles={movie:'Trailer',art:'Poster',ai:'AI disclosure',credits:'Credits',pitch:'Synopsis',docs:'Readme',file:'Attachment'}
const extension=name=>name.toLowerCase().split('.').pop()
const clean=s=>s.trim().replace(/^[-•*]\s*/,'').trim()
export function parse(line,id) {
  const text=clean(line), kind=predict(text), lower=text.toLowerCase()
  const names=lower.match(/[\w-]+\.(?:mp4|webm|png|jpe?g|txt|md|pdf|zip)\b/g)||[]
  const exts=[...new Set(lower.match(/\b(?:mp4|webm|png|jpe?g|txt|md|pdf|zip)\b/g)||[])]
  const size=lower.match(/(\d+)\s*[x×]\s*(\d+)/)
  const values=[...lower.matchAll(/(\d+(?:\.\d+)?)\s*(seconds?|secs?|s|minutes?|mins?|words?|mb|kb)\b/g)]
  const limits=values.map(m=>{
    const unit=m[2], scale=unit==='mb'?1e6:unit==='kb'?1e3:unit.startsWith('min')?60:1
    const before=lower.slice(0,m.index).trim()
    const op=/\b(?:at least|minimum|min|no less than)$/.test(before)?'min':
       /\b(?:under|below|less than|shorter than)$/.test(before)&&!before.endsWith('no less than')?'lt':
       /\b(?:exactly)$/.test(before)?'eq':'max'
    return {key:unit.startsWith('w')?'words':unit.endsWith('b')?'bytes':'seconds',op,n:+m[1]*scale,label:m[0]}
  })
  if(size)for(const [key,n] of [['width',+size[1]],['height',+size[2]]]){
    const op=/at least|minimum/.test(lower)?'min':/at most|maximum/.test(lower)?'max':'eq'
    limits.push({key,n,op,label:n+' px'})
  }
  const title=kind==='file' ? (names[0]||exts[0]?.toUpperCase()||'Manual review') : titles[kind]
  // Unknown, compound, negative or ambiguous rules are surfaced to the human.
  let review=!exts.length||exts.length>1||names.length>1||
    /\b(optional|forbidden|not permitted|not allowed|do not|don't|or|not include|more than one|multiple|less than or equal|exactly two|two|three|ratio|fps|dpi|signed|license|licensed|copyright|consent|subtitles?|watermark|dated|landscape|portrait|before|between|after|longer than \d+ (?:and|but))\b/i.test(text)
  const unparsed=lower.replace(/[\w-]+\.(?:mp4|webm|png|jpe?g|txt|md|pdf|zip)\b/g,'')
    .replace(/\b(?:mp4|webm|png|jpe?g|txt|md|pdf|zip)\b/g,'').replace(/\d+\s*[x×]\s*\d+/g,'')
    .replace(/\d+(?:\.\d+)?\s*(seconds?|secs?|s|minutes?|mins?|words?|mb|kb)\b/g,'')
  if(/\d/.test(unparsed)||values.some(v=>!/\b(at most|no longer than|maximum|max|at least|minimum|min|under|below|less than|shorter than|exactly|up to|no more than|no less than)\s*$/.test(lower.slice(0,v.index)))) review=true
  if(!names.length&&['md','txt','pdf'].includes(exts[0])&&kind!=='file') review=true
  return {id,text,kind,title,name:names[0],ext:exts[0],limits,review}
}
export function plan(brief){
  return brief.split(/\r?\n/).filter(line=>clean(line)).map(parse)
}
const nice=n=>Number(n.toFixed(3))
const noun=(k,v)=>({seconds:nice(v)+' s',width:v+' px wide',height:v+' px tall',words:v+' words',bytes:v+' bytes'}[k])
function check(rule,files) {
  const {name,ext,limits,review}=rule
  const need=name||'.'+ext
  if(review) return {status:'review',note:'Needs a human check',detail:'Use one explicit filename or one file format on each line. Check qualitative conditions yourself.'}
  const matches=files.filter(f=> name ? f.name.toLowerCase()===name : extension(f.name)===ext)
  if(!matches.length) return {status:'missing',note:need+' missing',detail:'No matching file in this folder. Include '+need+' and check again.'}
  if(matches.length>1) return {status:'review',note:matches.length+' matches',detail:'Name the exact file in your brief to resolve this ambiguity.'}
  const f=matches[0], info={file:f.name}
  if(!f.bytes||f.invalid) return {...info,status:'bad',note:f.bytes?'Format mismatch':'Empty file',detail:f.invalid||'Add a nonempty file.'}
  for(const {key,n,op,label} of limits){
    const value=f[key]
    if(!Number.isFinite(value)) return {...info,status:'review',note:'Unreadable '+key,detail:'Could not measure '+key+' in this file.'}
    const pass=op==='min'?value>=n:op==='lt'?value<n:op==='eq'?value===n:value<=n
    if(pass)continue
    const expectation=({min:'at least ',lt:'under ',eq:'exactly ',max:'at most '})[op]+label
    const diff=nice(Math.abs(value-n))
    const note=key==='seconds'&&op==='max'?diff+' s too long':
      (key==='width'||key==='height')&&op==='min'?diff+' px too '+(key==='width'?'narrow':'short'):noun(key,value)
    return {...info,status:'bad',note,detail:f.name+' is '+noun(key,value)+'. It must be '+expectation+'.'}
  }
  return {...info,status:'ok',note:Number.isFinite(f.seconds)?nice(f.seconds)+' s':f.width?f.width+' × '+f.height:f.name,detail:f.name+' passed the file checks.'}
}
export function audit(brief,files){
  const rows=plan(brief).map(r=>({...r,...check(r,files)}))
  if(!rows.length) rows.push({...parse('',0),status:'review',note:'No rules found',detail:'Enter at least one line in the brief.'})
  const snags=rows.filter(r=>r.status!=='ok')
  return {rows,snags,passed:rows.length-snags.length}
}
export function nextMove(row,files,spares){
  // Seek a single replacement that passes this rule, never accepting a file on name alone.
  return spares.find(candidate=>{
    if(row.status==='ok'||row.status==='review')return false
    const remaining=files.filter(f=>f.name!==candidate.name&&f.name!==row.file)
    return check(row,remaining).status!=='ok' && check(row,[...remaining,candidate]).status==='ok'
  })
}
export function receipt({brief,files,source,deadline},time=new Date()){
  const {rows,snags,passed}=audit(brief,files)
  return ['DEADLINE TREE  /  PREFLIGHT',time.toISOString(),source,deadline?'Deadline: '+new Date(deadline).toISOString():'No deadline set',
    passed+'/'+rows.length+' file checks passed',...rows.flatMap(r=>['',r.status.toUpperCase()+'  '+r.text,r.detail]),
    '',...files.map(f=>f.name+' ('+f.bytes+' bytes)'),'',snags.length?'Review outstanding checks.':'File checks complete.',
    'Manual review still required for content, rights, eligibility and timing. Nothing was submitted.'].join('\n')
}
