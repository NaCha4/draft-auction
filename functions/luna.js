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
const packPrompt='친구 내전 경매 인터넷 방송용 한국어 채팅. 각 항목마다 독립된 짧은 대사 4개씩, 각 20자 안팎. entrance는 선수 등장 때 협곡의망령이 기대하는 말, thrifty는 입찰 때 탑은고독하다가 1팀에 절약 당부, hype는 입찰 때 정글차이가 2팀 응원, laugh는 입찰 중 협곡의망령의 장난, romance는 낭만파가 입찰을 부추기는 말. 팀 번호 외 숫자, 선수 이름, 자리표시자, 낙찰 확정, 욕설, 비하 금지. 매 대사의 비유와 말투를 다르게.'
const string={type:'string'}
const record=properties=>({type:'object',properties,required:Object.keys(properties),additionalProperties:false})
async function generate(facts,secret,request=fetch){
 const news=facts.key==='news'
 const pack=facts.key==='pack'
 const schema=pack?record(Object.fromEntries(packRoles.map(k=>[k,{type:'array',items:string}]))):
  news?record({headline:string,analysis:string,quote:string}):
  record({lines:{type:'array',items:record({speaker:{type:'string',enum:crowdNames},text:string})}})
 const instructions=pack?packPrompt:'한국어 친구 내전 경매 방송. P숫자는 선수 닉네임 자리표시자이므로 그대로 사용. 팀은 1팀, 2팀으로 표기. 금액은 골드. 비하, 욕설, 링크, 실제 경기 전적이나 사실 날조 금지. sales는 최신순, 0골드는 무료 배정, left는 현재 잔액. '+
 (news?'스포츠 신문 패러디. 최고가 영입(없으면 전원 무료)을 다룬 45자 이내 재치 있는 제목, 두 팀의 지출 전략을 비교한 두 문장, 가상 해설위원의 웃긴 한마디를 각각 작성. 속보 표시와 따옴표 생략.':
 '인터넷 방송 채팅 3줄, 각 25자 이내. target은 현재 후보, other는 동시 후보, bid는 아직 낙찰 전, deferred는 재경매, lastSale은 직전 배정. 지금 사건에 반응하며 서로 받아쳐라. 탑은고독하다는 1팀 짠돌이 팬, 협곡의망령은 ㅋㅋ와 최고가 선수 놀리기, 정글차이는 2팀 열혈 팬, 낭만파는 과소비 찬성, 분석데스크는 정확한 숫자 담당. 매번 다른 조합으로.')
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
    const key=line.replace(/[\s\p{P}ㅋㅎ]/gu,'')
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
 if(news&&valid(value.headline,90)&&valid(value.analysis,450)&&valid(value.quote,180))return value
 if(!news&&Array.isArray(value.lines)&&value.lines.length>0&&value.lines.length<=4&&
  value.lines.every(l=>crowdNames.includes(l.speaker)&&valid(l.text,70)))return value
 throw Error('Invalid broadcast')
}
module.exports={eventFor,generate}
