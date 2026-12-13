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
function bidBurst(){
 if(sound&&audio?.state==='running'){
  const now=audio.currentTime
  tone(audio.destination,now,300,.23,.14,'sine',48)
  ;[659,988,1319,1976].forEach((hz,i)=>{
   tone(audio.destination,now+i*.052,hz,.38,.073,'sine')
   tone(audio.destination,now+i*.052,hz*2.01,.18,.018,'triangle')
  })
 }
 const goldEl=$('.info .gold')
 if(!goldEl||!goldEl.animate||matchMedia('(prefers-reduced-motion: reduce)').matches)return
 const {left,top,width,height}=goldEl.getBoundingClientRect()
 const burst=document.createElement('div')
 burst.className='bidBurst'
 burst.setAttribute('aria-hidden','true')
 burst.style.left=left+width/2+'px'
 burst.style.top=top+height/2+'px'
 document.body.append(burst)
 goldEl.animate([{transform:'scale(.72)'},{transform:'scale(1.45) rotate(-4deg)',filter:'drop-shadow(0 0 7px #ffb900)'},{transform:'scale(.96)'},{transform:'scale(1)'}],480)
 $('.wing.leading')?.animate([{filter:'brightness(1.45)',transform:'scale(1.04)'},{filter:'brightness(1)',transform:'scale(1)'}],480)
 for(let i=0;i<24;i++){
  const part=document.createElement('span')
  part.innerHTML=i%3?'✦':coin
  burst.append(part)
  const angle=2*Math.PI*i/24,r=(.45+Math.random()*.55)*Math.min(innerWidth*.32,175)
  const x=Math.cos(angle)*r,y=Math.sin(angle)*r-35
  part.animate([{transform:'scale(.3)',opacity:0},{opacity:1,offset:.15},
   {transform:'translate('+x+'px,'+y+'px) rotate(190deg)',opacity:1,offset:.62},
   {transform:'translate('+x*1.3+'px,'+(y+72)+'px) rotate(350deg) scale(.2)',opacity:0}],
   {duration:580+Math.random()*320,fill:'both',easing:'ease-out'})
 }
 setTimeout(()=>burst.remove(),950)
}
