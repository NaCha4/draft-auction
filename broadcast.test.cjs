const assert=require('node:assert/strict')
const test=require('node:test')
const vm=require('node:vm')
const fs=require('node:fs')
const {generate,eventFor}=require('./functions/luna')
const {broadcastFacts}=require('./functions/broadcast')
const ctx=vm.createContext({structuredClone,window:{},location:{hash:'#demo'}})
for(const file of ['auction','firebase-room','duel','demo','functions/broadcast','crowd-stream','broadcast-ui']){
 vm.runInContext(fs.readFileSync(__dirname+'/'+file+'.js','utf8'),ctx,{filename:file})
}
const encode=s=>({...s,offer:{price:s.price,winner:s.winner??-1}})
for(const fixed of [true,false])test('Replay '+(fixed?'lanes':'random'),()=>{
 const frames=ctx.demoFrames(fixed)
 if(frames[0].state.phase==='live')frames.unshift({state:{...frames[0].state,phase:'ready'}})
 const events=[]
 for(const [i,{state}] of frames.entries()){
  if(!i)continue
  const game=encode(state)
  const facts=eventFor(encode(frames[i-1].state),game)
  assert.equal(eventFor(game,{...game,speech:'ignore'}),undefined)
  if(!facts)continue
  events.push(facts.key)
  if(facts.key==='pack')continue
  assert.equal(facts.key,broadcastFacts(state).key)
  assert.ok(facts.teams.every(t=>t.budget===1000))
  assert.ok(!state.names.some(n=>JSON.stringify(facts).includes(n)))
  if(facts.key!=='news')assert.ok(ctx.localLines(facts).length>=2)
 }
 assert.equal(events.at(-1),'news')
 assert.equal(new Set(events).size,events.length)
 assert.equal(events[0],'pack')
 assert.equal(events.length,fixed?3:2)
})
const game={phase:'live',queue:[2],offer:{price:10,winner:0},teams:[{id:0,money:1000},{id:1,money:1000}]}
const done={...game,phase:'done',queue:[],teams:[{id:0,money:150},game.teams[1]],log:[{player:2,id:0,price:850}]}
const facts=eventFor(game,done)
test('High bids rotate distinct exchanges and show the projected balance',()=>{
 const session=ctx.crowdSession('banter')
 const exchanges=new Set()
 for(let id=2;id<10;id++){
  const f=broadcastFacts({...game,queue:[id],offer:{price:850,winner:0}})
  const lines=ctx.localLines(f,session)
  assert.equal(lines.length,4)
  assert.notEqual(lines[0].speaker,lines[1].speaker)
  assert.match(lines[3].text,/낙찰 시 150골드/)
  assert.ok(lines.every(line=>!/@|\$/.test(line.text)))
  exchanges.add(lines.slice(0,3).map(l=>l.text.replace(/P\d+/g,'P')).join('|'))
 }
 assert.equal(exchanges.size,8)
})
test('Batch lines are used once and a repaint preserves the selection',()=>{
 const pack=Object.fromEntries(['entrance','thrifty','hype','laugh','romance'].map(k=>
  [k,[1,2,3,4].map(i=>k+i)]))
 const session=ctx.crowdSession('room'),used=[]
 for(let i=0;i<60;i++){
  const f=broadcastFacts({...game,offer:{price:i%5?10*i:0,winner:0}})
  f.lines=ctx.localLines(f,session,pack)
  assert.equal(ctx.eventLines(f),f.lines)
  used.push(...f.lines.filter(l=>l.ai).map(l=>l.text))
 }
 assert.ok(used.length>=12)
 assert.equal(new Set(used).size,used.length)
})
test('Analyst reports a projection until the winning bid settles',()=>{
 const bid=broadcastFacts({...game,offer:{price:850,winner:0}})
 const ai={lines:[{speaker:'분석데스크',text:'1팀 잔액 150골드'}]}
 assert.equal(ctx.eventLines(bid,ai)[0].text,'1팀 850골드 낙찰 시 잔액 150골드')
})
test('High bid and non-game updates',()=>{
 const bid=price=>({...game,offer:{price,winner:0}})
 assert.equal(eventFor(game,bid(20)),undefined)
 assert.equal(eventFor(game,bid(850)).bid.gold,850)
 assert.equal(eventFor(bid(850),bid(900)),undefined)
 assert.equal(eventFor(game,{...done,log:[{player:'private',price:1,id:0}]}),undefined)
 assert.equal(broadcastFacts({...done,log:[]}).top,null)
})
test('Responses API contract, errors and unknown ids',async()=>{
 const mock=value=>async(url,opts)=>{
  assert.equal(url,'https://api.openai.com/v1/responses')
  const body=JSON.parse(opts.body)
  assert.equal(body.model,'gpt-6-luna')
  assert.equal(body.store,false)
  assert.equal(body.text.format.strict,true)
  return {ok:true,json:async()=>({status:'completed',output:[{content:[{type:'output_text',text:JSON.stringify(value)}]}]})}
 }
 const article={headline:'P2 영입',analysis:'1팀 승부수'}
 assert.deepEqual(await generate(facts,'test',mock(article)),article)
 const lines=[{speaker:'낭만파',text:'P2 최고'}]
 const pack={entrance:['등장','등장ㅋㅋ','P4','300골드'],thrifty:[],hype:[],laugh:['ㅋㅋㅋ','ㅋㅋㅋㅋㅋㅋ'],romance:[]}
 const clean=await generate({key:'pack'},'test',mock(pack))
 assert.deepEqual(clean.entrance,['등장'])
 assert.deepEqual(clean.laugh,['ㅋㅋㅋ'])
 assert.deepEqual(await generate(broadcastFacts(game),'test',mock({lines})),{lines})
 await assert.rejects(generate(facts,'test',mock({...article,headline:'P99'})))
 await assert.rejects(generate(facts,'test',async()=>({ok:false,status:429})))
})
test('Final side swap, nickname as text, exact share and remaining balance',()=>{
 const element=()=>({style:{},children:[],replaceChildren(){this.children=[]},append(el){this.children.push(el)}})
 const article=element()
 ctx.document={createElement:element}
 ctx.$=()=>article
 ctx.facts=facts
 vm.runInContext("current={blueTeam:1};broadcastView.state={fixedLanes:true,names:['A','B','<나차>']};broadcastView.facts=facts;paintBroadcast()",ctx)
 const all=node=>[node.textContent,...node.children.map(all)].join(' ')
 const text=all(article)
 assert.match(text,/내전일보/)
 assert.doesNotMatch(text,/자동 요약|가상 기사|해설위원|영수증/)
 assert.match(text,/레드팀 최고가 영입은 <나차>/)
 assert.match(text,/85%/)
 assert.match(text,/레드팀 잔액 150골드/)
})

test('Duplicate database delivery, room cleanup and daily cap',async()=>{
 const data=new Map(),handlers={}
 let calls=0
 const ref=path=>({
  child:key=>ref(path+'/'+key),
  async set(value){data.set(path,value)},
  async remove(){for(const key of data.keys())if(key.startsWith(path+'/'))data.delete(key)},
  async transaction(fn){
   const value=fn(data.get(path))
   if(value===undefined)return {committed:false}
   data.set(path,value)
   return {committed:true}
  }
 })
 const modules={
  'firebase-functions/v2/database':{onValueUpdated:(_,fn)=>fn,onValueDeleted:(_,fn)=>fn},
  'firebase-functions/params':{defineSecret:()=>({value:()=>''})},
  'firebase-admin/app':{initializeApp(){}},
  'firebase-admin/database':{getDatabase:()=>({ref})},
  './luna':{eventFor,generate:async()=>{calls++;return {headline:'test'}}}
 }
 vm.runInNewContext(fs.readFileSync(__dirname+'/functions/index.js','utf8'),{exports:handlers,require:id=>modules[id],console})
 const snapshot=(game,lease)=>({
  child:key=>({val:()=>key==='lease'?lease:game}),hasChild:()=>true,
  ref:{child:()=>({get:async()=>({val:()=>lease})})}
 })
 const event=lease=>({params:{code:'ABCDEFGH'},data:{before:snapshot(game,lease),after:snapshot(done,lease)}})
 await Promise.all([handlers.auctionBroadcast(event('a')),handlers.auctionBroadcast(event('a'))])
 assert.equal(calls,1)
 const path='broadcasts/ABCDEFGH/a/feed/news'
 assert.equal(data.get(path).headline,'test')
 await handlers.clearAuctionBroadcast({params:event('a').params,data:snapshot(done,'a')})
 assert.ok(!data.has(path))
 const live=(old,price)=>({params:event('c').params,time:new Date().toISOString(),
  data:{before:snapshot(old,'c'),after:snapshot({...game,offer:{price,winner:0}},'c')}})
 await handlers.auctionBroadcast(live({...game,phase:'ready'},0))
 await Promise.all([500,600,850].map(price=>handlers.auctionBroadcast(live(game,price))))
 await handlers.auctionBroadcast(event('c'))
 assert.equal(calls,4)
 data.set('broadcastUsage/'+new Date().toISOString().slice(0,10),300)
 await handlers.auctionBroadcast(event('b'))
 assert.equal(calls,4)
})
for(const fixed of [true,false])test('Continuous crowd rate and identities '+(fixed?'lanes':'random'),()=>{
 const frames=ctx.demoFrames(fixed),seed=fixed?'DEMO':'DEMO-RANDOM'
 const stream=ctx.createStream(seed,fixed),session=ctx.crowdSession(seed)
 const opens=vm.runInContext('choiceOpensAt',ctx),users=new Set()
 let previous,base=0,total=0,active=0
 for(let i=0;i<frames.length-1;i++){
  const {state:s,time}=frames[i]
  if(s.phase!=='live')continue
  const start=s.choice==null?time:Math.max(time,opens(s))
  if(start>time)stream.next=null
  const f=broadcastFacts(s)
  if(f.key!==previous){
   base+=ctx.localLines(f,session).length
   ctx.streamEvent(stream,f)
  }
  previous=f.key
  for(let ms=start;ms<frames[i+1].time;ms+=50){
   active+=50
   ctx.advanceStream(stream,ms,f,s.reveal,line=>{
    total++
    users.add(line.speaker)
    assert.ok(line.text&&!/[@#$]|undefined/.test(line.text))
   })
  }
 }
 const ratio=(total+base)/base
 console.log({fixed,active,base,lines:total+base,users:users.size,ratio})
 assert.ok(users.size>150)
 assert.ok(ratio>=9.5&&ratio<=11)
})
test('Idle chat pauses with demo, trims old rows and stops on exit',()=>{
 const rows=[],list={clientHeight:4,isConnected:true,get scrollHeight(){return rows.length},
  get childElementCount(){return rows.length},get firstElementChild(){return {remove:()=>rows.shift()}},
  append(row){rows.push(row)}}
 const dom={createElement:()=>({append(){}}),createTextNode:s=>s,hidden:false}
 const clock={time:0,paused:false}
 const v=vm.runInContext('broadcastView',ctx)
 ctx.document=dom
 ctx.clock=clock
 ctx.clearInterval=()=>{}
 vm.runInContext('demo=clock',ctx)
 Object.assign(v,{stream:ctx.createStream('idle',false),facts:broadcastFacts(game),state:{...game,names:['A','B','C']},list,timer:123})
 for(;clock.time<10000;clock.time+=50)ctx.tickCrowd()
 assert.ok(v.stream.beat>35)
 assert.equal(rows.length,4)
 const count=v.stream.beat
 clock.paused=true
 ctx.tickCrowd()
 assert.equal(v.stream.beat,count)
 list.isConnected=false
 ctx.tickCrowd()
 assert.equal(v.timer,null)
 vm.runInContext('demo=null',ctx)
})
