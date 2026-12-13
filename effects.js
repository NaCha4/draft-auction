let musicBus,musicKey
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
function stopMusic(){
 musicBus?.disconnect()
 musicBus=musicKey=null
}
function syncMusic(){
 const left=state&&remaining(state,serverNow())
 if(!sound||!left||audio?.state!=='running')return stopMusic()
 const key=state.queue[0]+'-'+state.price
 if(key===musicKey)return
 stopMusic()
 musicKey=key
 musicBus=audio.createGain()
 musicBus.connect(audio.destination)
 const now=audio.currentTime,start=now+(left-bidWindow)/1000
 // Five bars at 120 BPM, with faster arpeggios in the final three seconds.
 const chords=[[220,261.63,329.63,440],[174.61,220,261.63,349.23],[196,246.94,293.66,392],[220,261.63,329.63,440],[164.81,207.65,246.94,329.63]]
 for(let i=0;i<80;i++){
  const t=start+i/8
  if(t<now)continue
  const chord=chords[Math.floor(i/16)]
  if(i%4===0){
   tone(musicBus,t,135,.16,.1,'sine',43)
   tone(musicBus,t,chord[0]/2,.38,.08)
  }
  if(i%4===2)tone(musicBus,t,3600,.06,.012,'square',1300)
  if(i%2===0||i>=56){
   const index=[0,2,1,3,2,1,3,1][(i>=56?i:i/2)%8]
   tone(musicBus,t,chord[index]*2,.185,.032)
  }
  if(i>=56&&i%8===0)tone(musicBus,t,880+(i-56)*22,.21,.037,'sine')
 }
}
let myPick,lastStage='',lastVotes=0
const reducedMotion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
function chime(notes,spacing=.075,type='triangle'){
 if(!sound||audio?.state!=='running')return
 const now=audio.currentTime
 notes.forEach((hz,i)=>tone(audio.destination,now+i*spacing,hz,.32,.085,type))
}
function stageEffects(s){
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
function allIn(side){
 $('.allIn')?.remove()
 const overlay=document.createElement('div')
 overlay.className='allIn '+(side===0?'blue':'red')
 overlay.setAttribute('role','status')
 overlay.innerHTML='<div class="ribbon"><strong>ALL IN</strong></div>'
 document.body.append(overlay)
 chime([220,330,440,659,880,1320],.064)
 if(sound&&audio?.state==='running')tone(audio.destination,audio.currentTime+.24,180,.75,.19,'sine',35)
 setTimeout(()=>overlay.remove(),1550)
}
function bidBurst(s){
 const side=s.teams.findIndex(t=>t.id===s.winner)
 const team=s.teams[side]
 if(!team)return
 const total=team.money+s.log.reduce((sum,sale)=>sum+(sale.id===team.id?sale.price:0),0)
 const full=s.price===team.money
 const power=full?1:Math.min(1,s.price/Math.max(total,1))
 if(full)allIn(side)
 else $('.allIn')?.remove()
 if(sound&&audio?.state==='running'){
  const now=audio.currentTime
  tone(audio.destination,now,300,.2+power*.18,.1+power*.08,'sine',48)
  ;[659,988,1319,1976,1568,2093].slice(0,3+Math.round(power*3)).forEach((hz,i)=>{
   tone(audio.destination,now+i*.052,hz,.38,.073,'sine')
   tone(audio.destination,now+i*.052,hz*2.01,.18,.018,'triangle')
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
