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
 entrance:[1,['오늘 주인공 입장하십니다','다들 마우스 잡았냐','여기서부터 녹화 켠다','채팅창 갑자기 조용해짐','이름 뜨자마자 웃음 나옴','자 이제 눈치게임 시작']],
 thrifty:[0,['1팀 지갑에 손 떼','우리 아직 뽑을 사람 있잖아','팀장님 계산기 켜셨어요?','1팀 숨 한번 고르고','클릭 한 번에 얼마라고?','우리 예산 다들 기억하지?']],
 hype:[2,['2팀 여기서 기세 보여줘','우리 팀장 손 풀렸다','2팀 팬들 일어나','난 우리 팀장 믿는다','2팀 응원봉 흔드는 중','이 맛에 2팀 응원한다']],
 laugh:[1,['둘 다 안 들리는 척하네 ㅋㅋ','채팅 치다 가격 놓침','여기서 더 간다고?','이거 경매 맞지? ㅋㅋ','호가 버튼에 꿀 발랐냐','손에 땀나서 마우스 닦음']],
 romance:[3,['사랑하면 그럴 수 있지','금고에 넣어두면 뭐해','이유는 나중에 만들자','지금 아니면 언제 질러','통장보다 마음이 먼저다','딱 한 번만 더 누르자']],
 hot:[1,['가격에 동그라미 몇 개야','와 이거 클립 땄다','이제 숨 쉬어도 됨?','숫자 보고 안경 다시 씀','이 정도면 유니폼도 주나요']],
 passed:[1,['한 바퀴 더 돕니다 ㅋㅋ','재등장할 때 브금 바꿔줘','다음엔 다들 손 들자','다시 올 때까지 숨 참음']],
 arrival:[3,['@ 등장! 일단 박수부터','@ 기다린 사람 손','드디어 @ 차례다','@ 오늘 얼마까지 갈까','@ 입장곡 틀어주세요']],
 choice:[2,['@ vs # 이건 못 고른다','@ 아니면 #… 2팀 누구 봐?','둘 다 고르면 안 됨?','@ 쪽인가 # 쪽인가']],
 bid:[3,['@한테 이 정도는 써야지','@ 데려가려면 더 불러야지','@ 오늘 인기 뭐야','@ 이름 뜨니까 다들 진심이네','@ 벌써 유니폼 어울린다']]
}
function crowdSession(seed){
 const used=new Set(),recent=[]
 let random=1
 for(const c of seed)random=(Math.imul(random,31)+c.charCodeAt(0))>>>0
 const choose=items=>{
  random=(Math.imul(random,1664525)+1013904223)>>>0
  return items[Math.floor(random/4294967296*items.length)]
 }
 return {used,recent,choose}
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
  pick(choose([team===1?'thrifty':'hype','romance','laugh']))
  if(high||t.left-gold<100||choose([true,false,false])){
   say(4,choose([team+'팀 '+gold+'골드 낙찰 시 잔액 '+(t.left-gold)+'골드',
    target+' 현재 '+gold+'골드',team+'팀 예산의 '+Math.round(100*gold/t.budget)+'% 입찰 중']))
  }else if(top&&gold>top.gold&&!used.has('record:'+top.player)){
   used.add('record:'+top.player)
   say(4,top.player+' 낙찰가 '+top.gold+'골드를 넘겼어요')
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
