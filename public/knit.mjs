// The ugly sweater is a renderer for the agent's state, not a backdrop.
// Work on a 600 x 564 pattern, then embroider the surface with tiny V stitches.
const $=id=>document.getElementById(id)
const cream='#fff0c8',ink='#15332e',gold='#ffd55a',red='#e43a39',pink='#ff9bc0'
const green='#11825c',deep='#064839',mint='#88edac'
const reduced=matchMedia('(prefers-reduced-motion:reduce)')
let ctx
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
function path(shape,fill,edge,size=1){
  const p=new Path2D(shape)
  ctx.lineJoin='round';ctx.lineCap='round'
  if(fill){ctx.fillStyle=fill;ctx.fill(p)}
  if(edge){ctx.strokeStyle=edge;ctx.lineWidth=size;ctx.stroke(p)}
}
function dot(x,y,r,c){ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fillStyle=c;ctx.fill()}
function move(x,y,angle,fn){ctx.save();ctx.translate(x,y);ctx.rotate(angle);fn();ctx.restore()}
function stitch(w,h) {
  const tile=document.createElement('canvas');tile.width=80;tile.height=80
  const t=tile.getContext('2d')
  let seed=14
  const rand=()=>{seed=(seed*16807)%2147483647;return seed/2147483647}
  for(let y=-10;y<80;y+=10)for(let x=0;x<80;x+=10){
    for(let side of [1,-1]){
      t.save();t.translate(x+5+side*2.4,y+5+rand()*.8);t.rotate(side*.44)
      t.fillStyle='#21001c43';t.beginPath();t.ellipse(0,1,2.65,5.6,0,0,Math.PI*2);t.fill()
      t.fillStyle='rgba(255,238,193,'+(.12+.06*rand())+')';t.beginPath();t.ellipse(-.3,-.6,2.15,4.7,0,0,Math.PI*2);t.fill()
      t.fillStyle='#ffffff34';t.fillRect(-1,-3,.7,4);t.restore()
    }
  }
  ctx.save();ctx.scale(.5,.5);ctx.fillStyle=ctx.createPattern(tile,'repeat');ctx.fillRect(0,0,2*w,2*h);ctx.restore()
}
function sprite(pattern,x,y,size,c){
  pattern.forEach((row,j)=>[...row].forEach((v,i)=>{
    if(v!==' ')rect(x+(i-row.length/2)*size,y+(j-pattern.length/2)*size,size+.15,size+.15,c)
  }))
}
const heart=[' ## ## ','#######','#######',' ##### ','  ###  ','   #   ']
const flake=['#   #   #',' #  #  # ','  # # #  ','   ###   ','#########','   ###   ','  # # #  ',' #  #  # ','#   #   #']
const deer=['# #   # #     #',' ##   ##      #','  #####      ##','   ###      ## ','  #####    ##  ','  ## #######   ','     #######   ','     ###  ##   ','     ##   ##   ','     #     #   ','     #     #   ']
function sparkle(x,y,r,c){
  move(x,y,0,()=>path('M0 '+(-r)+' Q1 -2 '+r+' 0 Q1 1 0 '+r+' Q-1 1 '+(-r)+' 0 Q-1 -2 0 '+(-r),c))
}
function band(y) {
  rect(0,y,600,44,'#781d38');rect(0,y+4,600,36,'#103f39')
  for(let i=0;i<=600;i+=40){
    if(i%80===0)sprite(heart,i,y+21,3.8,'#fa6975')
    else sprite(flake,i,y+22,3.4,cream)
    rect(i+18,y+20,5,5,gold)
  }
  for(let i=0;i<600;i+=10){
    rect(i,y-6,5,5,cream);rect(i+5,y+45,5,5,cream)
  }
}
function star(done,rush){
  move(300,108,done?-.09:-.055,()=>{
    const s='M0 -51 L17 -19 L53 -15 L27 11 L33 47 L0 30 L-34 47 L-27 10 L-53 -15 L-17 -19Z'
    move(1,6,0,()=>path(s,'#76263a','#76263a',9))
    path(s,done?'#fff696':gold,cream,6)
    path('M-16 -16L0 -45L4 -25L-4 -11L-40 -12L-20 -16Z','#fff0a0')
    dot(-15,10,5,'#fa8856');dot(15,10,5,'#fa8856')
    if(done) path('M-17 2 Q-12 -8 -7 2 M7 2 Q12 -8 17 2 M-7 9 Q0 21 7 9',null,ink,4)
    else{
      dot(-12,0,4,ink);dot(12,0,4,ink)
      if(rush)dot(0,12,7,ink)
      else path('M-6 14 Q0 6 6 14 M-18 -9L-10 -13 M10 -13L18 -9',null,ink,3.8)
    }
  })
}
function bough(y,w,h,color,done){
  move(300,y,0,()=>{
    const p='M0 0 Q'+w*.45+' '+h*.56+' '+w+' '+h+' q12 14 -12 19 q-32 6 -57 -3 Q0 '+(h+48)+' '+(-w+66)+' '+(h+16)+' q-40 12 -64 1 Q'+(-w-13)+' '+(h+12)+' '+(-w)+' '+h+' Q'+(-w*.48)+' '+h*.65+' 0 0'
    path(p,color,cream,12);path(p,color,deep,6)
    const m=w*.92
    path('M'+(-m)+' '+(h-3)+' Q0 '+(h+35)+' '+m+' '+(h-3),null,deep,7)
    for(let k=0;k<=12;k++){
      const x=m*(k/6-1),z=h-2+19*(1-(x/m)**2)
      dot(x,z,7,deep)
      if(done){ctx.shadowColor=gold;ctx.shadowBlur=25}
      dot(x,z,5.5,done?[gold,cream,pink,mint][k%4]:[gold,'#ff878c',cream,'#8dd7f0'][k%4])
      ctx.shadowBlur=0
    }
  })
}
function present(x,y,w,c,bow){
  move(x,y,0,()=>{
    path('M-29 -31 C-60 -69 -2 -54 0 -29 C2 -57 55 -67 27 -31',null,bow,7)
    rect(-w/2,-32,w,60,ink);rect(-w/2+3,-29,w-6,54,c)
    rect(-w/2-4,-33,w+8,16,ink);rect(-w/2,-30,w,10,c)
    rect(-6,-32,12,58,bow)
  })
}
function coat(done,rush,more){
  const c=$('cloth');c.height=1128;c.width=1200
  ctx=c.getContext('2d');ctx.scale(2,2)
  const shade=ctx.createLinearGradient(0,0,580,540)
  shade.addColorStop(0,rush?'#cc176a':'#b82034');shade.addColorStop(.5,rush?'#ff3937':'#da3338');shade.addColorStop(1,'#9b1d37')
  rect(0,0,600,564,shade);band(7);band(513)
  for(let i=0;i<42;i++){
    const x=(i*49+17)%585+5,y=79+(i*137)%406
    if(Math.abs(x-300)>110&&i%3)rect(x,y,5,5,cream)
  }
  for(const sign of [-1,1])move(300,0,0,()=>{
    ctx.scale(sign,1);sprite(deer,223,109,5,cream);dot(184,109,5,gold)
    sprite(flake,153,173,5,cream);sprite(heart,245,234,6,pink)
    sprite(flake,251,341,6,cream);sprite(flake,101,92,2.8,gold)
    sparkle(206,294,14,cream);sparkle(124,125,10,pink)
    sparkle(270,169,12,gold);sparkle(55,174,13,cream)
    if(rush){sprite(heart,193,209,3,gold);sprite(flake,254,288,4,'#79ffb6')}
  })
  rect(266,422,68,73,ink);rect(275,422,50,68,'#a85133')
  rect(282,435,6,46,'#d57f53')
  bough(205,201,215,done?'#0b8858':'#097055',done)
  bough(164,159,170,done?'#0d9962':'#088660',done)
  bough(115,113,130,done?'#22aa70':'#149465',done)
  for(const [x,y] of [[300,195],[247,224],[351,227],[279,304],[328,318],[205,319],[404,327],[145,411],[250,408],[385,393],[446,415],[299,392]]){
    dot(x,y,10,deep);dot(x,y,7,x%2?pink:gold);dot(x-2,y-3,2,cream)
  }
  present(77,460,78,'#62c9db',cream);present(527,460,73,'#fca6ce',gold)
  star(done,rush)
  for(let i=0;i<600;i+=20){rect(i,496,10,5,cream);rect(i+10,491,10,5,cream)}
  if(done||rush)for(let i=0;i<24;i++)sparkle(34+(137*i)%532,82+(i*211)%387,5+i%10,i%3?cream:gold)
  if(more){rect(267,464,66,28,ink);ctx.fillStyle=cream;ctx.textAlign='center';ctx.font='bold 22px monospace';ctx.fillText('+'+more,300,486)}
  stitch(600,564)
}
function stocking(i){
  const c=document.createElement('canvas');c.width=c.height=260
  ctx=c.getContext('2d');ctx.scale(2.6,2.6)
  const s='M41 18H81V76Q79 89 64 90L22 93C-1 88 3 64 20 61L39 58Z'
  path(s,'#fb3939',ink,9);path(s,'#f7363e',cream,5)
  path('M12 71Q29 61 30 90Q7 92 12 71M77 70Q58 69 59 88Q79 88 77 70',gold)
  path('M33 10H88V29H33Z',cream,ink,4)
  for(let j=0;j<5;j++)rect(40+j*10,12,4,14,j%2?'#f9bcad':'#f8dcb6')
  ctx.fillStyle=cream;ctx.textAlign='center';ctx.font='900 33px monospace';ctx.fillText(i,60,60)
  ctx.globalCompositeOperation='source-atop';stitch(100,100)
  return c
}
const spots=[[50,37],[35,56],[65,59],[25,72],[50,73],[74,75]]
let previous=''
export function knit(snags,active,select,urgent){
  const done=!snags.length
  const key=[done,urgent,snags.map(s=>s.id),active].join('|')
  if(key===previous)return
  previous=key
  coat(done,urgent,Math.max(0,snags.length-6))
  const tray=$('stockings');tray.replaceChildren()
  const list=snags.slice(0,6)
  if(active!=null&&!list.some(a=>a.id===active)&&snags.length>6) list[5]=snags.find(a=>a.id===active)||list[5]
  list.forEach((s,i)=>{
    const n=snags.indexOf(s)+1,b=document.createElement('button')
    const [x,y]=spots[i]
    b.className='sock';b.style.left=x+'%';b.style.top=y+'%';b.style.setProperty('--tilt',i%2?'14deg':'-13deg')
    b.dataset.active=String(s.id===active);b.setAttribute('aria-label','Check '+n+' · '+s.title+' · '+s.note)
    b.append(stocking(n));b.onclick=()=>select(s.id);tray.append(b)
  })
  $('snow').replaceChildren()
  if(reduced.matches)return
  for(let i=0;i<(done?35:urgent?29:12);i++){
    const s=document.createElement('b')
    s.textContent=i%2?'✦':'❄'
    s.style.cssText='position:absolute;left:'+(i*31%98)+'%;top:'+(12+i*13%73)+'%;font-size:'+(10+(i%4)*4)+'px;color:#fffacb'
    $('snow').append(s)
    s.animate([{opacity:.1,transform:'translateY(-10px) scale(.6)'},{opacity:1,transform:'scale(1.1)'},{opacity:.05,transform:'translateY(14px) scale(.7)'}],
      {duration:(urgent?1300:2400)+(i%4)*350,iterations:Infinity,delay:-i*1324})
  }
}
