// Build a local replay with the same bidding and settlement rules as a live room.
function demoFrames(fixed){
 const names=['바다','노을','뭉치','달토끼','단풍','초코','별사탕','구름','라임','호두']
 const s=fixed?createLolRoom(names,[0,1],1000,10,true):createRandomRoom(names,[0,1],1000,10)
 const roomData={game:s,host:'demo',presence:{demo:{tab:true},viewer:{tab:true,watch_tab:true}},voted:{}}
 const frames=[]
 let time=0,pair=null
 function record(effect){
  frames.push(structuredClone({time,state:s,roomData,pair,effect}))
 }
 function raise(delay,amount){
  const side=s.winner===0?1:0
  const reversal=s.winner!==null&&delay>=bidWindow-1000
  time+=delay
  if(!bid(s,s.teams[side].id,s.queue[0],amount))throw Error('Invalid demo bid')
  s.bidAt=time
  record(reversal?'reversal':'bid')
 }
 function sell(){
  // Leave the all-in effect on screen briefly when settlement is immediate.
  time+=remaining(s,time)||1400
  finishTurn(s)
 }
 if(fixed){
  startAuction(s)
  for(const [first,offset,raises] of [
   [0,1,[[2500,70],[2200,160]]],
   [1,0,[]],
   [1,0,[[2400,120],[bidWindow-700,260]]],
   [1,1,[[2300,150],[2100,340],[2200,840]]]
  ]){
   s.choiceAt=time
   record()
   const opens=choiceOpensAt(s)
   time=opens+bidWindow/2
   const votes=roomData.voted[roundKey(s)]={[first]:true,last:first}
   record()
   time=opens+bidWindow
   votes[1-first]=true
   votes.last=1-first
   const player=s.queue[offset]
   if(!raises.length){
    const picks=[s.choice,s.queue[0]]
    s.reveal={at:time,picks}
    record()
    time+=2000
    resolveLane(s,picks,votes)
    delete s.reveal
   }else{
    resolveLane(s,[player,player],votes)
    s.bidAt=time
    record('bid')
    for(const [delay,amount] of raises)raise(delay,amount)
    sell()
   }
  }
  record()
  time+=2600
  roomData.rpsReady={r1:{0:time}}
  record()
  time+=900
  roomData.rpsReady.r1[1]=time
  pair=[1,0]
  record()
  time+=2200
  roomData.blueTeam=winnerOf(pair)
 }else{
  s.introAt=time
  record()
  time+=introDuration
  startAuction(s)
  for(const prices of [[30,90,150],[60,220],[40,160],[80,150,300],[70,180],[190],[360]]){
   s.bidAt=time
   record()
   for(const amount of prices)raise(2200,amount)
   sell()
  }
 }
 record()
 return frames
}

function startDemo(fixed){
 const frames=demoFrames(fixed)
 let index=0,last=performance.now()
 demo={time:0,paused:false,speed:1}
 const bar=document.createElement('nav')
 bar.id='demoBar'
 bar.setAttribute('aria-label','데모 재생')
 bar.innerHTML=`<b>${eye}<span id="demoLabel">${fixed?'롤':'랜덤'} 데모</span></b>
  <button id="pauseDemo">일시정지</button><button id="demoSpeed">1배속</button>
  <button id="replayDemo">다시 보기</button>
  <button id="exitDemo" aria-label="데모 나가기" title="데모 나가기">×</button>`
 document.body.append(bar)
 const pause=$('#pauseDemo'),speed=$('#demoSpeed'),label=$('#demoLabel')
 pause.onclick=()=>{
  demo.paused=!demo.paused
  if(demo.paused)radio.stop()
  pause.textContent=demo.paused?'재생':'일시정지'
  syncMusic()
 }
 speed.onclick=()=>{
  demo.speed=demo.speed===1?2:1
  speed.textContent=demo.speed+'배속'
 }
 $('#replayDemo').onclick=()=>location.reload()
 $('#exitDemo').onclick=leave
 function tick(){
  const now=performance.now()
  if(!document.hidden&&!demo.paused)demo.time+=Math.min(200,now-last)*demo.speed
  last=now
  const frame=frames[index]
  if(demo.time<frame.time)return
  state=frame.state
  current=frame.roomData
  if(fixed&&state.phase==='done')label.textContent='롤 데모'
  hands=frame.pair?{key:duelKey(),pair:frame.pair}:null
  render()
  if(frame.effect)bidBurst(state,frame.effect==='reversal')
  if(++index===frames.length){
   clearInterval(timer)
   pause.hidden=speed.hidden=true
   $('#results .resultActions').insertAdjacentHTML('afterbegin','<button id="watchAgain" class="primary">다시 보기</button>')
   $('#watchAgain').onclick=()=>location.reload()
  }
 }
 const timer=setInterval(tick,50)
 tick()
}
