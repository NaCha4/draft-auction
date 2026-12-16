const lanes=['탑','정글','미드','원딜','서폿']
// Bidding and player selection share the same window in database.rules.json.
const bidWindow=10000
// Keep in sync with the minimum opening time in database.rules.json.
const introDuration=5000
const laneSaleDuration=2000
const laneVsDuration=2000
const revealDuration=picks=>picks[0]===picks[1]?2000:5000
const choiceOpensAt=s=>laneVsStartsAt(s)+(s.quickBid?laneVsDuration:0)
function laneVsStartsAt(s){
 const sale=s.log[0]
 const paid=sale?.price>0&&!sale.automatic&&!sale.deferred
 return s.choiceAt+(s.quickBid&&paid?laneSaleDuration:0)
}
const lanePrice=10
const introLeft=(s,now)=>Math.max(0,s.introAt+introDuration-now)
function remaining(s,now){
 if(s.phase!=='live'||(s.winner===null&&(s.fixedLanes||s.bidAt==null)))return null
 if(s.winner!==null&&s.teams?.length===2){
  const opponent=s.teams.find(team=>team.id!==s.winner)
  if(minimumBid(s)>opponent.money)return 0
 }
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
function startAuction(s,random=Math.random){
 if(s.phase!=='ready')return
 delete s.introAt
 if(s.fixedLanes){
  s.quickBid=true
  s.step=lanePrice
  for(const team of s.teams)assignPartner(s,team.id,team)
  // Each remaining lane has both players. Shuffle the pairs as units.
  const firstPlayers=s.queue.filter(id=>id%2===0)
  shuffleQueue(firstPlayers,random)
  s.queue=firstPlayers.flatMap(id=>[id,id+1])
 }
 s.phase='live'
 prepareLane(s)
}
function prepareLane(s){
 delete s.choice
 delete s.choiceAt
 if(s.fixedLanes&&s.queue.length&&s.queue.includes(s.queue[0]^1))s.choice=s.queue[0]^1
}
// Both votes and the last side are committed atomically. With two voters,
// the other side necessarily arrived first, even within the same millisecond.
function openingSide(s,votes){
 const last=votes.last
 if((last!==0&&last!==1)||!votes[last])return null
 return [1-last,last].find(i=>votes[i]&&s.teams[i].money>=lanePrice)??null
}
function resolveLane(s,picks,votes={}){
 if(s.phase!=='live'||s.choice==null||s.winner!==null)return false
 const pair=[s.queue[0],s.choice]
 if(picks.length!==2||!picks.every(i=>pair.includes(i)))return false
 delete s.choice
 delete s.choiceAt
 if(picks[0]===picks[1]){
  const index=s.queue.indexOf(picks[0])
  ;[s.queue[0],s.queue[index]]=[s.queue[index],s.queue[0]]
  if(s.quickBid){
   const side=openingSide(s,votes)
   if(side===null)settle(s)
   else{
    s.winner=s.teams[side].id
    s.price=lanePrice
   }
  }
 }else{
  picks.forEach((player,index)=>{
   const team=s.teams[index]
   team.members.push(player)
   s.log.unshift({player,id:team.id,price:0,automatic:true})
  })
  s.queue=s.queue.filter(i=>!pair.includes(i))
  if(!s.queue.length)s.phase='done'
  prepareLane(s)
 }
 return true
}
function createLolRoom(names,leaders,budget,step,fixedLanes){
 if(names.length!==10||!validRoster(names,leaders)){
  throw new Error('참가자 10명과 입찰자 2명이 필요합니다.')
 }
 return {...createRoom(names,leaders,budget,step,!fixedLanes),fixedLanes}
}
function validRoster(names,leaders){
 return names.every(n=>n.trim())&&new Set(names.map(n=>n.trim())).size===names.length&&
  leaders.length===2&&new Set(leaders).size===2&&leaders.every(i=>Number.isInteger(i)&&names[i])
}
function changeLeaders(s,leaders){
 if(s.phase!=='ready'||s.teams.length!==2||!Array.isArray(leaders)||!validRoster(s.names,leaders))return false
 // Give outgoing leaders the queue positions vacated by their replacements.
 const outgoing=s.teams.map(t=>t.id).filter(id=>!leaders.includes(id))
 s.queue=s.queue.map(id=>leaders.includes(id)?outgoing.shift():id)
 if(s.fixedLanes)s.queue.sort((a,b)=>a-b)
 s.teams=s.teams.map((team,i)=>({...team,id:leaders[i],members:[leaders[i]]}))
 return true
}
function createRandomRoom(names,leaders,budget,step){
 if(![8,10,12].includes(names.length)||!validRoster(names,leaders))throw new Error('참가자 8·10·12명과 입찰자 2명이 필요합니다.')
 return {...createRoom(names,leaders,budget,step,true),fixedLanes:false}
}
function shuffleQueue(queue,random){
 for(let i=queue.length-1;i>0;i--){
  const j=Math.floor(random()*(i+1))
  ;[queue[i],queue[j]]=[queue[j],queue[i]]
 }
}
function createRoom(names,leaders,budget,step,shuffle){
 const queue=names.map((_,i)=>i).filter(i=>!leaders.includes(i))
 if(shuffle)shuffleQueue(queue,Math.random)
 return {names,step,queue,teams:leaders.map(id=>({id,money:budget,members:[id]})),
  phase:'ready',price:0,winner:null,log:[],online:[],taken:[]}
}
function eligible(s,t){
 return t.members.length<s.names.length/s.teams.length &&
  (!s.fixedLanes||!t.members.some(i=>Math.floor(i/2)===Math.floor(s.queue[0]/2)))
}
function minimumBid(s){return s.price===0?s.step:s.price+10}
function bid(s,id,target,amount){
 const team=s.teams.find(t=>t.id===id)
 if(s.phase!=='live'||s.choice!=null||s.queue[0]!==target||!team||!eligible(s,team)||s.winner===id||
 !Number.isSafeInteger(amount)||amount<minimumBid(s)||amount>team.money)return false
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
function isRetry(s,player=s.queue[0]){
 return !s.fixedLanes&&s.log.some(entry=>entry.deferred&&entry.player===player)
}
function finishTurn(s){
 if(s.phase!=='live'||s.choice!=null)return
 if(!s.fixedLanes&&s.winner===null&&!isRetry(s)){
  const player=s.queue.shift()
  s.queue.push(player)
  s.log.unshift({player,price:0,deferred:true})
  delete s.bidAt
  return
 }
 settle(s)
}
function settle(s){
 if(s.phase!=='live'||s.choice!=null)return
 const choices=s.teams.filter(t=>eligible(s,t))
 const fewest=Math.min(...choices.map(t=>t.members.length))
 const tied=choices.filter(t=>t.members.length===fewest)
 const team=choices.find(t=>t.id===s.winner)||tied[Math.floor(Math.random()*tied.length)]
 const player=s.queue.shift()
 team.members.push(player)
 team.money-=s.price
 // Keep the actual sale first in the log for Firebase settlement validation.
 if(s.fixedLanes)assignPartner(s,player,team)
 else if(s.teams.length===2&&team.members.length===s.names.length/2){
  const opponent=s.teams.find(t=>t!==team)
  for(const remainingPlayer of s.queue){
   opponent.members.push(remainingPlayer)
   s.log.unshift({player:remainingPlayer,id:opponent.id,price:0,automatic:true})
  }
  s.queue=[]
 }
 s.log.unshift({player,id:team.id,price:s.price})
 s.price=0
 s.winner=null
 delete s.bidAt
 if(!s.queue.length)s.phase='done'
 prepareLane(s)
}
if(typeof module!=='undefined')module.exports={createRoom,createLolRoom,createRandomRoom,changeLeaders,eligible,bid,settle,finishTurn,auctionOrder,startAuction,remaining,resolveLane,introLeft,choiceOpensAt}
