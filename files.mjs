// File inspection shared by the Fly Sprite and the offline client.
function movieLength(v) {
  // ISO BMFF movie header v0/v1. Ignore the media payload and read only moov/mvhd.
  function scan(start,end,depth){
    for(let p=start;p+8<=end;){
      let size=v.getUint32(p), s=p+8
      const type=v.getUint32(p+4)
      if(size===1){ if(s+8>end)break; size=Number(v.getBigUint64(s)); s+=8 }
      if(!size)size=end-p
      if(!Number.isSafeInteger(size)||p+size>end||p+size<s) break
      if(type===0x6d6f6f76&&!depth)return scan(s,p+size,1)
      if(type===0x6d766864&&depth&&s+20<=p+size) {
        const version=v.getUint8(s)
        if(version>1||version===1&&s+32>p+size)break
        const units=v.getUint32(s+(version?20:12))
        const ticks=version?Number(v.getBigUint64(s+24)):v.getUint32(s+16)
        if(units&&ticks>0) return ticks/units
      }
      p+=size
    }
  }
  return scan(0,v.byteLength,0)
}
export function measure(name,bytes) {
  const f={name,bytes:bytes.length}
  if(!bytes.length)return f
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
  const ext=name.split('.').pop().toLowerCase()
  const magic=(...a)=>a.every((n,i)=>bytes[i]===n)
  const bad=reason=>({...f,invalid:reason})
  if(ext==='mp4'){
    if(bytes.length<12||view.getUint32(4)!==0x66747970)return bad('Missing MP4 file header.')
    f.seconds=movieLength(view)
    if(!f.seconds)return bad('No readable movie duration.')
  } else if(ext==='png'){
    if(!magic(137,80,78,71,13,10,26,10)||bytes.length<33||view.getUint32(12)!==0x49484452)return bad('Expected a PNG image header.')
    f.width=view.getUint32(16);f.height=view.getUint32(20)
    if(!f.width||!f.height)return bad('Invalid image dimensions.')
  } else if(ext==='txt'||ext==='md'){
    let t
    try{t=new TextDecoder('utf-8',{fatal:true}).decode(bytes).trim()}catch{return bad('Expected UTF-8 text.')}
    if(!t||t.includes('\0'))return bad('Expected readable nonempty text.')
    f.words=t.split(/\s+/).length
  } else if(ext==='pdf'&&!magic(37,80,68,70,45))return bad('Expected a PDF document.')
  else if(ext==='zip'&&!magic(80,75,3,4))return bad('Expected a ZIP with files.')
  else if(['jpg','jpeg'].includes(ext)&&!magic(255,216,255))return bad('Expected a JPEG image.')
  else if(ext==='webm'&&!magic(26,69,223,163))return bad('Expected a WebM container.')
  return f
}
export async function localFile(file) {
  if(file.size>128*1024**2)return {name:file.name,bytes:file.size,invalid:'Preview limit 128 MB per file. Check this one manually.'}
  const info=measure(file.name,new Uint8Array(await file.arrayBuffer()))
  if(info.invalid)return info
  if(/\.(jpg|jpeg|png)$/i.test(file.name)){
    try {
      const bmp=await createImageBitmap(file)
      info.width=bmp.width;info.height=bmp.height;bmp.close()
    }catch{info.invalid='Could not decode the image.'}
  }else if(/\.webm$/i.test(file.name)){
    const v=document.createElement('video'),src=URL.createObjectURL(file)
    try {
      await new Promise((resolve,reject)=>{
        const timer=setTimeout(reject,3500)
        v.preload='metadata'; v.onloadedmetadata=()=>{clearTimeout(timer);resolve()}
        v.onerror=()=>{clearTimeout(timer);reject()};v.src=src
      })
      if(Number.isFinite(v.duration)&&v.duration>0)info.seconds=v.duration
      else info.invalid='Unknown video duration.'
    }catch{info.invalid='Could not decode video metadata.'}finally{URL.revokeObjectURL(src)}
  }
  return info
}
export const example=['brief.txt','inbox/trailer.mp4','inbox/poster.png','inbox/credits.txt','inbox/pitch.txt',
  'fixes/trailer.mp4','fixes/poster.png','fixes/ai-note.txt']
export async function readParcel(paths,read){
  const data=await Promise.all(paths.map(async path=>[path,await read(path)]))
  const brief=new TextDecoder().decode(data.find(([n])=>n==='brief.txt')[1]).trim()
  if(!brief||brief.length>4000)throw Error('No usable brief')
  const list=dir=>data.filter(([p])=>p.startsWith(dir+'/')).map(([p,b])=>measure(p.slice(dir.length+1),b))
  return {brief,files:list('inbox'),spares:list('fixes')}
}
