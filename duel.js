const signs=['✊','✋','✌️']
const signNames=['바위','보','가위']
const isFinalDuel=s=>s.fixedLanes&&s.phase==='done'&&current.blueTeam==null
const duelRound=()=>current.rpsRound||1
const duelKey=()=> 'r'+duelRound()
const duelReady=()=>current.rpsReady?.[duelKey()]||{}
let hands,readingHands,duelTimer,lastDuelCue
function winnerOf(pair){
 if(pair[0]===pair[1])return -1
 return (pair[0]-pair[1]+3)%3===1?0:1
}
function duelPanel(s,side){
 const ready=duelReady(),pair=hands?.key===duelKey()?hands.pair:null
 const winner=pair?winnerOf(pair):null
 const captain=i=>escapeText(s.names[s.teams[i].id])
 const order=current.blueTeam===1?[1,0]:[0,1]
 const result=order.map(i=>`<div class="hand ${winner===i?'won':''}">
  <b>${captain(i)}</b><span>${pair?signs[pair[i]]:ready[i]?'✓':'?'}</span>
  <small>${pair?signNames[pair[i]]:ready[i]?'완료':'선택 중'}</small></div>`).join('<i>VS</i>')
 let action=''
 if(current.blueTeam!=null){
  action=(pair?'<b>'+captain(winner)+' 승리!</b>':'')+'<small>진영 확정</small>'
 }else if(pair){
  if(winner<0)action='<b>무승부 · 다시!</b>'
  else{
   action='<b>'+captain(winner)+' 승리!</b>'
   action+=side===winner?'<div class="signButtons"><button data-color="blue">블루</button><button data-color="red">레드</button></div>':'<small>진영 선택 중</small>'
  }
 }else if(side>=0&&!ready[side]){
  action='<div class="signButtons">'+[2,0,1].map(i=>`<button data-sign="${i}"><span>${signs[i]}</span>${signNames[i]}</button>`).join('')+'</div>'
 }
 return `<section class="rps"><strong class="classTag">가위바위보 · ${duelRound()}R</strong><div class="hands">${result}</div>${action}</section>`
}
async function sendDuelMove(button,side){
 if(!connected||busy||side<0||!isFinalDuel(state))return
 busy=true
 try{
  const key=duelKey()+'/'+side
  if(button.dataset.sign!=null){
   await room.root.update({['hands/'+code+'/'+key]:Number(button.dataset.sign),
    ['rooms/'+code+'/rpsReady/'+key]:firebase.database.ServerValue.TIMESTAMP})
  }else{
   await room.child('blueTeam').set(button.dataset.color==='blue'?side:1-side)
  }
 }catch(e){toast('선택을 저장하지 못했어요. 다시 시도하세요.')}
 finally{busy=false}
}
function bindDuel(s,team){
 clearTimeout(duelTimer)
 if(!s.fixedLanes||s.phase!=='done')return
 const side=s.teams.indexOf(team),key=duelKey(),round=duelRound(),ready=duelReady()
 for(const b of document.querySelectorAll('.rps button'))b.onclick=()=>sendDuelMove(b,side)
 const revealed=hands?.key===key
 const cue=current.blueTeam!=null?'end':key+(revealed?'result':'start')
 if(lastDuelCue!==cue){
  lastDuelCue=cue
  chime(!revealed?[392,494,587]:winnerOf(hands.pair)<0?[494,392]:[523,659,784,1047])
  if(!reducedMotion())document.querySelectorAll('.hand span').forEach(el=>el.animate?.(
   [{transform:'scale(.55) rotate(-20deg)'},{transform:'scale(1.18)'},{transform:'none'}],360))
 }
 if(demo||!ready[0]||!ready[1])return
 if(!revealed){
  if(readingHands===key)return
  readingHands=key
  room.root.child('hands/'+code+'/'+key).get().then(snap=>{
   const pair=snap.val()
   if(!pair||pair[0]==null||pair[1]==null)throw Error('pending')
   if(key!==duelKey())return
   hands={key,pair}
   render()
  }).catch(()=>{
   if(key===duelKey())duelTimer=setTimeout(render,800)
  }).finally(()=>{if(readingHands===key)readingHands=null})
 }else if(winnerOf(hands.pair)<0&&side>=0){
  duelTimer=setTimeout(async()=>{
   if(key!==duelKey()||!isFinalDuel(state))return
   try{await room.child('rpsRound').set(round+1)}
   catch(e){if(key===duelKey())duelTimer=setTimeout(render,500)}
  },Math.max(100,Math.max(ready[0],ready[1])+2050-serverNow())+side*250)
 }
}
