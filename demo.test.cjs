const assert=require('node:assert/strict')
const {readFileSync}=require('node:fs')
const {join}=require('node:path')
const vm=require('node:vm')

// Run the same classic scripts as the browser, without a Firebase SDK.
const context=vm.createContext({structuredClone,window:{},location:{hash:'#demo'}})
for(const file of ['auction.js','firebase-room.js','duel.js','demo.js']){
 vm.runInContext(readFileSync(join(__dirname,file),'utf8'),context,{filename:file})
}
for(const fixed of [true,false]){
 const frames=context.demoFrames(fixed)
 const last=frames.at(-1)
 assert.equal(frames[0].time,0)
 for(const [i,{time,state:s,roomData,effect}] of frames.entries()){
  assert.equal(roomData.game,s)
  if(i)assert(time>frames[i-1].time)
  const ids=s.teams.flatMap(t=>t.members).concat(s.queue)
  assert.deepEqual(ids.sort((a,b)=>a-b),[0,1,2,3,4,5,6,7,8,9])
  for(const t of s.teams){
   const spent=s.log.filter(entry=>entry.id===t.id).reduce((sum,entry)=>sum+entry.price,0)
   assert.equal(t.money,1000-spent)
   assert(t.money>=0)
  }
  if(effect){
   const next=frames[i+1]
   const left=context.remaining(s,time)
   if(next.effect)assert(next.time-time<left)
   else{
    if(left)assert.equal(next.time-time,left)
    assert.deepEqual(next.state.log[0],{id:s.winner,player:s.queue[0],price:s.price})
   }
  }
 }
 assert.equal(last.state.phase,'done')
 assert(last.state.teams.every(team=>team.members.length===5))
 if(fixed){
  // First lane, paid sale, free split, paid sale. Voting starts after the full VS.
  const intros=Array.from(frames.filter(({state:s,time})=>s.choiceAt===time))
  assert.deepEqual(intros.map(({state:s})=>s.queue[0]).sort(),[2,4,6,8])
  assert.deepEqual(intros.map(({state:s,time})=>context.laneVsStartsAt(s)-time),[0,2000,0,2000])
  const clock=vm.runInContext('demo={time:0}',context)
  for(const {state:s} of intros){
   clock.time=context.laneVsStartsAt(s)+2000
   assert.equal(context.choiceTime(s),10000)
   clock.time+=9999
   assert.equal(context.choiceTime(s),1)
   clock.time++
   assert.equal(context.choiceTime(s),0)
   const result=frames.find(frame=>frame.time===clock.time)
   assert(result?.state.reveal||result?.effect==='bid')
  }
  const split=frames.findIndex(frame=>frame.state.reveal)
  assert.ok(split>=0)
  assert.equal(frames[split+1].time-frames[split].state.reveal.at,5000)
  assert(frames.some(frame=>frame.effect==='reversal'))
  const openings=Array.from(frames.filter(frame=>frame.state.price===10))
  assert.deepEqual(openings.map(frame=>frame.state.winner),[0,1,1])
  assert(openings.every(frame=>context.remaining(frame.state,frame.time)===10000))
  assert.equal(last.roomData.blueTeam,context.winnerOf(last.pair))
 }else{
  assert.equal(frames[0].state.phase,'ready')
  assert.equal(frames[1].time,5000)
  assert.equal(last.state.log.filter(entry=>entry.price>0).length,7)
 }
}
