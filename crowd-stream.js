// One independent clock for the entire room. Never use the bid form's render loop.
function createStream(seed,fixed){
 const {choose}=crowdSession(seed+'-chat')
 const letters='abcdefghijklmnopqrstuvwxyz'
 const prefixes='새벽 어제 오늘 그냥 혹시 진짜 혼자 몰래 항상 가끔 절대 일단 원래 아마 대충 일찍 아직 벌써 제발 다시'.split(' ')
 const endings='탑감 미드감 정글러 와드함 점멸씀 탈주각 딜량봄 한판만 밥먹음 퇴근함 구경중 대기중 롤켰다 서폿임 보러옴 자야됨 칼바람 원딜함 눈팅중 채팅침'.split(' ')
 const pool='방구석감독 노플노궁 딜넣는유미 지갑전사 핑찍지마 역배충 너만믿는다 선생님잠시만 물만두 우리집고양이 골드복사기 딸깍장인 바론먹자 숨참는중 재방봄 늦게온사람 라면사리 옆집팀장 낙찰요정 우주최강초보 지나가던행인 천원만'.split(' ')
 const digits='0123456789'
 const chars=(from,n)=>Array.from({length:n},()=>choose(from)).join('')
 const users=new Map()
 while(users.size<4096){
  const handle=choose([true,false])?chars(letters,choose([3,4,5,6,7]))+choose(['','_'])+chars(digits,choose([2,3,4])):
   choose(prefixes)+choose(endings)+choose(['','',chars(digits,2)])
  users.set(handle,users.size%10)
 }
 const ids=[...users.keys()]
 const recent=[],authors=[]
 const nextUser=()=>{
  let speaker
  do speaker=choose([0,1,2,3,4])?choose(ids):choose(pool)
  while(authors.includes(speaker))
  authors.push(speaker)
  if(authors.length>12)authors.shift()
  return {speaker,color:users.get(speaker)??pool.indexOf(speaker)%10}
 }
 // Extra rows between auction events, calibrated against both demo timelines.
 return {choose,nextUser,recent,interval:fixed?310:242,beat:0,wave:0,
  recallAt:0,replies:[],lastSale:null,lastExchange:null,fanAt:choose([18,25,32]),fanRecent:[]}
}
const chatter={
 waiting:'다들 숨참음?|님들 디코 들림?|누가 먼저 누르냐|손 올려놨다|서로 눈치보네|마우스 소리 들린다|왜케 조용함|정적 뭐냐ㅋㅋ|다들 계산기 켰냐|어디갔어 다들|채팅만 치지말고|여기서 멈춘다고?|슬슬 누를때 됐다|아 빨리 궁금해|기다리는 내가 더떨림|누가 기침했냐|와 이걸 참네|마지막에 누르려고?|나만 긴장함?|손에 땀난다 진짜|눈치겜 레전드|지금 머리굴리는중|제발 누가 좀|다들 모니터 뚫어지겠네',
 choice:'@ 한표|# 가자|난 @|무조건 # 아님?|@ vs # 황밸|몰래 # 찍어라|둘다 @ 누르면 개웃기겠다|이번엔 갈릴듯|둘이 또 겹치냐|@ 고른사람 손|이건 진짜 모르겠네|나만 # 보냐|제발 겹쳐라|# 골라줘잉|팀장 표정 봐라ㅋㅋ|누가봐도 @ 각|둘이 바꿔누르면 어케됨|@파 어디감|#단 출석|이거 고르기 개어렵네',
 open:'@ 얼마 봄|첫수 누구냐|@ 본인 있냐|@ 데려가줘|노리는사람 손|나였으면 바로삼|@ 한 번 가자|지금이 제일 싸다|제발 유찰만 아니면|유찰은 안돼|다들 돈 아끼네|아 첫입찰 좀|@ 존버 성공|너네 @ 안사냐|싼맛에 일단 ㄱ|지금 들어와도 됨?|@ 여기봐|형들 가격 좀 불러봐',
 bid:'$????|$ 보고 들어왔다|@ 이거 맞음?|$에서 멈춰|$도 싼데|더 불러봐|이대로 끝?|가격 실환가|@ 몸값 보소|$ ㄷㄷ|상대팀 뭐해|눈 딱감고 더 가|+10만 해봐|아니 이걸 넘겨?|여기서 한 번 더|$에 @ 못참지|@ 지금 웃고있다|왜 내가 아깝냐|$ 메모|저 돈이면 흠|아직 한발 남았다|이러다 다 털린다|진짜 살거야?|님아 돌아와|들어가 들어가|입찰창 닫아라|@ 이정도였음?|돈 살살 녹네|와 가격봐|나였음 더감',
 hot:'$ ㅁㅊ|지금 들어왔는데 $ 뭐냐|누가 0 하나 붙임?|나머지 어쩔건데|아니 반이 넘잖아|@ 부담 오지겠다|첫데스하면 채팅창 터질듯|영수증 저장완료|돈복사 버그임?|예산 삭제쇼|아니 이게 맞냐고ㅋㅋ|지금이라도 말려|이거 환불되나요|오늘 디코 못나가겠네|와 이거 박제각|경매 여기서 끝임?',
 small:'나만 버퍼링인줄|ㅇㅈ|ㄹㅇㅋㅋ|아 ㅋㅋ|ㄱㄱㄱ|ㄴㄴㄴ|어어|드가자|오잉|흠|개웃기네|뭐임|팝콘가져옴|아 잠깐만|나 방금옴|지금 몇번째임|채팅 왜케빠름|방금 누구 목소리임|개꿀잼|여기가 맛집이네|이게 내전이지|저녁먹고 왔는데|물 뜨러 못가겠네|친구야 보고있냐|형들 나 늦음?|그래서 누가 이김|훈수 개많네ㅋㅋ|디코 들어가고싶다|아 이걸 직관하네|나만 소리키움?|다들 과몰입했네|일단 캡쳐함|형들 진정해|오늘 잠 다잤네|저기요|잘못 들어온줄|와 진짜|ㅇㅎ|ㄷㄷ|점심 나가서 먹을거같애'
}
for(const k in chatter)chatter[k]=chatter[k].split('|')
function recallSale(stream,f){
 const {choose}=stream
 const paid=f.sales.filter(r=>r.gold>0)
 if(!paid.length)return
 const expensive=r=>r.gold>=f.teams[r.team-1].budget/2
 const others=paid.filter(r=>r.player!==stream.lastSale)
 const pool=others.length?others:paid
 const high=pool.filter(expensive)
 const sale=stream.prioritySale||choose(high.length&&choose([true,true,false])?high:pool)
 stream.prioritySale=null
 const {player:p,gold:g,team:t}=sale
 stream.lastSale=p
 // Spend existing chat slots on replies, without speeding up the feed.
 stream.recallAt=stream.beat+Math.round(choose(paid.length===1?[17000,21000,25000]:[10000,13000,16000])/stream.interval)
 if(!expensive(sale))return choose([
  '아까 '+p+' '+g+'골드에 간 거 기억남?',t+'팀 '+p+' 데려간 거 은근 좋지 않냐',
  p+' '+g+'에 산 거 지금 보니 괜찮은데',p+' 얼마였나 했더니 '+g+'였네ㅋㅋ'
 ])
 const exchanges=[
  ['근데 '+p+'한테 '+g+'골드는 좀 셌다','ㄹㅇ 나만 비싸다 생각한 줄','ㅇㅈ '+g+' 뜰 때 눈 비빔ㅋㅋ'],
  ['아까 '+t+'팀 '+p+' 살 때 손 떨린 사람','나도ㅋㅋ '+g+' 보고 멈칫함','ㄹㅇ 한 명에 반 이상 쓴 거잖아'],
  [p+' '+g+'에 산 거 아직도 생각남','ㄹㅇ 그게 오늘 하이라이트임','ㅇㅈ 나 그때 캡처함ㅋㅋ'],
  ['솔직히 '+p+'면 '+g+' 써볼 만했음','ㅇㅈ 나였어도 질렀다','ㄹㅇ 상대 주는 게 더 무서움'],
  [p+' 몸값 '+g+'면 첫 데스 부담되겠다','ㄹㅇ 한번 죽으면 영수증 올라옴','맞아ㅋㅋ 벌써 디코 들린다']
 ]
 const index=choose(exchanges.map((_,i)=>i).filter(i=>i!==stream.lastExchange))
 stream.lastExchange=index
 const [first,...replies]=exchanges[index]
 stream.replies=replies
 if(stream.beat>=stream.fanAt-12&&choose([true,true,false]))stream.defend=p
 return first
}
function fanLine(stream,f){
 const {choose,fanRecent}=stream
 const player=stream.defend||(f.other?choose([f.target,f.other]):f.target)
 const id=Number(player.slice(1))
 const pool=stream.defend?
  ['우리 애 그 값 하고도 남아요','다들 경기 끝나고 보자','내가 보기엔 싸게 샀는데?','우리 애 영수증은 제가 보관할게요','우리 애한테 부담 주지 마세요ㅠ']:
  f.bid?['우리 애가 이 가격에 끝난다고?','더 불러 우리 애 기죽어','아직 싸다 한 번 더 ㄱ','팀장님 우리 애 믿으시죠?','지금 사면 이득임 진짜로']:
  ['@ 뽑아주세요 제발','우리 애 오늘 폼 좋아요','@ 안 뽑으면 후회함','@ 데려가는 팀 응원합니다','우리 애 보러 왔어요','@ 오늘 밥도 잘 먹고 옴']
 const line=choose(pool.filter(t=>!fanRecent.includes(t)))
 fanRecent.push(line)
 if(fanRecent.length>3)fanRecent.shift()
 stream.defend=null
 stream.fanAt=stream.beat+Math.round(choose([11,15,19])/stream.interval*1000)
 return {speaker:player+'맘',fanId:id,color:(id+4)%10,text:line.replaceAll('@',player)}
}
function passingLine(stream,f,revealed){
 const {choose,recent}=stream
 const {bid,target,other}=f
 const hot=bid&&bid.gold>=f.teams[bid.team-1].budget/2
 const kind=bid?'bid':other?'choice':'open'
 if(revealed){
  stream.replies.length=0
  stream.defend=null
 }
 let text=stream.replies.shift()
 if(!text&&stream.wave>0&&!revealed){
  stream.wave--
  text=choose(stream.echo)+choose(['','ㅋ','ㅋㅋ','ㅋㅋㅋ','??',' ㄷㄷ'])
 }
 if(!text&&!revealed&&stream.beat>=stream.recallAt&&!stream.defend)text=recallSale(stream,f)
 if(!text&&!revealed&&(stream.defend||stream.beat>=stream.fanAt)){
  stream.beat++
  return fanLine(stream,f)
 }
 if(!text){
  const bank=choose(['small','waiting',kind,kind,hot?'hot':'small'])
  const options=revealed?['갈렸다','오 안겹침','각자 잘골랐네','무료 ㄷㄷ','둘이 짰냐ㅋㅋ','평화롭네','이걸 나눠먹네','아 겹치지','일단 돈 굳었다','둘다 이득','오히려 좋아','이게 되네']:chatter[bank]
  const available=options.filter(t=>!recent.includes(t))
  const template=choose(available.length?available:chatter.small)
  text=template.replaceAll('@',target).replaceAll('#',other||target).replaceAll('$',String(bid?.gold||0))
  if(stream.beat%7===3)text=choose(['ㅋ','?','ㄷ','ㅠ','ㅓ']).repeat(choose([3,4,5,7,9,12]))
  recent.push(template)
  if(recent.length>45)recent.shift()
 }
 stream.beat++
 return {...stream.nextUser(),text}
}
function streamEvent(stream,f){
 if(f.sales.length!==stream.saleCount){
  const added=f.sales.slice(0,f.sales.length-(stream.saleCount||0))
  stream.saleCount=f.sales.length
  stream.replies.length=0
  stream.defend=null
  const high=added.find(r=>r.gold>0&&r.gold>=f.teams[r.team-1].budget/2)
  if(high)stream.prioritySale=high
  if(high||(!stream.recallAt&&added.some(r=>r.gold>0)))stream.recallAt=stream.beat+stream.choose([10,14,18])
 }
 stream.wave=f.bid?3:2
 stream.echo=f.bid?[String(f.bid.gold),'어어','ㅁㅊ','ㅋㅋㅋㅋ','????']:['오','ㄷㄷ',f.target,'왔다']
}
function advanceStream(stream,now,f,revealed,emit){
 if(stream.next==null||now-stream.next>1000)stream.next=now
 while(now>=stream.next){
  emit(passingLine(stream,f,revealed))
  const pace=stream.wave?0.5:stream.choose([0.65,0.85,1,1.1,1.35])
  stream.next+=stream.interval*pace
 }
}
