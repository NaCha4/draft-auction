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
 return t.members.length<s.names.length/s.teams.length
}
function bid(s,id,target,amount){
 const team=s.teams.find(t=>t.id===id)
 if(s.phase!=='live'||s.queue[0]!==target||!team||!eligible(s,team)||s.winner===id||
 !Number.isSafeInteger(amount)||amount<s.price+s.step||amount%s.step||amount>team.money)return false
 s.price=amount
 s.winner=id
 return true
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
 s.log.unshift({player,id:team.id,price:s.price})
 s.price=0
 s.winner=null
 if(!s.queue.length)s.phase='done'
}
if(typeof module!=='undefined')module.exports={createRoom,bid,settle}
