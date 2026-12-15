function tone(bus,t,hz,duration,volume,type='triangle',endHz=hz){
 const osc=audio.createOscillator(),amp=audio.createGain()
 osc.type=type
 osc.frequency.setValueAtTime(hz,t)
 osc.frequency.exponentialRampToValueAtTime(endHz,t+duration)
 amp.gain.setValueAtTime(0,t)
 amp.gain.linearRampToValueAtTime(volume,t+.008)
 amp.gain.exponentialRampToValueAtTime(.0001,t+duration)
 osc.connect(amp).connect(bus)
 osc.start(t)
 osc.stop(t+duration+.01)
}
let myPick,lastStage='',lastVotes=0
const reducedMotion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
function chime(notes,spacing=.075,type='triangle'){
 if(!levels.effects||document.hidden||audio?.state!=='running')return
 const now=audio.currentTime
 notes.forEach((hz,i)=>tone(outputs.effects,now+i*spacing,hz,.32,.085,type))
}
function stageEffects(s){
 if(firstBidSide(s)<0)$('.firstBidFlash')?.remove()
 const choosing=s.choice!=null
 const key=s.phase+'-'+s.queue[0]+'-'+(s.reveal?'show':choosing?'pick':'bid')
 const votes=choosing?votesFor(s):{}
 const mask=(votes[0]?1:0)+(votes[1]?2:0)
 const changed=key!==lastStage
 const motion=!reducedMotion()&&Element.prototype.animate
 if(changed){
  $('.allIn')?.remove()
  lastStage=key
  lastVotes=0
  myPick=null
  if(s.phase!=='live')return
  if(s.reveal){
   const clash=s.reveal.picks[0]===s.reveal.picks[1]
   chime(clash?[330,247,494,988]:[523,659,784,1047])
   if(motion)for(const card of document.querySelectorAll('.showcase:has(.pickBadge) .sprite')){
    card.animate([{transform:'scale(.75)'},{transform:'scale(1.22)',filter:'brightness(1.6)'},{transform:'none'}],460)
   }
  }else if(s.winner===null){
   chime(choosing?[392,523,659,784]:[440,659,880],.09)
   if(motion)document.querySelectorAll('.showcase .portrait').forEach((el,i)=>{
    el.animate([{transform:'translateY(15%) scale(.6)'},{transform:'translateY(-14%) scale(1.1)',filter:'brightness(1.6)'},{transform:'none'}],{delay:260+i*95,duration:480,fill:'backwards'})
   })
  }
 }
 if(!choosing||s.reveal)return
 const side=s.teams.findIndex(t=>t.id===me)
 if(votes[side]&&myPick!=null)$('[data-candidate="'+myPick+'"]')?.classList.add('myPick')
 for(const i of [0,1]){
  if(!votes[i])continue
  const wing=$(i?'.wing.red .captain':'.wing.blue .captain')
  wing?.classList.add('voted')
  if(changed||lastVotes&(1<<i))continue
  const el=i===side?$('.myPick'):wing
  chime(i===side?[740,988,1480]:[494,740],.055,'sine')
  if(motion)el?.animate([{transform:'scale(.90)'},{transform:'scale(1.09)',filter:'brightness(1.45)'},{transform:'none'}],340)
 }
 lastVotes=mask
}
function reversalRush(overlay,side){
 if(levels.effects&&audio?.state==='running'){
  const now=audio.currentTime
  tone(outputs.effects,now,880,.14,.08,'triangle',196)
  tone(outputs.effects,now+.12,196,.36,.12,'triangle',1568)
  tone(outputs.effects,now+.48,140,.44,.18,'sine',39)
  ;[784,988,1175,1568].forEach((hz,i)=>tone(outputs.effects,now+.47+i*.047,hz,.45,.075,'sine'))
 }
 if(reducedMotion()||!overlay.animate)return
 const wings=document.querySelectorAll('.wing .captain')
 function point(index){
  const box=wings[index]?.getBoundingClientRect()
  if(!box||box.bottom<0||box.top>innerHeight)return [innerWidth*(index ? .84 : .16),innerHeight*.61]
  return [box.left+box.width/2,box.top+box.height/2]
 }
 const [x,y]=point(1-side),[endX,endY]=point(side)
 const lift=Math.min(165,innerHeight*.2,Math.min(y,endY)-20)
 for(let i=0;i<11;i++){
  const token=document.createElement('span')
  token.className='rushCoin'
  token.setAttribute('aria-hidden','true')
  token.innerHTML=coin
  overlay.append(token)
  const path=Array.from({length:13},(_,n)=>{
   const t=n/12,arc=Math.sin(Math.PI*t)
   const dx=x+(endX-x)*t,dy=y+(endY-y)*t-arc*lift*(.5+i%4*.17)
   return {transform:`translate(${dx}px,${dy}px) rotate(${t*540}deg) scale(${.5+arc*(i===0?1.3:.48)})`,opacity:n===0||n===12?0:1}
  })
  token.animate(path,{duration:500,delay:i*19,fill:'both'})
 }
 wings[side]?.animate([{filter:'brightness(1.9)',transform:'scale(1.1)'},{filter:'none',transform:'none'}],{delay:500,duration:480})
}
function bidBanner(side,full,reversal){
 $('.allIn')?.remove()
 const overlay=document.createElement('div')
 overlay.className='allIn '+(side===0?'blue':'red')
 overlay.setAttribute('role','status')
 overlay.innerHTML='<div class="ribbon"><strong>'+(full?'ALL IN':'역전 입찰')+'</strong>'+(full&&reversal?'<b>역전 입찰</b>':'')+'</div>'
 document.body.append(overlay)
 if(reversal){
  overlay.classList.add('reversal')
  reversalRush(overlay,side)
 }else{
  chime([220,330,440,659,880,1320],.064)
  if(levels.effects&&audio?.state==='running')tone(outputs.effects,audio.currentTime+.24,180,.75,.19,'sine',35)
 }
 setTimeout(()=>overlay.remove(),1550)
}
const saleDuration=2600
let previousLogLength
function showNewSale(s){
 const count=previousLogLength
 previousLogLength=s.log.length
 // A following lane has its own timed sale screen.
 if(s.fixedLanes&&s.quickBid&&s.choice!=null)return
 if(count==null||s.log.length<=count||document.hidden)return
 const banner=saleBanner(s)
 if(!banner)return
 banner.style.setProperty('--duration',saleDuration+'ms')
 document.body.append(banner)
 setTimeout(()=>banner.remove(),saleDuration)
}
function saleBanner(s){
 // A settlement puts the paid player ahead of any free teammates in the log.
 const sale=s.log[0]
 if(!sale||sale.price<=0||sale.automatic||sale.deferred)return
 const side=s.teams.findIndex(t=>t.id===sale.id)
 if(side<0||!s.names[sale.player])return
 document.querySelectorAll('.firstBidFlash,.allIn,.saleFlash').forEach(el=>el.remove())
 const banner=document.createElement('div')
 banner.className='saleFlash side'+side
 banner.setAttribute('role','status')
 banner.innerHTML=`<b class="saleStamp">낙찰!</b>${portrait(sale.player)}
  <div><span>${side+1}팀 · ${escapeText(s.names[sale.id])} 팀장</span>
   <strong>${escapeText(s.names[sale.player])}</strong></div>
  <b class="salePrice">${coin}${sale.price.toLocaleString('ko-KR')}골드</b>`
 chime([392,494,587,784,1047],.065,'sine')
 return banner
}
function firstBidFlash(s,side,full){
 const banner=document.createElement('div')
 banner.className='firstBidFlash side'+side
 banner.setAttribute('role','status')
 banner.innerHTML=`${portrait(s.winner)}
  <div><strong>${side+1}팀 · ${escapeText(s.names[s.winner])}</strong>
  <b>선착 성공! ${full?'ALL IN':''}</b></div>
  <span>${coin}${s.price}골드 입찰</span>`
 document.body.append(banner)
 chime([659,988,1319,1760],.07,'triangle')
 setTimeout(()=>banner.remove(),2100)
}
function bidBurst(s,reversal){
 if(document.hidden)return
 const side=s.teams.findIndex(t=>t.id===s.winner)
 const team=s.teams[side]
 if(!team)return
 const total=team.money+s.log.reduce((sum,sale)=>sum+(sale.id===team.id?sale.price:0),0)
 radio.bid(s,reversal,total)
 const full=s.price===team.money
 const first=firstBidSide(s)===side
 const power=full||reversal?1:first?0.45:Math.min(1,s.price/Math.max(total,1))
 if(first)firstBidFlash(s,side,full)
 else if(full||reversal)bidBanner(side,full,reversal)
 else $('.allIn')?.remove()
 if(!first&&!reversal&&levels.effects&&audio?.state==='running'){
  const now=audio.currentTime
  tone(outputs.effects,now,300,.2+power*.18,.1+power*.08,'sine',48)
  ;[659,988,1319,1976,1568,2093].slice(0,3+Math.round(power*3)).forEach((hz,i)=>{
   tone(outputs.effects,now+i*.052,hz,.38,.073,'sine')
   tone(outputs.effects,now+i*.052,hz*2.01,.18,.018,'triangle')
  })
 }
 const goldEl=$('.info .gold')
 if(!goldEl||!goldEl.animate||reducedMotion())return
 const {left,top,width,height}=goldEl.getBoundingClientRect()
 const burst=document.createElement('div')
 burst.className='bidBurst'
 burst.setAttribute('aria-hidden','true')
 burst.style.left=left+width/2+'px'
 burst.style.top=top+height/2+'px'
 document.body.append(burst)
 burst.style.setProperty('--ring',1.4+power*2.3)
 goldEl.animate([{transform:'scale(.72)'},{transform:'scale('+(1.24+power*.5)+') rotate(-4deg)',filter:'drop-shadow(0 0 7px #ffb900)'},{transform:'scale(.96)'},{transform:'scale(1)'}],480)
 $('.wing.leading')?.animate([{filter:'brightness('+(1.25+power*.6)+')',transform:'scale(1.04)',boxShadow:'0 0 '+(10+power*48)+'px #ffac00'},{filter:'brightness(1)',transform:'scale(1)'}],480+power*350)
 const count=14+Math.round(power*44)
 for(let i=0;i<count;i++){
  const part=document.createElement('span')
  part.innerHTML=i%3?'✦':coin
  burst.append(part)
  const angle=2*Math.PI*i/count,r=(.45+Math.random()*.55)*Math.min(innerWidth*.32,175)*(.72+power*1.15)
  const x=Math.cos(angle)*r,y=Math.sin(angle)*r-35
  part.animate([{transform:'scale(.3)',opacity:0},{opacity:1,offset:.15},
   {transform:'translate('+x+'px,'+y+'px) rotate(190deg)',opacity:1,offset:.62},
   {transform:'translate('+x*1.3+'px,'+(y+72)+'px) rotate(350deg) scale(.2)',opacity:0}],
   {duration:580+Math.random()*320,fill:'both',easing:'ease-out'})
 }
 setTimeout(()=>burst.remove(),950)
}
