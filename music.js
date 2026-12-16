// Four beats per bar. The melody uses eighth notes, with 0 for a rest.
const harmony={
 C:[48,52,55,59],G:[43,47,50,55],Am:[45,48,52,55],F:[41,45,48,52],
 Dm:[50,53,57,60],Em:[52,55,59,62],E:[40,44,47,52],D:[50,54,57,62],
 Bb:[46,50,53,57],A:[45,49,52,57],Bm:[47,50,54,57]
}
const themes={
 matchup:{bpm:120,chords:'Dm',voice:'triangle',beat:true,melody:[62,69,74,77,81,0,86,0]},
 opening:{bpm:120,chords:'Dm Bb F C Dm A',voice:'triangle',beat:true,melody:[
  62,0,69,74,0,77,76,69, 70,0,74,77,0,82,81,77,
  69,0,72,77,0,81,84,81, 79,0,76,72,0,76,79,84,
  86,0,81,77,74,77,81,86, 85,0,81,76,73,76,81,85]},
 home:{bpm:108,chords:'C G Am Em F C Dm G',voice:'triangle',swing:.12,melody:[
  76,0,79,81,0,79,76,0, 74,0,71,0,74,0,79,0,
  81,0,84,83,0,81,76,0, 79,0,76,0,71,0,0,0,
  72,0,76,77,0,81,79,0, 76,0,72,0,67,0,72,0,
  74,0,77,81,0,77,76,0, 74,0,71,0,67,0,74,0]},
 setup:{bpm:90,chords:'F Em Dm C F Em Dm G',voice:'sine',swing:.16,melody:[
  69,0,0,72,0,76,0,0, 71,0,0,67,0,0,0,0,
  65,0,0,69,0,72,0,0, 67,0,0,64,0,0,0,0,
  69,0,0,72,0,77,0,0, 76,0,0,71,0,0,0,0,
  74,0,0,72,0,69,0,0, 71,0,0,74,0,0,0,0]},
 pick:{bpm:120,chords:'Dm Bb F A Dm',voice:'triangle',beat:true,melody:[
  74,0,69,0,77,0,76,0, 74,0,70,0,65,0,69,0,
  72,0,69,0,77,0,81,0, 76,73,69,0,76,73,69,0,
  74,69,77,69,81,77,81,86]},
 clash:{bpm:120,chords:'E',voice:'square',beat:true,melody:[64,0,68,71,76,0,80,83]},
 split:{bpm:120,chords:'C',voice:'sine',melody:[72,0,76,79,84,0,91,0]},
 waiting:{bpm:112,chords:'Am Em F G Am C Dm E',voice:'triangle',beat:true,melody:[
  69,0,0,72,0,71,0,0, 67,0,0,64,0,0,0,0,
  65,0,0,69,0,72,0,0, 71,0,0,74,0,0,0,0,
  69,0,0,72,0,76,0,0, 79,0,0,76,0,0,0,0,
  77,0,0,74,0,69,0,0, 71,0,0,68,0,0,0,0]},
 final:{bpm:124,chords:'D G Bm A D G A D',voice:'triangle',beat:true,melody:[
  74,74,0,78,81,0,86,0, 83,0,79,0,74,0,0,0,
  78,78,0,81,83,0,86,0, 85,0,81,0,76,0,0,0,
  78,0,81,0,86,0,81,0, 83,0,79,0,74,0,79,0,
  81,0,85,0,88,0,85,0, 86,0,0,0,0,0,0,0]}
}
for(const theme of Object.values(themes))theme.chords=theme.chords.split(' ').map(name=>harmony[name])
const pitch=midi=>440*2**((midi-69)/12)
let track,lobbyMusic,scene='home'
function playLobby(){
 if(!lobbyMusic){
  lobbyMusic=new Audio('ost/bgm.mp3')
  lobbyMusic.loop=true
  const gain=audio.createGain()
  gain.gain.value=.35
  audio.createMediaElementSource(lobbyMusic).connect(gain).connect(outputs.music)
 }
 const active=track={key:'lobby'}
 lobbyMusic.play().catch(()=>{
  if(track===active)track=null
 })
}
function setScene(next){
 scene=next
 syncMusic()
}
function stopMusic(){
 if(!track)return
 if(track.key==='lobby'){
  lobbyMusic.pause()
  track=null
  return
 }
 const {bus,timer}=track
 clearInterval(timer)
 track=null
 const now=audio.currentTime
 bus.gain.cancelScheduledValues(now)
 bus.gain.setTargetAtTime(0,now,.035)
 setTimeout(()=>bus.disconnect(),220)
}
function syncMusic(){
 if(scene==='sale'||demo?.paused||!levels.music||document.hidden||audio?.state!=='running')return stopMusic()
 let name=scene,key=scene,offset=0,duration=Infinity
 if(scene==='matchup'){
  const start=laneVsStartsAt(state)
  offset=(serverNow()-start)/1000
  duration=(choiceOpensAt(state)-start)/1000
 }
 if(scene==='opening'){
  offset=(serverNow()-state.introAt)/1000
  duration=introDuration/1000
 }
 if(scene==='room'){
  const s=state
  if(s.phase==='ready')name='lobby'
  else if(s.phase==='done')name=isFinalDuel(s)?'waiting':'final'
  else if(s.reveal){
   name=s.reveal.picks[0]===s.reveal.picks[1]?'clash':'split'
   offset=(serverNow()-s.reveal.at)/1000
   duration=2
  }else if(s.choice!=null){
   name='pick'
   offset=(bidWindow-choiceTime(s))/1000
   duration=bidWindow/1000
  }else if(s.winner!==null){
   name=s.price===s.teams.find(t=>t.id===s.winner)?.money?'allIn':'bid'
   offset=(bidWindow-remaining(s,serverNow()))/1000
   duration=bidWindow/1000
  }else name='waiting'
  key=[name,s.queue[0],s.price].join(':')
 }
 if(name==='lobby')key='lobby'
 if(offset>=duration)return stopMusic()
 if(track?.key===key)return
 stopMusic()
 if(name==='lobby')return playLobby()
 const bus=audio.createGain(),now=audio.currentTime
 bus.gain.value=.001
 bus.gain.linearRampToValueAtTime(.76,now+.18)
 bus.connect(outputs.music)
 const theme=themes[name],step=theme?30/theme.bpm:bidWindow/1000/(16*bidChords.length)
 const start=now+.025-Math.max(0,offset)
 let i=Math.max(0,Math.ceil((now-start)/step))
 // Only queue the next few notes so an incoming bid can change the score immediately.
 function schedule(){
  const time=audio.currentTime
  i=Math.max(i,Math.ceil((time-start)/step))
  while(start+i*step<time+.35&&i*step<duration){
   const t=start+i*step
   if(theme)playTheme(bus,t,theme,i,step)
   else playBid(bus,t,i,name==='allIn')
   i++
  }
  if(time>=start+duration)stopMusic()
 }
 track={key,bus,timer:setInterval(schedule,90)}
 schedule()
}
function playTheme(bus,t,theme,i,step){
 const n=i%8,bar=Math.floor(i/8),chord=theme.chords[bar%theme.chords.length]
 const at=t+(n%2?step*(theme.swing||0):0)
 const note=theme.melody[i%theme.melody.length]
 if(note){
  tone(bus,at,pitch(note),step*2.4,theme.voice==='square' ? .022 : .061,theme.voice)
  tone(bus,at+step*1.5,pitch(note),step*1.6,.009,'sine')
 }
 if(n===0||n===4){
  tone(bus,t,pitch(n?chord[2]-12:chord[0]-12),step*3.8,.095)
  for(const pitchId of chord.slice(1))tone(bus,t,pitch(pitchId+12),step*4,.013,'sine')
 }
 if(n%2)tone(bus,at,pitch(chord[(n-1)/2]+12),step*1.25,.033,'triangle')
 if(theme.beat){
  if(n===0||n===4)tone(bus,t,125,.18,.09,'sine',40)
  if(n===2||n===6)tone(bus,t,240,.09,.021,'triangle',110)
  if(n%2)tone(bus,at,3300,.04,.007,'square',1800)
 }
}
const bidChords=[harmony.Am,harmony.F,harmony.G,harmony.Am,harmony.E]
function playBid(bus,t,i,full){
 const chord=bidChords[Math.floor(i/16)]
 if(i%4===0){
  tone(bus,t,135,.16,.1,'sine',43)
  tone(bus,t,pitch(chord[0]),.38,.08)
 }
 if(i%4===2)tone(bus,t,3600,.06,.012,'square',1300)
 if(i%2===0||i>=56){
  const index=[0,2,1,3,2,1,3,1][(i>=56?i:i/2)%8]
  tone(bus,t,pitch(chord[index]+24),.185,.032)
 }
 if(full&&i%2)tone(bus,t,pitch(chord[0]+12),.115,.022,'square')
 if(i>=56&&i%8===0)tone(bus,t,880+(i-56)*22,.21,.037,'sine')
}
