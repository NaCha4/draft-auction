/* Shared between the browser and the database trigger. Only numeric game facts leave the server. */
const broadcastFacts = s=>{
 const log=s.log||[],target=s.queue?.[0],offer=s.offer||s
 const player=id=>'P'+id
 const team=id=>s.teams.findIndex(t=>t.id===id)+1
 const sales=log.filter(r=>!r.deferred).map(r=>({player:player(r.player),team:team(r.id),gold:r.price}))
 const teams=s.teams.map((t,i)=>({
  team:i+1,captain:player(t.id),left:t.money,
  budget:t.money+sales.reduce((n,r)=>n+(r.team===i+1?r.gold:0),0)
 }))
 const top=sales.reduce((best,r)=>r.gold>(best?.gold||0)?r:best,null)
 const latest=log[0]
 const done=s.phase==='done'
 const bid=offer.price>0
 const key=done?'news':[log.length,target,offer.price,team(offer.winner)].join('_')
 const facts={key,teams,sales,top}
 if(!done){
  facts.target=player(target)
  if(s.choice!=null)facts.other=player(s.choice)
  if(bid)facts.bid={team:team(offer.winner),gold:offer.price}
  else if(latest?.deferred)facts.deferred=player(latest.player)
  else if(latest)facts.lastSale=sales[0]
 }
 return facts
}
const crowdNames=['탑은고독하다','협곡의망령','정글차이','낭만파','분석데스크']
if(typeof module!=='undefined')module.exports={broadcastFacts,crowdNames}
