import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {audit,nextMove,receipt,predict} from '../public/agent.mjs'
import {measure,example,readParcel} from '../public/files.mjs'
const parcel=await readParcel(example,p=>readFile(new URL('../public/parcel/'+p,import.meta.url)))
const {brief,files,spares}=parcel
const one=(line,input)=>audit(line,input).rows[0]
const cut=spares[0],movie=files[0],poster=files[1]
test('classify prose independently of file measurement',()=>{
  assert.equal(predict('generative tools declaration'),'ai')
  assert.equal(predict('full screen demo recording'),'movie')
  assert.equal(predict('xyz???'),'file')
})
test('real sample has three separate snags',()=>{
  assert.deepEqual(audit(brief,files).snags.map(s=>s.note),['1 s too long','80 px too narrow','ai-note.txt missing'])
})
test('real MP4 headers straddle the limit',()=>{
  assert.deepEqual([movie.seconds,cut.seconds],[61,60])
  assert.equal(one('MP4 at most 60 seconds',[cut]).status,'ok')
  assert.equal(one('MP4 under 60 seconds',[cut]).status,'bad')
  assert.equal(one('MP4 at most 1 minute',[movie]).status,'bad')
})
test('check both axes of actual images',()=>{
  assert.equal(one('PNG at least 640 x 801',[poster]).note,'1 px too short')
  assert.equal(one('PNG exactly 640 × 800',[poster]).status,'ok')
})
test('false extensions, damaged files and whitespace are insufficient',()=>{
  assert.equal(one('MP4',[{...movie,name:'trailer.mp4.txt'}]).status,'missing')
  for(const [n,s] of [['a.png','garbage'],['demo.mp4','not a film'],['ai.txt','  '],['a.pdf',''],['file.zip','file']]){
    assert.equal(one(n,[measure(n,Buffer.from(s))]).status,'bad')
  }
})
test('ambiguous, unsupported and missing rules stay unresolved',()=>{
  for(const s of ['poster','MP4 or WebM','PNG 300 dpi','two PNG files','Trailer under 1:00','Signed consent.pdf','MP4 45 seconds','']){
    assert.equal(one(s,files).status,'review',s)
  }
  assert.equal(one('MP4',[movie,cut]).status,'review')
})
test('text limits and sizes use actual file contents',()=>{
  assert.equal(one('pitch.txt up to 29 words',files).status,'ok')
  assert.equal(one('pitch.txt at most 28 words',files).status,'bad')
  assert.equal(one('MP4 under 70 KB',files).status,'bad')
})
test('agent can pick a better-named backup, never a still-invalid one',()=>{
  const r=one('MP4 trailer at most 60 seconds',[movie])
  assert.equal(nextMove(r,[movie],[movie]),undefined)
  assert.equal(nextMove(r,[movie],[{...cut,name:'alternate.mp4'}]).name,'alternate.mp4')
})
test('replanning after every swap works in reverse order',()=>{
  let batch=[...files]
  for(let i=3;i>=1;i--){
    const {snags}=audit(brief,batch)
    assert.equal(snags.length,i)
    const replacement=nextMove(snags.at(-1),batch,spares)
    assert.ok(replacement)
    batch=batch.filter(f=>f.name!==replacement.name).concat(replacement)
  }
  assert.equal(audit(brief,batch).passed,5)
  assert.equal(files.length,4)
  assert.match(receipt({brief,files:batch,source:'Test'}),/Nothing was submitted/)
})
test('no green light on missing input',async()=>{
  await assert.rejects(readParcel(example,async()=>{throw Error('offline')}))
  assert.equal(audit(brief,[]).passed,0)
})
