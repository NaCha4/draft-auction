const lanes=['탑','정글','미드','원딜','서폿']
const bidWindow=10000
function remaining(s,now){
 if(s.phase!=='live'||s.winner===null)return null
 // A live bid from before timed auctions has already passed its deadline.
 return Math.max(0,Math.min(bidWindow,(s.bidAt??0)+bidWindow-now))
}
function assignPartner(s,player,team){
 const other=player^1
 const index=s.queue.indexOf(other)
 if(index<0)return
 const opponent=s.teams.find(t=>t.id!==team.id)
 s.queue.splice(index,1)
 opponent.members.push(other)
 s.log.unshift({player:other,id:opponent.id,price:0,automatic:true})
}
function startAuction(s){
 if(s.phase!=='ready')return
 if(s.fixedLanes)for(const team of s.teams)assignPartner(s,team.id,team)
 s.phase='live'
}
function createLolRoom(names,leaders,budget,step,fixedLanes){
 if(names.length!==10||names.some(n=>!n.trim())||new Set(names.map(n=>n.trim())).size!==10||
    leaders.length!==2||new Set(leaders).size!==2||leaders.some(i=>!Number.isInteger(i)||!names[i])){
  throw new Error('참가자 10명과 입찰자 2명이 필요합니다.')
 }
 return {...createRoom(names,leaders,budget,step,true),fixedLanes}
}
function createRoom(names,leaders,budget,step,shuffle){
 const queue=names.map((_,i)=>i).filter(i=>!leaders.includes(i))
 if(shuffle)for(let i=queue.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1))
  ;[queue[i],queue[j]]=[queue[j],queue[i]]
 }
 return {names,step,queue,teams:leaders.map(id=>({id,money:budget,members:[id]})),
  phase:'ready',price:0,winner:null,log:[],online:[],taken:[]}
}
function eligible(s,t){
 return t.members.length<s.names.length/s.teams.length &&
  (!s.fixedLanes||!t.members.some(i=>Math.floor(i/2)===Math.floor(s.queue[0]/2)))
}
function bid(s,id,target,amount){
 const team=s.teams.find(t=>t.id===id)
 if(s.phase!=='live'||s.queue[0]!==target||!team||!eligible(s,team)||s.winner===id||
 !Number.isSafeInteger(amount)||amount<s.price+s.step||amount%s.step||amount>team.money)return false
 s.price=amount
 s.winner=id
 return true
}
function auctionOrder(s){
 if(!s.fixedLanes)return s.queue
 const seen=new Set()
 return s.queue.filter(i=>{
  const lane=Math.floor(i/2)
  if(seen.has(lane))return false
  seen.add(lane)
  return true
 })
}
function settle(s){
 if(s.phase!=='live')return
 const choices=s.teams.filter(t=>eligible(s,t))
 const fewest=Math.min(...choices.map(t=>t.members.length))
 const tied=choices.filter(t=>t.members.length===fewest)
 const team=choices.find(t=>t.id===s.winner)||tied[Math.floor(Math.random()*tied.length)]
 const player=s.queue.shift()
 team.members.push(player)
 team.money-=s.price
 // Keep the actual sale first in the log for Firebase settlement validation.
 if(s.fixedLanes)assignPartner(s,player,team)
 s.log.unshift({player,id:team.id,price:s.price})
 s.price=0
 s.winner=null
 delete s.bidAt
 if(!s.queue.length)s.phase='done'
}
if(typeof module!=='undefined')module.exports={createRoom,createLolRoom,eligible,bid,settle,auctionOrder,startAuction,remaining}
