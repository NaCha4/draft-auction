const {broadcastFacts,crowdNames}=require('./broadcast')
function eventFor(before,after){
 if(!before||!after||!['live','done'].includes(after.phase))return
 // Room data is client-authored. Reject anything outside the small numeric payload.
 const safe=g=>Array.isArray(g.teams)&&g.teams.length===2&&g.teams.every(t=>
  Number.isSafeInteger(t?.id)&&Number.isSafeInteger(t.money))&&
  Number.isSafeInteger(g.offer?.price)&&Number.isSafeInteger(g.offer.winner)&&
  (g.phase!=='live'||Number.isSafeInteger(g.queue?.[0]))&&
  (g.choice==null||Number.isSafeInteger(g.choice))&&
  (!g.log||Array.isArray(g.log)&&g.log.length<=24&&g.log.every(r=>
   Number.isSafeInteger(r?.player)&&Number.isSafeInteger(r.price)&&(r.deferred||Number.isSafeInteger(r.id))))
 if(!safe(before)||!safe(after))return
 if(after.phase==='done')return before.phase==='live'?broadcastFacts(after):undefined
 if(before.phase==='ready')return {key:'pack',mode:after.fixedLanes?'롤':'랜덤'}
 if(before.phase!=='live'||!after.offer.price)return
 const facts=broadcastFacts(after)
 const budget=facts.teams[facts.bid.team-1]?.budget
 if(budget>0&&facts.bid.gold>=budget/2&&before.offer.price<budget/2)return facts
}
const packRoles=['entrance','thrifty','hype','laugh','romance']
const chatStyle=`트위치·치지직·아프리카TV 한국 게임방송 친구 내전 채팅. 시청자가 급히 치는 반말. 짧은 초성, 띄어쓰기 생략, 말 끊김, 물음표 연타, 길이가 다른 ㅋㅋ를 가끔 섞어. ㅁㅊ, 개비싸네 정도 OK. 선수 대신 가격과 팀장의 클릭을 놀려. 인신공격·혐오·성적 농담·심한 욕설 금지. 중계체, 응원 구호, 온점, 이모지 금지. 예문은 그대로 복사하지 마.`
const packPrompt=chatStyle+`
항목마다 서로 다른 독립 채팅 4개. 두세 글자짜리 반응도 섞고 최대 18자. 각자 말버릇이 다르게.
entrance 협곡의망령: 어 얘다 / 본인 채팅창에 있냐 / 방금 입장한척 ㄴㄴ
thrifty 탑은고독하다(1팀): 아 손떼 / 우리팀 돈 무한임? / 그만사라고오
hype 정글차이(2팀): 우리거 찜 / 상대 마우스 뽑아놔 / ㄱㄱㄱ
laugh 협곡의망령: 아 물먹다가 / 이왜진ㅋㅋㅋㅋ / ㅔ?
romance 낭만파: 어차피 겜돈임 / 비싸면 더 맛있음 / 사줘잉
팀 번호 외 숫자, 선수명, 낙찰 단정, 자리표시자 금지.`
const highlightPrompt=chatStyle+`
고액 입찰 직후 서로 다른 관중이 앞사람의 단어를 물고 늘어지는 3줄. 각 20자 이내. 첫 줄은 실제 bid.gold 또는 target에 반응. 아직 낙찰 전이니 잔액이나 결과는 말하지 마. 탑은고독하다는 1팀 절약파, 정글차이는 2팀 팬, 낭만파는 지름신, 협곡의망령은 구경꾼. 예시 흐름:
탑은고독하다: 이 가격 뭐임 0 잘못 누름?
낭만파: 0 하나 더 ㄱ
협곡의망령: 더는 뭐냐고ㅋㅋㅋㅋㅋ`
const string={type:'string'}
const record=properties=>({type:'object',properties,required:Object.keys(properties),additionalProperties:false})
async function generate(facts,secret,request=fetch){
 const news=facts.key==='news'
 const pack=facts.key==='pack'
 const schema=pack?record(Object.fromEntries(packRoles.map(k=>[k,{type:'array',items:string}]))):
  news?record({headline:string,analysis:string}):
  record({lines:{type:'array',items:record({speaker:{type:'string',enum:crowdNames},text:string})}})
 const instructions=pack?packPrompt:'한국어 친구 내전 경매 방송. P숫자는 선수 닉네임 자리표시자이므로 그대로 사용. 팀은 1팀, 2팀으로 표기. 금액은 골드. 비하, 욕설, 링크, 실제 경기 전적이나 사실 날조 금지. sales는 최신순, 0골드는 무료 배정, left는 현재 잔액. '+
 (news?'한국 e스포츠 신문 경매 결산. 최고가 영입(없으면 전원 무료)을 다룬 45자 이내의 구체적인 헤드라인과, 두 팀의 지출 전략을 실제 낙찰 내역으로 비교하는 기사 본문 3문장. 본문은 두 번째 영입이나 무료 배정 등 추가 사실을 짚어라. 최고가와 초기 예산 대비 비율은 화면에 이미 표시된다. 인터뷰, 인용, 속보 표시, 제목 접두어 금지.':
 highlightPrompt)
 const response=await request('https://api.openai.com/v1/responses',{
  method:'POST',headers:{Authorization:'Bearer '+secret,'Content-Type':'application/json'},
  body:JSON.stringify({model:'gpt-6-luna',store:false,instructions,input:JSON.stringify(facts),
   reasoning:{effort:'low'},max_output_tokens:pack?1250:news?1100:650,
   text:{format:{type:'json_schema',name:news?'article':'crowd',strict:true,schema}}}),
  signal:AbortSignal.timeout(news||pack?25000:8500)
 })
 if(!response.ok)throw Error('OpenAI HTTP '+response.status)
 const data=await response.json()
 if(data.status!=='completed')throw Error('Incomplete response')
 const output=data.output.flatMap(o=>o.content||[]).find(c=>c.type==='output_text')
 const value=JSON.parse(output.text)
 if(pack){
  const seen=new Set(),result={}
  for(const role of packRoles){
   if(!Array.isArray(value[role]))throw Error('Invalid pack')
   result[role]=[]
   for(const line of value[role]){
    if(typeof line!=='string'||line.length>50||/\d/.test(line.replace(/[12]팀/g,'')))continue
    const key=line.replace(/[\s\p{P}ㅋㅎ]/gu,'')||(/^[ㅋㅎ]{2,}$/.test(line.trim())?'웃음만':'')
    if(!key||seen.has(key))continue
    seen.add(key)
    result[role].push(line.trim())
    if(result[role].length===4)break
   }
  }
  if(!seen.size)throw Error('Empty pack')
  return result
 }
 const valid=(v,n)=>typeof v==='string'&&v.trim()&&v.length<=n&&!/P\d+/.test(v.replace(/P\d+/g,p=>{
  const ids=[...facts.sales.map(r=>r.player),...facts.teams.map(t=>t.captain),facts.target,facts.other,facts.deferred]
  return ids.includes(p)?'':p
 }))
 if(news&&valid(value.headline,90)&&valid(value.analysis,450))return value
 if(!news&&Array.isArray(value.lines)&&value.lines.length>0&&value.lines.length<=4&&
  value.lines.every(l=>crowdNames.includes(l.speaker)&&valid(l.text,70)))return value
 throw Error('Invalid broadcast')
}
module.exports={eventFor,generate}
