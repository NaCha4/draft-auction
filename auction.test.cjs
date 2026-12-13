const {createRoom,bid,settle}=require('./auction.js')
const assert=require('node:assert/strict')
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
