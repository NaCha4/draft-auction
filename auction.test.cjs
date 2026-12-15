const {createRoom,createLolRoom,createRandomRoom,changeLeaders,eligible,bid,settle,finishTurn,auctionOrder,startAuction,remaining,resolveLane,introLeft,choiceOpensAt}=require('./auction.js')
const assert=require('node:assert/strict')
const roster=Array.from({length:10},(_,i)=>'선수'+i)
for(const fixed of [true,false]){
 const room=createLolRoom(roster,[0,1],100,10,fixed)
 room.introAt=10000
 assert.equal(introLeft(room,10000),5000)
 assert.equal(introLeft(room,15000),0)
 assert.equal(remaining(room,10000),null)
 assert(!bid(room,0,room.queue[0],10))
 startAuction(room)
 assert.equal(room.introAt,undefined)
 assert.equal(room.phase,'live')
}
{
 const room=createLolRoom(roster,[2,3],100,10,true)
 startAuction(room,()=>0)
 assert.deepEqual(room.queue,[4,5,6,7,8,9,0,1])
 assert.equal(room.choice,5)
}
for(const first of [0,1])for(const offset of [0,1]){
 const room=createLolRoom(roster,[0,1],100,25,true)
 startAuction(room)
 const player=room.queue[offset]
 const nextChoice=room.queue[3]
 room.choiceAt=5000
 assert.equal(choiceOpensAt(room),7000)
 assert(resolveLane(room,[player,player],{0:true,1:true,last:1-first}))
 assert.equal(room.price,10)
 assert.equal(room.winner,first)
 assert.equal(room.queue[0],player)
 assert.equal(room.teams[first].money,100)
 room.bidAt=7500
 assert.equal(remaining(room,7500),10000)
 assert.equal(remaining(room,17499),1)
 assert.equal(remaining(room,17500),0)
 assert(!bid(room,first,player,20))
 assert(!bid(room,1-first,player,19))
 assert(bid(structuredClone(room),1-first,player,20))
 finishTurn(room)
 assert.equal(room.teams[first].money,90)
 assert(room.teams[first].members.includes(player))
 assert.equal(room.choice,nextChoice)
 room.choiceAt=17500
 assert.equal(choiceOpensAt(room),21500)
}
for(const [votes,balance,winner] of [[{0:true,last:0},100,0],[{0:true,1:true,last:1},9,1],[{},100,null]]){
 const room=createLolRoom(roster,[0,1],100,10,true)
 startAuction(room)
 room.teams[0].money=balance
 const nextChoice=room.queue[3]
 assert(resolveLane(room,[room.queue[0],room.queue[0]],votes))
 assert.equal(room.winner,winner)
 if(winner===null)assert.equal(room.choice,nextChoice)
}
for(const size of [4,5,6]){
 const names=Array.from({length:size*2},(_,i)=>'선수'+i)
 const s=createRandomRoom(names,[0,1],120,15)
 s.online=[0,1,4]
 s.taken=[0,1,3,4]
 const before=structuredClone(s)
 for(const ids of [[],[0],[0,0],[0,-1],[0,names.length],[1,2,3],['0',1]])assert(!changeLeaders(s,ids))
 assert.deepEqual(s,before)
 assert(changeLeaders(s,[4,1]))
 assert.deepEqual(s.queue,before.queue.map(id=>id===4?0:id))
 assert.deepEqual(s.teams,[{id:4,money:120,members:[4]},{id:1,money:120,members:[1]}])
 assert.deepEqual(s.online,before.online)
 assert.deepEqual(s.taken,before.taken)
 assert.equal(s.step,15)
 startAuction(s)
 assert(!changeLeaders(s,[0,1]))
 assert(!bid(s,0,s.queue[0],15))
 assert(bid(s,4,s.queue[0],15))
 while(s.queue.length)finishTurn(s)
 assert(!changeLeaders(s,[0,1]))
 assert.equal(new Set(s.teams.flatMap(t=>t.members)).size,names.length)
}
for(const pair of [[2,3],[7,4],[1,0]]){
 const s=createLolRoom(roster,[0,1],100,10,true)
 assert(changeLeaders(s,pair))
 startAuction(s,()=>0.5)
 const fresh=createLolRoom(roster,pair,100,10,true)
 startAuction(fresh,()=>0.5)
 assert.deepEqual(s,fresh)
}
for(const fixed of [false,true])for(const side of [0,1]){
 const room=createLolRoom(roster,[6,9],100,10,fixed)
 startAuction(room)
 if(fixed)resolveLane(room,[room.queue[0],room.queue[0]],{0:true,1:true,last:side})
 room.teams[1-side].money=50
 const winner=room.teams[side].id
 for(const price of [40,41,50,51]){
  const turn=structuredClone(room)
  assert(bid(turn,winner,turn.queue[0],price))
  turn.bidAt=1000
  assert.equal(remaining(turn,1000),price===40?10000:0)
 }
}
for(const size of [4,5,6]){
 const s=createRandomRoom(Array.from({length:size*2},(_,i)=>'선수'+i),[0,1],100,10)
 startAuction(s)
 const order=s.queue.slice()
 s.bidAt=500
 assert.equal(remaining(s,10499),1)
 assert.equal(remaining(s,10500),0)
 for(const id of order){
  assert.equal(s.queue[0],id)
  if(id===order[1])assert(bid(s,0,id,11))
  finishTurn(s)
 }
 assert.deepEqual(s.queue,order.filter(id=>id!==order[1]))
 finishTurn(s)
 assert.equal(s.teams[1].members[1],order[0])
 while(s.queue.length)finishTurn(s)
 assert.equal(s.phase,'done')
 assert.deepEqual(s.teams.map(t=>t.members.length),[size,size])
 assert.deepEqual(s.teams.map(t=>t.money),[89,100])
 for(const side of [0,1]){
  const room=createRandomRoom(s.names,[0,1],100,10)
  startAuction(room)
  finishTurn(room)
  const pending=room.queue.slice(size-1)
  for(let i=1;i<size;i++){
   assert(bid(room,side,room.queue[0],10))
   finishTurn(room)
  }
  assert.equal(room.phase,'done')
  assert.deepEqual(room.queue,[])
  assert.deepEqual(room.teams[1-side].members,[1-side,...pending])
  assert.equal(room.teams[1-side].money,100)
  assert.equal(room.log[0].price,10)
  assert.equal(room.log.filter(l=>l.automatic&&l.price===0&&l.id===1-side).length,pending.length)
 }
}
const timed={phase:'live',winner:null}
assert.equal(remaining(timed,0),null)
timed.winner=0
timed.bidAt=1000
assert.equal(remaining(timed,1000),10000)
assert.equal(remaining(timed,7500),3500)
timed.bidAt=7500
assert.equal(remaining(timed,8000),9500)
assert.equal(remaining(timed,17500),0)
for(const fixed of [true,false]){
 const room=createLolRoom(roster,[0,1],100,10,fixed)
 room.queue=[5,2,3,6,7,4,8,9]
 room.phase='live'
 assert.equal(auctionOrder(room).length,fixed?4:8)
 assert(!bid(room,0,5,9))
 assert(bid(room,0,5,25))
 assert(!bid(room,1,5,34))
 assert(bid(room,1,5,35))
 assert(bid(room,0,5,46))
 assert(bid(room,1,5,100))
 settle(room)
 assert.deepEqual(room.log[0],{player:5,id:1,price:100})
 assert.equal(room.teams[1].money,0)
 assert.equal(room.teams[0].money,100)
 assert.equal(room.queue.includes(4),!fixed)
 if(fixed)assert.deepEqual(room.log[1],{player:4,id:0,price:0,automatic:true})
}
for(const ids of [[],[1],[1,1],[1,2,3],[1,10]])assert.throws(()=>createLolRoom(roster,ids,100,10,true))
assert.throws(()=>createLolRoom(roster.slice(1),[0,1],100,10,true))
for(const fixed of [true,false])for(let a=0;a<9;a++)for(let b=a+1;b<10;b++){
 const s=createLolRoom(roster,[a,b],100,10,fixed)
 assert.equal(s.queue.length,8)
 startAuction(s)
 const split=fixed&&Math.floor(a/2)!==Math.floor(b/2)
 assert.equal(s.queue.length,split?6:8)
 assert.equal(auctionOrder(s).length,fixed?(split?3:4):8)
 assert.deepEqual(s.teams[0].members,split?[a,b^1]:[a])
 assert.deepEqual(s.teams[1].members,split?[b,a^1]:[b])
 assert(s.log.every(entry=>entry.price===0&&entry.automatic))
 assert(s.teams.every(t=>t.money===100))
 while(s.queue.length){
  if(fixed){
   assert.equal(s.choice,s.queue[0]^1)
   assert(!bid(s,a,s.queue[0],10))
   const selected=s.log.length%4?s.choice:s.queue[0]
   const other=structuredClone(s)
   const pair=[s.choice,s.queue[0]]
   assert(resolveLane(other,pair))
   other.teams.forEach((t,i)=>{
    assert.equal(t.members.at(-1),pair[i])
    assert.equal(t.money,s.teams[i].money)
   })
   assert(resolveLane(s,[selected,selected],{0:true,1:true,last:1}))
   assert.equal(s.queue[0],selected)
   assert(!resolveLane(s,[selected,selected]))
  }
  const choices=s.teams.filter(t=>eligible(s,t))
  assert(choices.length)
  if(s.queue.length%2)assert(bid(s,choices[0].id,s.queue[0],10))
  settle(s)
 }
 assert.equal(s.phase,'done')
 assert.equal(s.log.length,8)
 assert.equal(new Set(s.log.map(l=>l.player)).size,8)
 if(fixed)assert.equal(s.log.filter(l=>l.automatic).length,split?5:4)
 else assert(s.log.some(l=>l.automatic&&l.price===0))
 for(const team of s.teams){
  assert.equal(team.members.length,5)
  if(fixed)assert.equal(new Set(team.members.map(i=>Math.floor(i/2))).size,5)
 }
}
for(let n=4;n<=20;n++)for(let k=2;k<=n/2;k++){
 if(n%k)continue
 const names=Array.from({length:n},(_,i)=>String(i))
 const s=createRoom(names,names.slice(0,k).map(Number),100,10,true)
 const first=s.queue[0]
 assert(!bid(s,0,first,10))
 s.phase='live'
 assert(!bid(s,k,first,10))
 assert(!bid(s,0,first,10.5))
 assert(!bid(s,0,first,110))
 assert(bid(s,0,first,10))
 assert(!bid(s,1,first,10))
 assert(!bid(s,0,first,20))
 assert(bid(s,1,first,30))
 settle(s)
 assert.equal(s.teams[1].money,70)
 assert(!bid(s,0,first,40))
 assert(!bid(s,1,s.queue[0],80))
 if(n/k===2)assert(!bid(s,1,s.queue[0],10))
 for(let i=1;i<n-k;i++)settle(s)
 assert.equal(s.phase,'done')
 assert(s.teams.every(t=>t.members.length===n/k))
 assert.equal(new Set(s.teams.flatMap(t=>t.members)).size,n)
}
