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
  news?record({headline:string,analysis:string,quote:string}):
  record({lines:{type:'array',items:record({speaker:{type:'string',enum:crowdNames},text:string})}})
 schema.properties.commentary=string
 schema.required.push('commentary')
 const instructions=(pack?packPrompt:'한국어 친구 내전 경매 방송. P숫자는 선수 닉네임 자리표시자이므로 그대로 사용. 팀은 1팀, 2팀으로 표기. 금액은 골드. 비하, 욕설, 링크, 실제 경기 전적이나 사실 날조 금지. sales는 최신순, 0골드는 무료 배정, left는 현재 잔액. '+
 (news?'스포츠 신문 패러디. 최고가 영입(없으면 전원 무료)을 다룬 45자 이내 재치 있는 제목, 두 팀의 지출 전략을 비교한 두 문장, 가상 해설위원의 웃긴 한마디를 각각 작성. 속보 표시와 따옴표 생략.':
 highlightPrompt)
 )+' commentary는 별도 음성용 한국어 해설 한 문장. 22자 이내, 자연스러운 존댓말로 선수명, 팀명, 기호, 숫자, 영문 없이. '+
 (pack?'초반 입찰에서 예산 관리에 관한 재치 있는 조언.':news?'경매 결과와 지출을 반영한 짧은 마무리 총평.':'예산 절반 이상을 건 입찰에 대한 재치 있는 반응. 낙찰 여부나 현재 가격은 단정하지 마라.')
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
 if(typeof value.commentary!=='string'||!/^([가-힣 .,!?…]{3,32})$/.test(value.commentary)||!/[가-힣]/.test(value.commentary))delete value.commentary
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
  if(value.commentary)result.commentary=value.commentary
  return result
 }
 const valid=(v,n)=>typeof v==='string'&&v.trim()&&v.length<=n&&!/P\d+/.test(v.replace(/P\d+/g,p=>{
  const ids=[...facts.sales.map(r=>r.player),...facts.teams.map(t=>t.captain),facts.target,facts.other,facts.deferred]
  return ids.includes(p)?'':p
 }))
 if(news&&valid(value.headline,90)&&valid(value.analysis,450)&&valid(value.quote,180))return value
 if(!news&&Array.isArray(value.lines)&&value.lines.length>0&&value.lines.length<=4&&
  value.lines.every(l=>crowdNames.includes(l.speaker)&&valid(l.text,70)))return value
 throw Error('Invalid broadcast')
}
module.exports={eventFor,generate}
