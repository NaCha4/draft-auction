const broadcastView={feed:{},history:[],key:null,watching:false,closed:false}
function showBroadcast(s){
 const view=broadcastView
 view.state=s
 if(!demo&&!view.watching&&current.lease){
  view.watching=true
  room.root.child('broadcasts/'+code+'/'+current.lease+'/feed').on('child_added',snap=>{
   if(snap.key.startsWith('voice_')){
    const clip=snap.val()
    if(snap.key==='voice_pack')view.feed.voice_pack=clip
    radio.dynamic(snap.key,clip)
    return
   }
   view.feed[snap.key]=snap.val()
   if(view.key===snap.key||view.history.some(e=>e.key===snap.key))paintBroadcast()
  },()=>{view.watching=false})
 }
 const facts=broadcastFacts(s)
 if(s.phase==='live'){
  const aside=document.createElement('aside')
  aside.id='crowd'
  aside.innerHTML='<div id="commentary" hidden></div><button type="button" aria-controls="crowdLines"></button><div id="crowdLines" role="log" aria-label="가상 관중 채팅"></div>'
  main.append(aside)
  radio.caption()
  aside.querySelector('button').onclick=()=>{
   view.closed=!view.closed
   paintBroadcast()
  }
  if(view.key!==facts.key){
   view.session??=crowdSession(current.lease||code)
   facts.lines=localLines(facts,view.session,view.feed.pack)
   view.history.push(facts)
   if(view.history.length>8)view.history.shift()
  }
 }
 view.key=facts.key
 view.facts=facts
 paintBroadcast()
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
 if(!f.top)return {headline:'지갑을 열지 않고 완성한 두 팀',analysis:'모든 선수가 무료로 배정됐다. 두 팀장 모두 예산을 고스란히 지켰다.',quote:'오늘의 승자는 양 팀의 통장입니다.'}
 const {player,gold,team}=f.top
 const share=gold/f.teams[team-1].budget
 return {headline:player+', '+gold+'골드로 최고가… '+(share>=.5?'팀장이 건 승부수':'경매장 시선 집중'),
  analysis:f.teams.map(t=>t.team+'팀 잔액 '+t.left+'골드').join(', ')+'로 경매가 마무리됐다.',
  quote:share>=.5?'이 가격이면 첫 킬보다 첫 영수증이 더 무섭겠는데요.':'이제 하이라이트 영상에 몸값 자막이 따라다니겠네요.'}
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
 const mixed=history.some(e=>feed[e.key]||e.lines.some(l=>l.ai))
 toggle.textContent='● 가상 관중  ·  '+(mixed?'GPT Luna':'자동 중계')+(closed?'  ＋':'  −')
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
