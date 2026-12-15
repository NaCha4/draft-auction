const broadcastView={feed:{},key:null,watching:false}
function trimCrowd(list){
 const height=list.clientHeight
 if(!height)return
 while(list.childElementCount>1&&list.scrollHeight>height)list.firstElementChild.remove()
}
function appendCrowd(line){
 const {list,state:s}=broadcastView
 const row=document.createElement('div'),name=document.createElement('b')
 name.textContent=line.speaker
 name.className='fan'+(line.color??crowdNames.indexOf(line.speaker))
 row.append(name,document.createTextNode(line.text.replace(/P(\d+)/g,(_,id)=>s.names[id]??'선수')))
 list.append(row)
 trimCrowd(list)
}
function tickCrowd(){
 const v=broadcastView
 if(leaving||!v.list?.isConnected||v.state.phase!=='live'){
  clearInterval(v.timer)
  v.timer=null
  return
 }
 if(document.hidden||demo?.paused)return
 advanceStream(v.stream,serverNow(),v.facts,v.state.reveal,appendCrowd)
}
function showBroadcast(s){
 const v=broadcastView
 v.state=s
 const facts=broadcastFacts(s),changed=v.key!==facts.key
 v.key=facts.key
 v.facts=facts
 if(s.phase==='live'){
  if(!v.list){
   const seed=current.lease||code
   v.session=crowdSession(seed)
   v.stream=createStream(seed,s.fixedLanes)
   v.aside=document.createElement('aside')
   v.aside.id='crowd'
   v.list=document.createElement('div')
   v.list.id='crowdLines'
   v.list.setAttribute('aria-label','실시간 채팅')
   v.aside.append(v.list)
   v.resize=new ResizeObserver(()=>trimCrowd(v.list))
   v.resize.observe(v.list)
  }
  main.append(v.aside)
  if(changed){
   facts.lines=localLines(facts,v.session,v.feed.pack)
   eventLines(facts,v.feed[facts.key]).forEach(appendCrowd)
   streamEvent(v.stream,facts)
  }
  if(!v.timer){
   v.stream.next=null
   v.timer=setInterval(tickCrowd,50)
   tickCrowd()
  }
 }else{
  clearInterval(v.timer)
  v.timer=null
  v.resize?.disconnect()
  if(s.phase==='done')paintBroadcast()
 }
 if(!demo&&!v.watching&&current.lease){
  v.watching=true
  room.root.child('broadcasts/'+code+'/'+current.lease+'/feed').on('child_added',snap=>{
   v.feed[snap.key]=snap.val()
   if(v.key!==snap.key)return
   if(v.key==='news')paintBroadcast()
   else if(v.list?.isConnected)eventLines(v.facts,v.feed[v.key]).forEach(appendCrowd)
  },()=>{v.watching=false})
 }
}
const crowdDeck={
 entrance:[1,['어 왔다','본인 보고있냐ㅋㅋ','채팅치던애들 왜 조용함','어어 마이크 꺼라','디코 웃음소리 뭐냐','일단 클립 땀','ㄷㄱㄷㄱ','얘 얼마봄?']],
 thrifty:[0,['아 사지마','우리팀장 마우스 압수','아니 그만ㅋㅋ','돈 남으면 나 줘','우린 아직 멀었다고','손 떼 손 떼','님아 잠깐만','나만 불안함?']],
 hype:[2,['2팀 입찰 드가자','우리팀장 폼 뭐임','한번더 ㄱㄱ','우리꺼임 ㅅㄱ','2팀 가보자고','쫄?','어 우리 각인데','2팀 팬 여기 눕는다']],
 laugh:[1,['어어어','이걸 삼?','ㅋㅋㅋㅋㅋㅋㅋㅋ','아니 님들아','이왜진','손가락에 자아있음?','ㅁㅊㅋㅋ','채팅치다 또오름']],
 romance:[3,['사줘잉','니 돈 아니잖아ㅋㅋ','어차피 내일 못씀','남기면 이자줌?','좋아하면 그럴수있지','걍 사 일단 사','ㄱㅊ 내가 허락함','나만 맛있어보임?']],
 hot:[1,['개비싸네 진짜ㅋㅋ','0 하나 빼고 본 사람 나임','이 가격 실화냐','형 일단 디코 좀 와봐','?????','ㅁㅊ 이거 클립좀']],
 passed:[1,['다시 줄서셈ㅋㅋ','아무도 안누름?','유찰좌 입갤','앵콜ㅋㅋㅋㅋ','한바퀴 더 ㄱ','재방송 확정']],
 arrival:[3,['@ 떴다','@ 이건 사야됨','@ 본인 입장해주세요','@ 얼마면 됨?','@ 일단 찜','@ 여기요 여기']],
 choice:[2,['@ vs # 밸런스게임 뭐냐','@ 아님 #?','둘다 찍으면 안됨?','@ ㄱㄱ 아 잠만 #','나만 # 각 보임?']],
 bid:[3,['@ 이정도면 혜자지','@ 사고 생각하자','@ 본인 지금 웃고있을듯','@ 못참지','@ 일단 장바구니 ㄱ','@ 우리집 올래?']]
}
const crowdReplies=[
 [[0,'이걸 삼?'],[3,'그럼 대여함?'],[1,'대여 뭐냐ㅋㅋㅋㅋ']],
 [[1,'$ 실화냐'],[3,'무이자 됨?'],[0,'할부로 경매하냐고ㅋㅋ']],
 [[0,'나머진 뭘로 삼'],[3,'인맥'],[1,'아 인맥 ㅋㅋㅋㅋ']],
 [[2,'@한테 $ 태움??'],[3,'@한텐 비밀로 하자'],[1,'여기 다 보인다고ㅋㅋ']],
 [[1,'$에 뭐 더 딸려옴?'],[3,'디코 입장권'],[0,'원래 있잖아']],
 [[0,'취소버튼 어딨음'],[1,'없는데요'],[0,'아']],
 [[3,'싼데?'],[1,'님이 사셈 그럼'],[3,'전 관전인데요']],
 [[1,'방금 $ 본거 나만임?'],[2,'나도 봄'],[0,'난 안본걸로 할게']]
]
function crowdSession(seed){
 const used=new Set(),recent=[]
 let random=1
 for(const c of seed)random=(Math.imul(random,31)+c.charCodeAt(0))>>>0
 const choose=items=>{
  random=(Math.imul(random,1664525)+1013904223)>>>0
  return items[Math.floor(random/4294967296*items.length)]
 }
 return {used,recent,choose,replies:[]}
}
function localLines(f,session=crowdSession(f.key),pack={}){
 const {bid,teams,target,other,top,lastSale,deferred}=f
 const {choose,used,recent}=session
 const lines=[]
 function say(n,text,ai=false){lines.push({speaker:crowdNames[n],text,ai})}
 function pick(role){
  const [n,defaults]=crowdDeck[role]
  const fresh=(pack[role]||[]).filter(text=>!used.has(text))
  const available=defaults.filter(text=>!recent.includes(text))
  const template=choose(fresh.length?fresh:available.length?available:defaults)
  if(fresh.length)used.add(template)
  recent.push(template)
  if(recent.length>12)recent.shift()
  say(n,template.replaceAll('@',target).replaceAll('#',other||target),!!fresh.length)
 }
 if(bid){
  const {gold,team}=bid,t=teams[team-1]
  const high=gold>=t.budget/2
  // Keep the three replies together even if the live response arrives late.
  if(high&&(session.lastHot!==target||choose([false,false,true]))){
   session.lastHot=target
   const reply=choose(crowdReplies.filter(group=>!session.replies.includes(group)))
   session.replies.push(reply)
   if(session.replies.length===crowdReplies.length)session.replies.shift()
   for(const [n,text] of reply)say(n,text.replaceAll('@',target).replaceAll('$',String(gold)))
   say(4,team+'팀 낙찰 시 '+(t.left-gold)+'골드 남음')
   return lines
  }
  pick(choose([team===1?'thrifty':'hype','romance','laugh']))
  if(high||t.left-gold<100||choose([true,false,false])){
   say(4,choose([team+'팀 '+gold+'골드 낙찰 시 잔액 '+(t.left-gold)+'골드',
    target+' 현재 '+gold+'골드',team+'팀 예산의 '+Math.round(100*gold/t.budget)+'% 입찰 중']))
  }else if(top&&gold>top.gold&&!used.has('record:'+top.player)){
   used.add('record:'+top.player)
   say(4,top.player+'도 '+top.gold+'였는데 벌써 넘김')
  }else pick(lines[0].speaker===crowdNames[3]?'laugh':'bid')
  if(high&&lines[0].speaker!==crowdNames[1])pick('hot')
 }else{
  if(deferred){
   pick('passed')
   lines[0].text=deferred+' '+lines[0].text
  }
  if(lastSale)say(4,lastSale.team+'팀 '+lastSale.player+' '+(lastSale.gold?lastSale.gold+'골드 낙찰':'무료 영입'))
  pick(other?'choice':'arrival')
  pick('entrance')
 }
 return lines
}
function localArticle(f){
 if(!f.top)return {headline:'두 팀 모두 지갑 닫았다… 전원 무료 배정으로 경매 마감',analysis:'두 팀장 모두 초기 예산을 고스란히 남긴 채 최종 명단을 확정했다.'}
 const {player,gold,team}=f.top
 const share=gold/f.teams[team-1].budget
 return {headline:player+', '+gold+'골드로 최고가… '+(share>=.5?'팀장이 건 승부수':'경매장 시선 집중'),
  analysis:f.teams.map(t=>t.team+'팀 잔액 '+t.left+'골드').join(', ')+'로 경매가 마무리됐다.'}
}
function eventLines(event,generated){
 if(!generated)return event.lines||localLines(event)
 // The bid hasn't been deducted yet. Keep financial commentary tied to this snapshot.
 if(!event.bid)return generated.lines
 const {team,gold}=event.bid
 const left=event.teams[team-1].left-gold
 return generated.lines.map(line=>line.speaker===crowdNames[4]?
  {...line,text:team+'팀 '+gold+'골드 낙찰 시 잔액 '+left+'골드'}:line)
}
function paintBroadcast(){
 const {state:s,facts:f,feed}=broadcastView
 const article=$('#auctionNews')
 if(!article||f.key!=='news')return
 const news=feed.news||localArticle(f)
 const team=n=>(s.fixedLanes?current.blueTeam:0)===n-1?'블루팀':'레드팀'
 const nick=text=>text.replace(/P(\d+)/g,(_,id)=>s.names[id]??'선수')
 const format=text=>nick(text.replace(/([12])팀/g,(_,n)=>team(+n)))
 const top=f.top,t=top&&f.teams[top.team-1]
 const lead=top?team(top.team)+' 최고가 영입은 '+nick(top.player)+'. 계약금은 '+top.gold+'골드로, 초기 예산 '+t.budget+'골드의 '+Number((100*top.gold/t.budget).toFixed(1))+'%다.':
  '양 팀이 한 푼도 쓰지 않고 선수 구성을 마쳤다.'
 const add=(parent,tag,cls,text)=>{
  const node=document.createElement(tag)
  node.className=cls
  node.textContent=text
  parent.append(node)
  return node
 }
 article.replaceChildren()
 const mast=add(article,'div','newsMast','')
 add(mast,'strong','','내전일보')
 add(mast,'span','','e스포츠  /  경매 결산')
 add(article,'h3','',format(news.headline.replace(/^\s*\[속보\]\s*/,'')))
 const free=f.sales.filter(r=>!r.gold).length
 add(article,'div','newsDeck','유료 영입 '+(f.sales.length-free)+'명  ·  무료 배정 '+free+'명  ·  총지출 '+f.sales.reduce((n,r)=>n+r.gold,0)+'골드')
 add(article,'p','lead',lead)
 add(article,'p','',format(news.analysis))
 const chart=add(article,'figure','spending','')
 add(chart,'figcaption','','팀별 예산 집행률')
 for(const side of f.teams){
  const label=team(side.team),spent=side.budget-side.left
  const pct=side.budget?Math.round(1000*spent/side.budget)/10:0
  const row=add(chart,'div',label==='블루팀'?'blueSpend':'redSpend','')
  add(row,'b','',label)
  const track=add(row,'span','budgetTrack','')
  add(track,'i','','').style.width=pct+'%'
  add(row,'strong','',pct+'%')
  add(row,'span','leftGold','잔액 '+side.left+'골드')
 }
}
