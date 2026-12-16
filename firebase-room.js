const valid=s=>/^[A-Z2-9]{8}$/.test(s)
let code=location.hash.slice(1).toUpperCase(),host=false,state,me=null
let room,uid,presence,connected=false,busy=false,current,leaving=false
let serverOffset=0,demo=null
const serverNow=()=>demo?.time??(Date.now()+serverOffset)
const seat=i=>'p'+i
const viewerKey=()=>'spectator-'+code
const isViewer=()=>sessionStorage.getItem(viewerKey())==='yes'
function viewerCount(){
 const seated=new Set(Object.values(current.seats||{}))
 return Object.entries(current.presence||{}).filter(([id,tabs])=>
  !seated.has(id)&&Object.keys(tabs).some(key=>key.startsWith('watch_')&&tabs[key.slice(6)])
 ).length
}
function setViewer(value){
 if(value)sessionStorage.setItem(viewerKey(),'yes')
 else sessionStorage.removeItem(viewerKey())
 if(presence&&connected)presence.parent.child('watch_'+presence.key).set(value?true:null).catch(()=>toast('관전 상태를 저장하지 못했어요.'))
}
window.onhashchange=()=>location.reload()

function forgetRoom(){
 if(localStorage.getItem('lastAuction')===code){
  localStorage.removeItem('lastAuction')
  localStorage.removeItem('lastLease')
 }
 sessionStorage.removeItem(viewerKey())
}
async function leave(){
 if(leaving)return
 leaving=true
 clearInterval(clockTick)
 clearTimeout(duelTimer)
 if(presence&&connected){
  const tab=presence
  const exit=async()=>{
   await tab.parent.update({[tab.key]:null,['watch_'+tab.key]:null})
   if(current?.lease&&await purgeClosedRoom(code,current.lease))forgetRoom()
  }
  await Promise.race([exit().catch(()=>{}),new Promise(r=>setTimeout(r,1800))])
 }
 location.replace(location.pathname)
}
function roomClosed(){
 if(leaving)return
 leaving=true
 connected=false
 current=null
 hideSpeech()
 clearInterval(clockTick)
 clearTimeout(duelTimer)
 forgetRoom()
 setScene('home')
 panel('<h2>종료된 방이에요</h2><button class="primary wide" id="returnHome">처음으로</button>')
 $('#returnHome').onclick=()=>location.replace(location.pathname)
}
function failure(error){
 hideSpeech()
 setScene('home')
 console.warn('Firebase',error.code||error.message)
 const message=error.code==='auth/operation-not-allowed'?'Firebase에서 익명 로그인을 활성화해 주세요.':
 /permission.denied/i.test(error.code||error.message)?'데이터베이스 접근이 거부됐어요. Firebase 보안 규칙을 확인하세요.':
 error.message==='missing'?'방을 찾을 수 없어요. 코드를 확인하세요.':
 'Firebase 연결에 실패했어요. 네트워크와 설정을 확인하세요.'
 panel('<h2>연결 안내</h2><p>'+message+'</p><button id="retry" class="primary wide">다시 연결</button><button class="link" id="leave">처음으로</button>')
 $('#retry').onclick=()=>location.reload()
 $('#leave').onclick=leave
}
function encodeGame(s){
 const {names,online,taken,winner,price,bidAt,...game}=s
 if(game.choice!=null&&game.choiceAt==null)game.choiceAt=firebase.database.ServerValue.TIMESTAMP
 const offer={price,winner:winner??-1}
 if(winner!=null){
  Object.assign(offer,{base:0,index:s.teams.findIndex(t=>t.id===winner),target:s.queue[0],at:firebase.database.ServerValue.TIMESTAMP})
 }
 if(!game.fixedLanes&&game.phase==='live'&&winner==null)offer.at=firebase.database.ServerValue.TIMESTAMP
 return {...game,limit:names.length/s.teams.length,offer}
}
function decodeGame(game,names){
 const {offer,speech,leaders,...data}=game
 const s={...data,names,queue:data.queue||[],log:data.log||[],price:offer.price,bidAt:offer.at,winner:offer.winner<0?null:offer.winner}
 // Only the two IDs are editable in the lobby. Starting commits the derived teams and queue.
 if(leaders)changeLeaders(s,leaders)
 return s
}
let pendingBid
function showConfirmedBid(previous){
 const offer=current.game.offer
 if(offer.winner<0||serverNow()-offer.at>=1500)return
 if(previous?.target===offer.target&&previous.price>=offer.price)return
 const elapsed=offer.at-previous?.at
 const reversal=previous?.target===offer.target&&previous.winner>=0&&previous.winner!==offer.winner&&
  previous.price===offer.base&&elapsed>=bidWindow-1000&&elapsed<bidWindow
 bidBurst(state,reversal)
}
function display(data){
 const g=data.game
 const number=Number.isSafeInteger
 if(!Array.isArray(data.names)||!Array.isArray(g?.teams)||
    !g.teams.every(t=>number(t?.id)&&number(t.money)&&Array.isArray(t.members))||
    !number(g.step)||!number(g.offer?.price)||!number(g.offer.winner)||
    !Array.isArray(g.queue||[])||!Array.isArray(g.log||[])||
    !(g.log||[]).every(entry=>number(entry?.price))){
  failure(Error('invalid room'))
  return
 }
 const previous=current?.game.offer
 // A message shouldn't replace the bid form or interrupt card animations.
 if(current&&(current.game.speech||g.speech)&&
    JSON.stringify({...current,game:{...current.game,speech:null}})===JSON.stringify({...data,game:{...g,speech:null}})){
  current=data
  showSpeech()
  return
 }
 current=data
 if(data.lease&&localStorage.getItem('lastAuction')===code)localStorage.setItem('lastLease',data.lease)
 host=data.host===uid
 state=decodeGame(data.game,data.names)
 const owners=data.seats||{}
 state.taken=state.names.map((_,i)=>i).filter(i=>owners[seat(i)])
 me=state.taken.find(i=>owners[seat(i)]===uid)??null
 state.online=state.taken.filter(i=>data.presence?.[owners[seat(i)]])
 render()
 // Local Firebase events are optimistic. Wait for the server before celebrating.
 if(!pendingBid||pendingBid.winner!==g.offer.winner||pendingBid.target!==g.offer.target||pendingBid.price!==g.offer.price){
  showConfirmedBid(previous)
 }
}
async function connect(initial){
 setScene('lobby')
 panel('<h2>경매장에 연결 중...</h2><p>방 코드 '+code+'</p><button id="leave">취소</button>')
 $('#leave').onclick=leave
 try{
  for(const part of ['app','auth','database']){
   await new Promise((resolve,reject)=>{
    const script=document.createElement('script')
    script.src='https://www.gstatic.com/firebasejs/11.10.0/firebase-'+part+'-compat.js'
    script.onload=resolve
    script.onerror=()=>reject(Error('sdk'))
    document.head.append(script)
   })
  }
  firebase.initializeApp(firebaseConfig)
  const auth=firebase.auth()
  await new Promise((resolve,reject)=>{
   const stop=auth.onAuthStateChanged(()=>{stop();resolve()},reject)
  })
  uid=(auth.currentUser||(await auth.signInAnonymously()).user).uid
  const db=firebase.database()
  db.ref('.info/serverTimeOffset').on('value',snap=>serverOffset=snap.val()||0)
  room=db.ref('rooms/'+code)
  let listening=false
  db.ref('.info/connected').on('value',async snap=>{
   if(leaving)return
   connected=false
   if(snap.val()!==true){
    presence=null
    if(current)toast('재연결 중이에요. 입찰이 일시 중지됩니다.')
    return
   }
   const ref=room.child('presence/'+uid).push()
   presence=ref
   try{
    const watch='watch_'+ref.key
    await ref.parent.onDisconnect().update({[ref.key]:null,[watch]:null})
    if(leaving||presence!==ref)return
    const base='rooms/'+code
    const lease=room.push().key
    const index={['leases/'+lease]:true,['targets/'+lease]:code}
    if(initial){
     const data={host:uid,names:initial.names,game:encodeGame(initial),createdAt:firebase.database.ServerValue.TIMESTAMP,
      lease,presence:{[uid]:{[ref.key]:true}}}
     await room.root.update({...index,[base]:data})
     initial=null
     history.replaceState(null,'','#'+code)
    }else{
     const info=await room.get()
     if(!info.exists()||info.hasChild('lease')&&!info.hasChild('presence'))return roomClosed()
     if(leaving||presence!==ref)return
     const tabs={[ref.key]:true,[watch]:isViewer()?true:null}
     if(info.hasChild('lease'))await ref.parent.update(tabs)
     else{
      // Upgrade a room created before automatic cleanup on its next visit.
      try{
       await room.root.update({...index,[base+'/lease']:lease,[base+'/presence/'+uid+'/'+ref.key]:true})
       if(isViewer())await ref.parent.child(watch).set(true)
      }catch(e){
       if(!(await room.get()).hasChild('lease'))throw e
       await ref.parent.update(tabs)
      }
     }
    }
    if(leaving||presence!==ref)return
    connected=true
    localStorage.setItem('lastAuction',code)
    if(!listening){
     listening=true
     room.on('value',snap=>{
      if(leaving||!connected)return
      if(!snap.exists()||!snap.hasChild('presence'))return roomClosed()
      display(snap.val())
     },e=>/permission.denied/i.test(e.code)?roomClosed():failure(e))
    }else display((await room.get()).val())
   }catch(e){
    if(leaving||presence!==ref)return
    if(!initial&&/permission.denied/i.test(e.code||e.message))return roomClosed()
    failure(e)
   }
  })
  room.on('value',snap=>snap.exists()?display(snap.val()):failure(Error('missing')),failure)
 }catch(e){failure(e)}
}
const roundKey=s=>'p'+s.queue[0]
const votesFor=s=>current.voted?.[roundKey(s)]||{}
function choiceTime(s){
 return Math.min(bidWindow,Math.max(0,choiceOpensAt(s)+bidWindow-serverNow()))
}
function bothVoted(s){
 const votes=votesFor(s)
 return votes[0]===true&&votes[1]===true
}
async function act(msg){
 if(busy)return
 if(!connected)return toast('연결을 복구한 후 다시 시도하세요.')
 busy=true
 try{
  const changes={}
  function free(i){
   const owner=current.seats[seat(i)]
   changes['seats/'+seat(i)]=false
   changes['players/'+owner]=false
  }
  if(msg.type==='pick'){
   if(state.taken.includes(msg.i)||state.phase==='done')return
   if(me!==null){
    if(state.phase!=='ready')return
    changes['seats/'+seat(me)]=false
   }
   changes['seats/'+seat(msg.i)]=uid
   changes['players/'+uid]=seat(msg.i)
  }else if(msg.type==='unpick')free(me)
  else if(msg.type==='release'){
   for(const i of state.taken)if(!state.online.includes(i))free(i)
  }else if(msg.type==='vote'){
   const side=state.teams.findIndex(t=>t.id===me)
   if(side<0||state.choice==null||serverNow()<choiceOpensAt(state)||votesFor(state)[side]||!choiceTime(state)||![state.queue[0],state.choice].includes(msg.id))return
   const key=roundKey(state)+'/'+side
   const vote={['ballots/'+code+'/'+key]:msg.id,['rooms/'+code+'/voted/'+key]:true}
   if(state.quickBid)vote['rooms/'+code+'/voted/'+roundKey(state)+'/last']=side
   await room.root.update(vote)
   return
  }else if(msg.type==='bid'){
   if(remaining(state,serverNow())===0)return toast('입찰이 마감됐어요.')
   const index=state.teams.findIndex(t=>t.id===me)
   const copy=structuredClone(state)
   if(!bid(copy,me,msg.target,msg.amount))return toast('입찰 조건을 확인하세요.')
   const previous=current.game.offer
   pendingBid={winner:me,price:msg.amount,base:state.price,target:msg.target,index,at:firebase.database.ServerValue.TIMESTAMP}
   try{
    await room.child('game/offer').set(pendingBid)
    const offer=current.game.offer
    if(offer.winner===pendingBid.winner&&offer.price===pendingBid.price&&offer.target===pendingBid.target)showConfirmedBid(previous)
   }finally{pendingBid=null}
   return
  }else if(host){
   const expected=state
   if(msg.type==='intro'){
    if(expected.phase!=='ready'||expected.introAt!=null||!expected.teams.every(t=>expected.online.includes(t.id)))return
    await room.child('game/introAt').transaction(at=>at==null?firebase.database.ServerValue.TIMESTAMP:undefined,undefined,false)
    return
   }
   if(msg.type==='cancelIntro'){
    await room.child('game/introAt').transaction(at=>at===expected.introAt?null:undefined,undefined,false)
    return
   }
   if(msg.type==='leaders'){
    if(expected.phase!=='ready'||expected.introAt!=null||!validRoster(expected.names,msg.ids))return
    const original=current.game.teams.map(t=>t.id)
    const result=await room.child('game/leaders').transaction(saved=>{
     if(expected.teams.every((t,i)=>t.id===(saved||original)[i]))return msg.ids
    },undefined,false)
    toast(result.committed?'입찰자를 변경했어요.':'입찰자가 바뀌었어요. 다시 확인하세요.')
    return
   }
   let picks
   if(msg.type==='reveal'){
    if(expected.choice==null||expected.reveal||(!bothVoted(expected)&&choiceTime(expected)>0))return
    const ballots=(await room.root.child('ballots/'+code+'/'+roundKey(expected)).get()).val()||{}
    const random=crypto.getRandomValues(new Uint8Array(2))
    picks=[0,1].map(i=>ballots[i]??[expected.queue[0],expected.choice][random[i]%2])
   }
   const result=await room.child('game').transaction(game=>{
    if(!game)return
    const s=decodeGame(game,expected.names)
    if(s.phase!==expected.phase||s.queue[0]!==expected.queue[0]||s.price!==expected.price||s.winner!==expected.winner)return
    if(msg.type==='start'&&s.phase==='ready'){
     if(!s.fixedLanes&&(s.introAt==null||s.introAt!==expected.introAt||introLeft(s,serverNow())))return
     if(!s.teams.every((t,i)=>t.id===expected.teams[i].id&&expected.online.includes(t.id)))return
     startAuction(s)
    }
    else if(msg.type==='reveal'&&!s.reveal&&s.choice===expected.choice&&s.choiceAt===expected.choiceAt){
     if(s.quickBid&&picks[0]===picks[1]){
      if(!resolveLane(s,picks,votesFor(expected)))return
     }else s.reveal={picks,at:firebase.database.ServerValue.TIMESTAMP}
    }
    else if(msg.type==='resolve'&&s.reveal&&s.reveal.at===expected.reveal?.at&&serverNow()>=s.reveal.at+revealDuration(s.reveal.picks)){
     if(!resolveLane(s,s.reveal.picks,votesFor(expected)))return
     delete s.reveal
    }
    else if(msg.type==='pass'&&s.phase==='live'&&s.choice==null&&s.winner===null&&s.bidAt==null)finishTurn(s)
    else if(msg.type==='expire'&&s.bidAt===expected.bidAt&&remaining(s,serverNow())===0)finishTurn(s)
    else return
    return encodeGame(s)
   },undefined,false)
   if(!result.committed&&msg.type==='start')toast('경매 상태가 변경됐어요. 다시 확인하세요.')
   return
  }
  if(Object.keys(changes).length)await room.update(changes)
  if(msg.type==='pick'&&isViewer())setViewer(false)
 }catch(e){
  console.warn('Firebase',e.code)
  if(['expire','resolve','reveal'].includes(msg.type))return
  if(msg.type==='pick')return toast('이름을 변경하지 못했어요. 빈 자리를 다시 선택하세요.')
  toast(msg.type==='bid'?'입찰가 또는 대상이 바뀌었어요. 다시 확인하세요.':'변경할 수 없어요. 현재 상태를 확인하세요.')
 }finally{busy=false}
}
