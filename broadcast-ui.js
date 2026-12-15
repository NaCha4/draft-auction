const broadcastView={feed:{},history:[],key:null,watching:false,closed:false}
function showBroadcast(s){
 const view=broadcastView
 view.state=s
 if(!demo&&!view.watching&&current.lease){
  view.watching=true
  room.root.child('broadcasts/'+code+'/'+current.lease+'/feed').on('child_added',snap=>{
   view.feed[snap.key]=snap.val()
   if(view.key===snap.key)paintBroadcast()
  },()=>{view.watching=false})
 }
 const facts=broadcastFacts(s)
 if(s.phase==='live'){
  const aside=document.createElement('aside')
  aside.id='crowd'
  aside.innerHTML='<button type="button" aria-controls="crowdLines"></button><div id="crowdLines" role="log" aria-label="가상 관중 채팅"></div>'
  main.append(aside)
  aside.firstChild.onclick=()=>{
   view.closed=!view.closed
   paintBroadcast()
  }
  if(view.key!==facts.key){
   view.history.push(facts)
   if(view.history.length>8)view.history.shift()
  }
 }
 view.key=facts.key
 view.facts=facts
 paintBroadcast()
}
function localLines(f){
 const {bid,teams,target,other,top,lastSale,deferred}=f
 const line=(n,text)=>({speaker:crowdNames[n],text})
 if(bid){
  const {gold,team}=bid,t=teams[team-1]
  const hot=gold>=t.budget/2
  return [
   line(team===1?0:2,team===1?(hot?'우리 지갑 좀 살려줘':'1팀 여기까지만 가자'):(hot?'2팀 올인 가자 ㅋㅋ':'2팀 기세 좋다')),
   line(4,gold+'골드! 이대로 낙찰되면 '+(t.left-gold)+' 남아요'),
   hot?line(3,target+' 믿고 가는 거지'):line(1,top?top.player+' 기록 깨러 가나 ㅋㅋ':'다음 호가 누가 부르냐')
  ]
 }
 const lines=[]
 if(deferred)lines.push(line(1,deferred+' 한 바퀴 더 돕니다 ㅋㅋ'))
 if(lastSale)lines.push(line(4,lastSale.team+'팀 '+lastSale.player+' '+(lastSale.gold?lastSale.gold+'골드 낙찰':'무료 영입')))
 lines.push(line(3,other?target+' vs '+other+' 이건 못 고른다':target+' 등장! 일단 박수부터'))
 lines.push(other?line(2,'2팀 이번엔 눈치싸움 이기자'):line(0,top?top.player+'보다 싸게 데려오자':'1팀 시작부터 무리하지 말자'))
 return lines
}
function localArticle(f){
 if(!f.top)return {headline:'지갑을 열지 않고 완성한 두 팀',analysis:'모든 선수가 무료로 배정됐다. 두 팀장 모두 예산을 고스란히 지켰다.',quote:'오늘의 승자는 양 팀의 통장입니다.'}
 const {player,gold,team}=f.top
 const share=gold/f.teams[team-1].budget
 return {headline:player+', '+gold+'골드로 최고가… '+(share>=.5?'팀장이 건 승부수':'경매장 시선 집중'),
  analysis:f.teams.map(t=>t.team+'팀 잔액 '+t.left+'골드').join(', ')+'로 경매가 마무리됐다.',
  quote:share>=.5?'이 가격이면 첫 킬보다 첫 영수증이 더 무섭겠는데요.':'이제 하이라이트 영상에 몸값 자막이 따라다니겠네요.'}
}
function eventLines(event,generated){
 if(!generated)return localLines(event)
 // The bid hasn't been deducted yet. Keep financial commentary tied to this snapshot.
 if(!event.bid)return generated.lines
 const {team,gold}=event.bid
 const left=event.teams[team-1].left-gold
 return generated.lines.map(line=>line.speaker===crowdNames[4]?
  {...line,text:team+'팀 '+gold+'골드 낙찰 시 잔액 '+left+'골드'}:line)
}
function paintBroadcast(){
 const {feed,state:s,facts:f,history,closed}=broadcastView
 const nick=text=>text.replace(/P(\d+)/g,(_,id)=>s.names[id]??'선수')
 const ai=feed[f.key]
 if(f.key==='news'){
  const article=$('#auctionNews')
  if(!article)return
  const news=ai||localArticle(f)
  const team=n=>(s.fixedLanes?current.blueTeam:0)===n-1?'블루팀':'레드팀'
  const format=text=>nick(text.replace(/([12])팀/g,(_,n)=>team(+n)))
  const top=f.top,t=top&&f.teams[top.team-1]
  const lead=top?team(top.team)+' 최고가 영입은 '+nick(top.player)+'. 계약금은 '+top.gold+'골드로, 초기 예산 '+t.budget+'골드의 '+Number((100*top.gold/t.budget).toFixed(1))+'%다.':
   '이번 내전 경매에서 두 팀의 총지출은 0골드였다.'
  article.replaceChildren()
  for(const [tag,text] of [['small','내전 스포츠  /  '+(ai?'GPT Luna':'자동 요약')+' · 가상 기사'],['h3','[속보] '+format(news.headline)],['p',lead],['p',format(news.analysis)],['blockquote','“'+format(news.quote)+'”  — 가상 해설위원']]){
   const el=document.createElement(tag)
   el.textContent=text
   article.append(el)
  }
  return
 }
 const list=$('#crowdLines')
 if(!list)return
 const toggle=list.previousElementSibling
 toggle.textContent='● 가상 관중  ·  '+(ai?'GPT Luna':'자동 중계')+(closed?'  ＋':'  −')
 toggle.setAttribute('aria-expanded',String(!closed))
 list.hidden=closed
 const lines=history.flatMap(event=>eventLines(event,feed[event.key])).slice(-18)
 list.replaceChildren()
 for(const {speaker,text} of lines){
  const row=document.createElement('div'),name=document.createElement('b')
  name.textContent=speaker
  name.className='fan'+crowdNames.indexOf(speaker)
  row.append(name,document.createTextNode(nick(text)))
  list.append(row)
 }
 list.scrollTop=list.scrollHeight
}
