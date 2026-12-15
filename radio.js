const radioClips={
 open:[0,'자, 내전 경매 시작합니다!'],
 answer:[1,'첫 선택부터 눈치 싸움이죠.'],
 reverse:[0,'막판에 뒤집습니다!'],
 hot:[1,'와, 여기서 승부를 거네요!'],
 sale:[0,'낙찰입니다!'],
 sold:[0,'영입에 성공합니다!'],
 pass:[1,'아, 다음 기회를 노려야겠네요.'],
 match:[0,'두 팀의 선택이 겹칩니다!'],
 free:[1,'깔끔하게 나눠 가졌네요.'],
 finish:[0,'이렇게 두 팀이 완성됐습니다!'],
 race:[1,'또 올라갑니다!'],
 close:[1,'이제 협곡에서 증명할 차례죠.']
}
const radio={
 files:new Map(),decoded:new Map(),used:new Set(),last:null,active:null,round:0,bids:0,
 preload(){
  if(!levels.voice||this.files.size)return
  for(const name of Object.keys(radioClips)){
   const url='audio/'+name+'.mp3'
   this.files.set(name,fetch(url).then(r=>{
    if(!r.ok)throw Error()
    return r.arrayBuffer()
   }).catch(()=>null))
  }
 },
 warm(){
  if(!audio||!levels.voice)return
  for(const [name,file] of this.files){
   if(!this.decoded.has(name))this.decoded.set(name,file.then(bytes=>bytes&&audio.decodeAudioData(bytes.slice(0))).catch(()=>null))
  }
 },
 caption(){
  const box=document.querySelector('#commentary')
  if(!box)return
  box.hidden=!this.active?.source
  box.textContent=box.hidden?'':'AI '+(this.active.role?'한태성':'이영광')+' · '+this.active.text
 },
 mix(){
  if(audio)outputs.music.gain.setTargetAtTime(levels.music/100*(this.active?.source?.buffer?0.3:1),audio.currentTime,.09)
 },
 stop(){
  const old=this.active
  this.active=null
  old?.source?.stop()
  this.mix()
  this.caption()
 },
 async play(name,priority,clip,next){
  if(!levels.voice||audio?.state!=='running'||demo?.paused||document.hidden||leaving)return
  if(this.active&&priority<=this.active.priority)return
  this.stop()
  this.preload()
  this.warm()
  const [role,text]=clip?[1,clip.text]:radioClips[name]
  const job=this.active={priority,role,text}
  const started=performance.now()
  try{
   const buffer=clip?await audio.decodeAudioData(Uint8Array.from(atob(clip.mp3),c=>c.charCodeAt(0)).buffer):await this.decoded.get(name)
   if(!buffer)throw Error()
   if(this.active!==job)return
   if(performance.now()-started>1600||document.hidden||demo?.paused||!levels.voice)return this.stop()
   const source=job.source=audio.createBufferSource()
   source.buffer=buffer
   source.connect(outputs.voice)
   source.onended=()=>{
    if(this.active!==job)return
    this.active=null
    this.mix()
    this.caption()
    if(next)this.play(next,1)
   }
   this.mix()
   this.caption()
   source.start()
  }catch{
   if(this.active===job)this.stop()
  }
 },
 render(s){
  this.preload()
  this.warm()
  const old=this.last
  const round=s.log.length
  this.last={phase:s.phase,round,choice:s.choice}
  if(s.phase==='ready')return
  if(s.phase==='done'){
   if(old?.phase==='live'){
    this.play('finish',10,null,demo?'close':null)
    if(!demo)setTimeout(()=>{
     if(!this.used.has('voice_news'))this.play('close',1)
    },9000)
   }
   return
  }
  if(!old||old.phase==='ready'){
   if(!s.price&&round<=2)this.play('open',3,null,'answer')
  }else if(old.round!==round){
   this.bids=0
   const sale=s.log[0]
   if(sale?.deferred)this.play('pass',6)
   else if(sale?.price)this.play(this.round++%2?'sold':'sale',6)
   else if(s.fixedLanes)this.play('free',6)
  }else if(old.choice!=null&&s.choice==null&&s.price)this.play('match',4)
 },
 bid(s,reversal,total){
  this.bids++
  if(reversal)return this.play('reverse',5)
  if(s.price>=total/2&&!this.used.has('hot'+s.log.length)){
   this.used.add('hot'+s.log.length)
   this.play('hot',3)
  }else if(this.bids===4)this.play('race',2)
  else this.dynamic('voice_pack',broadcastView.feed.voice_pack)
 },
 dynamic(slot,clip){
  if(!clip||this.used.has(slot)||!state)return
  const age=serverNow()-clip.at
  if(slot==='voice_news'){
   if(state.phase!=='done'||age>9000)return
  }else{
   if(state.phase!=='live'||!state.price)return
   if(slot==='voice_pack'){
    if(age>45000||this.bids>2||this.active||this.used.has('voice_highlight'))return
   }else{
    const [round,target]=clip.key.split('_')
    if(age>8500||+round!==state.log.length||+target!==state.queue[0])return
   }
   if(remaining(state,serverNow())<3000)return
  }
  if(this.active){
   if(slot!=='voice_pack')setTimeout(()=>this.dynamic(slot,clip),250)
   return
  }
  this.used.add(slot)
  this.play(null,1,clip)
 }
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)radio.stop()})
window.addEventListener('pagehide',()=>radio.stop())
