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
 const facts=broadcastFacts(after)
 if(before.phase==='live'&&broadcastFacts(before).key===facts.key)return
 // Cover the opening and the first expensive bid of each turn.
 if(facts.bid&&before.offer.price>0){
  const half=facts.teams[0].budget/2
  if(before.offer.price>=half||facts.bid.gold<half)return
 }
 return facts
}
const string={type:'string'}
const record=properties=>({type:'object',properties,required:Object.keys(properties),additionalProperties:false})
async function generate(facts,secret,request=fetch){
 const news=facts.key==='news'
 const schema=news?record({headline:string,analysis:string,quote:string}):
  record({lines:{type:'array',items:record({speaker:{type:'string',enum:crowdNames},text:string})}})
 const instructions='한국어 친구 내전 경매 방송. P숫자는 선수 닉네임 자리표시자이므로 그대로 사용. 팀은 1팀, 2팀으로 표기. 금액은 골드. 비하, 욕설, 링크, 실제 경기 전적이나 사실 날조 금지. sales는 최신순, 0골드는 무료 배정, left는 현재 잔액. '+
 (news?'스포츠 신문 패러디. 최고가 영입(없으면 전원 무료)을 다룬 45자 이내 재치 있는 제목, 두 팀의 지출 전략을 비교한 두 문장, 가상 해설위원의 웃긴 한마디를 각각 작성. 속보 표시와 따옴표 생략.':
 '인터넷 방송 채팅 3줄, 각 25자 이내. target은 현재 후보, other는 동시 후보, bid는 아직 낙찰 전, deferred는 재경매, lastSale은 직전 배정. 지금 사건에 반응하며 서로 받아쳐라. 탑은고독하다는 1팀 짠돌이 팬, 협곡의망령은 ㅋㅋ와 최고가 선수 놀리기, 정글차이는 2팀 열혈 팬, 낭만파는 과소비 찬성, 분석데스크는 정확한 숫자 담당. 매번 다른 조합으로.')
 const response=await request('https://api.openai.com/v1/responses',{
  method:'POST',headers:{Authorization:'Bearer '+secret,'Content-Type':'application/json'},
  body:JSON.stringify({model:'gpt-6-luna',store:false,instructions,input:JSON.stringify(facts),
   reasoning:{effort:'low'},max_output_tokens:news?1100:650,
   text:{format:{type:'json_schema',name:news?'article':'crowd',strict:true,schema}}}),
  signal:AbortSignal.timeout(news?25000:8500)
 })
 if(!response.ok)throw Error('OpenAI HTTP '+response.status)
 const data=await response.json()
 if(data.status!=='completed')throw Error('Incomplete response')
 const output=data.output.flatMap(o=>o.content||[]).find(c=>c.type==='output_text')
 const value=JSON.parse(output.text)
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
