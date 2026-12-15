const assert=require('node:assert/strict')
const test=require('node:test')
const vm=require('node:vm')
const fs=require('node:fs')
const {generate,eventFor}=require('./functions/luna')
const {broadcastFacts}=require('./functions/broadcast')
const ctx=vm.createContext({structuredClone,window:{},location:{hash:'#demo'}})
for(const file of ['auction','firebase-room','duel','demo','functions/broadcast','broadcast-ui']){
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
 const article={headline:'P2 영입',analysis:'1팀 승부수',quote:'와'}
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
 const article={children:[],replaceChildren(){this.children=[]},append(el){this.children.push(el.textContent)}}
 ctx.document={createElement:()=>({})}
 ctx.$=()=>article
 ctx.facts=facts
 vm.runInContext("current={blueTeam:1};broadcastView.state={fixedLanes:true,names:['A','B','<나차>']};broadcastView.facts=facts;paintBroadcast()",ctx)
 const text=article.children.join(' ')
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
  './voice':{speak:async()=>Buffer.from('audio')},
  './luna':{eventFor,generate:async()=>{calls++;return {headline:'test',commentary:'경매가 끝났습니다.'}}}
 }
 vm.runInNewContext(fs.readFileSync(__dirname+'/functions/index.js','utf8'),{exports:handlers,require:id=>modules[id],console})
 const snapshot=(game,lease)=>({
  child:key=>({val:()=>key==='lease'?lease:game}),hasChild:()=>true,
  ref:{child:()=>({get:async()=>({val:()=>lease})})}
 })
 const event=lease=>({time:new Date().toISOString(),params:{code:'ABCDEFGH'},data:{before:snapshot(game,lease),after:snapshot(done,lease)}})
 await Promise.all([handlers.auctionBroadcast(event('a')),handlers.auctionBroadcast(event('a'))])
 assert.equal(calls,1)
 const path='broadcasts/ABCDEFGH/a/feed/news'
 assert.equal(data.get(path).headline,'test')
 assert.equal(data.get(path.replace('/news','/voice_news')).mp3,Buffer.from('audio').toString('base64'))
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

test('Radio uses preloaded reactions, interrupts low priority and skips stale analysis',async()=>{
 const noop=()=>{}
 const starts=[]
 const gain={setTargetAtTime:noop}
 const context=vm.createContext({
  document:{addEventListener:noop,querySelector:()=>null},window:{addEventListener:noop},
  levels:{music:70,voice:80},outputs:{music:{gain},voice:{}},demo:null,leaving:false,
  performance,atob,serverNow:()=>10000,remaining:()=>5200,
  state:{phase:'live',price:600,queue:[2],log:[]},
  fetch:async url=>({ok:true,arrayBuffer:async()=>fs.readFileSync(__dirname+'/'+url)}),
  audio:{state:'running',decodeAudioData:async b=>b,createBufferSource:()=>({
   connect:noop,start(){starts.push(this.buffer.byteLength)},stop:noop
  })}
 })
 const radio=vm.runInContext(fs.readFileSync(__dirname+'/radio.js','utf8')+';radio',context)
 radio.preload()
 radio.warm()
 assert.ok((await Promise.all(radio.decoded.values())).every(b=>b.length>1000))
 await radio.play('answer',1)
 radio.bid(context.state,true,1000)
 await new Promise(resolve=>setImmediate(resolve))
 assert.equal(starts.length,2)
 assert.equal(radio.active.text,'막판에 뒤집습니다!')
 radio.stop()
 const clip={key:'0_2_600_1',at:1000,text:'고액 입찰',mp3:'AQID'}
 radio.dynamic('voice_highlight',clip)
 radio.dynamic('voice_highlight',{...clip,at:9000,key:'0_3_600_1'})
 assert.equal(radio.active,null)
 radio.dynamic('voice_highlight',{...clip,at:9000})
 assert.equal(radio.active.text,clip.text)
 radio.stop()
 context.levels.voice=0
 await radio.play('open',1)
 assert.equal(radio.active,null)
})
