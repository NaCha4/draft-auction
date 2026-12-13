const {createRoom,createLolRoom,eligible,bid,settle}=require('./auction.js')
const assert=require('node:assert/strict')
const roster=Array.from({length:10},(_,i)=>'선수'+i)
for(const ids of [[],[1],[1,1],[1,2,3],[1,10]])assert.throws(()=>createLolRoom(roster,ids,100,10,true))
assert.throws(()=>createLolRoom(roster.slice(1),[0,1],100,10,true))
for(const fixed of [true,false])for(let a=0;a<9;a++)for(let b=a+1;b<10;b++){
 const s=createLolRoom(roster,[a,b],100,10,fixed)
 assert.equal(s.queue.length,8)
 s.phase='live'
 while(s.queue.length){
  const choices=s.teams.filter(t=>eligible(s,t))
  assert(choices.length)
  if(s.queue.length%2)assert(bid(s,choices[0].id,s.queue[0],10))
  settle(s)
 }
 assert.equal(s.phase,'done')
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
 assert(!bid(s,0,first,11))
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
