// The opening shares the room clock. Presence updates must not restart the scene.
function showIntro(s){
 if(!$('#opening')){
  main.innerHTML=`<section id="opening" class="${s.fixedLanes?'rift':'shuffle'}">
   <div class="introSky" aria-hidden="true"></div>
   <div class="introBody">
    <h2>${s.fixedLanes?'소환사의 협곡':matchLabel(s)+' 랜덤 경매'}</h2>
    ${s.fixedLanes?'<div class="riftMap"><canvas width="192" height="192" aria-label="협곡 라인 지도"></canvas><svg viewBox="0 0 192 192" aria-hidden="true"></svg></div>':''}
    <div class="introMatch" aria-live="polite"></div>
    ${s.fixedLanes?`<div class="introLanes">${lanes.map((lane,i)=>`<span>${i===4?supportMark():roleGlyph(i)} ${lane}</span>`).join('')}</div>`:
     `<div class="introPool" style="--count:${s.queue.length}">${s.queue.map((id,i)=>`<span style="--i:${i}">${portrait(id)}<b>${escapeText(s.names[id])}</b></span>`).join('')}</div>`}
    <div class="introLine"><div></div></div>
    <div class="introStatus"></div>
   </div>
   <button class="link" id="leave">나가기</button>
  </section>`
  $('#leave').onclick=leave
  if(s.fixedLanes)drawRift($('.riftMap canvas'))
  setScene('opening')
 }
 function tick(){
  const {left,lane,finale}=introFrame(s,serverNow())
  const stage=finale?'start':!s.fixedLanes?'captains':lane??'map'
  const match=$('.introMatch')
  if(!match)return
  if(match.dataset.stage!==String(stage)){
   match.dataset.stage=stage
   if(s.fixedLanes){
    document.querySelectorAll('.introLanes span').forEach((el,i)=>el.classList.toggle('active',i===lane))
    highlightLane(lane)
   }
   if(finale||stage==='map'){
    match.innerHTML=`<strong class="introCall">${finale?'경매 시작!':'선수 소개'}</strong>`
    chime(finale?[523,659,784,1047]:[196,294,392],.08)
   }else{
    const pair=s.fixedLanes?[lane*2,lane*2+1]:s.teams.map(t=>t.id)
    const player=id=>`<div class="introPlayer">${portrait(id)}
     <strong>${s.teams.some(t=>t.id===id)?'<i>★</i> ':''}${escapeText(s.names[id])}</strong></div>`
    match.innerHTML=`<div class="introPair">${player(pair[0])}
     <div class="introVersus"><span>${s.fixedLanes?lanes[lane]:'팀장'}</span><b>VS</b></div>
     ${player(pair[1])}</div>`
    const cue=[196,294,392,494,587][lane??0]
    chime([cue,cue*1.5],.08,'sine')
   }
  }
  $('.introLine div').style.transform='scaleX('+(1-left/introDuration(s))+')'
  $('.introStatus').textContent=left?'경매 시작까지 '+Math.ceil(left/1000)+'초':
   !connected?'재연결 중':!current.presence?.[current.host]?'방장 재접속 대기 중':'경매 준비 중'
  if(left||!host||!connected||busy||Date.now()<retryAt)return
  retryAt=Date.now()+1500
  if(s.teams.every(t=>s.online.includes(t.id)))act({type:'start'})
  else{
   toast('입찰자가 접속을 끊어 대기실로 돌아갑니다.')
   act({type:'cancelIntro'})
  }
 }
 clockTick=setInterval(tick,100)
 tick()
}

// All terrain and overlays share a 192-pixel grid, with bases in opposite corners.
const riftPaths=[
 'M21 171 L15 145 V44 L26 26 L44 15 H145 L171 21',
 'M43 118 L37 85 L56 60 L80 69 L68 94 Z M149 74 L155 107 L136 132 L112 123 L124 98 Z',
 'M21 171 L171 21',
 'M21 171 L47 177 H148 L166 166 L177 148 V47 L171 21'
]
function supportMark(inMap=false){
 const emblem=`<g fill="currentColor" shape-rendering="crispEdges">
  <path d="M11 1h4v2h2v3h-2v2h-4V6H9V3h2zM11 10h4v9h-1v4h-2v-4h-1z"/>
  ${['','translate(26 0) scale(-1 1)'].map(t=>`<path transform="${t}" d="M0 3h3v2h3v2h2v2h2v4H7v3H4v2H2v-5h2v-2H2V8H0z"/>`).join('')}
 </g>`
 return inMap?emblem:`<svg class="roleGlyph" viewBox="0 0 26 24" aria-hidden="true">${emblem}</svg>`
}
function highlightLane(lane){
 const svg=$('.riftMap svg')
 svg.innerHTML=''
 if(lane===null)return
 const d=riftPaths[Math.min(lane,3)]
 const marks=lane===4?[[102,176],[176,90]].map(([x,y])=>
  `<g class="riftSupport" transform="translate(${x-13} ${y-12})"><rect x="-2" y="-3" width="30" height="30" rx="5"/>${supportMark(true)}</g>`).join(''):''
 svg.innerHTML=`<g class="riftLight ${lane===4?'support':''}"><path d="${d}"/><path d="${d}"/><path d="${d}"/>${marks}</g>`
}
function drawRift(canvas){
 const ctx=canvas.getContext('2d')
 let seed=128
 const rand=n=>{seed=seed*16807%2147483647;return Math.floor(seed*n/2147483647)}
 function box(x,y,w,h,c){
  ctx.fillStyle=c
  ctx.fillRect(x,y,w,h)
 }
 function line(d,w,color){
  ctx.strokeStyle=color
  ctx.lineWidth=w
  ctx.stroke(new Path2D(d))
 }
 function glow(x,y,r,color){
  const g=ctx.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,color)
  g.addColorStop(1,'transparent')
  box(x-r,y-r,2*r,2*r,g)
 }
 box(0,0,192,192,'#104546')
 for(let i=0;i<2400;i++)box(rand(192),rand(192),rand(6)+1,rand(4)+1,rand(2)?'#2e775c66':'#072d3f66')
 const river='M0 0 L37 37 L48 62 L86 83 L109 109 L144 130 L155 155 L192 192'
 ctx.lineJoin='round'
 for(const [w,c] of [[26,'#0d303b'],[20,'#32868e'],[16,'#116491'],[11,'#1486a8'],[6,'#27a8bb']])line(river,w,c)
 for(const d of [riftPaths[1],'M28 72 L69 35 L92 47 L110 30 M164 120 L123 157 L100 145 L82 162']){
  line(d,6,'#183e3f')
  line(d,4,'#61805b')
 }
 // Layer the forest from back to front, leaving clearings along the river.
 for(let y=0;y<196;y+=4)for(let x=rand(6);x<192;x+=5+rand(5)){
  if(Math.abs(y-x)<14||rand(5)===0)continue
  const h=3+rand(4),t=rand(2)
  box(x-3,y,8,2,'#0a3035')
  box(x,y-4,2,6,'#152d38')
  for(let j=0;j<h;j++){
   const w=Math.ceil(j*.6)
   box(x-w,y-h+j,2*w+1,2,t?'#0a514b':'#0e403d')
   box(x-w,y-h+j,w+1,1,t?'#31946c':'#238267')
  }
  box(x,y-h,1,2,'#7acc83')
 }
 for(const i of [0,2,3]){
  const d=riftPaths[i]
  for(const [w,c] of [[16,'#12363b'],[12,'#47664e'],[9,'#ad895d'],[6,'#dab676']])line(d,w,c)
  ctx.setLineDash([2,5,4,3])
  line(d,3,'#ffe39b')
  ctx.setLineDash([])
 }
 function beacon(x,y,blue,base){
  const c=blue?'#53dcff':'#ff686c'
  if(base){
   box(x-12,y-9,24,20,'#12294a')
   box(x-10,y-11,20,24,'#12294a')
   box(x-9,y-9,18,19,c)
   box(x-7,y-7,14,15,'#324266')
  }
  box(x-4,y-4,9,10,'#152a42')
  box(x-3,y-2,7,6,'#657385')
  box(x-4,y-4,9,2,'#f8ce86')
  box(x-2,y-7,5,5,c)
  box(x-1,y-8,3,3,'#fff9d8')
  glow(x,y-4,base?22:9,c)
  if(base)for(let i=-10;i<=10;i++){
   const w=6-Math.floor(Math.abs(i)*.6)
   box(x-w,y+i-3,2*w+1,1,c)
   box(x-w,y+i-3,w,1,'#fffbe4')
  }
 }
 for(const [x,y] of [[15,115],[15,67],[58,134],[77,115],[77,177],[125,177],[21,171]]){
  beacon(x,y,true,x===21)
  beacon(192-x,192-y,false,x===21)
 }
}
