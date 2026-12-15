const $=s=>document.querySelector(s),main=$('main'),dialog=$('dialog')
const escapeText=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const icon=path=>'<svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="'+path+'"/></svg>'
const playIcon=icon('M4 2H7V4H10V6H13V8H16V12H13V14H10V16H7V18H4Z')
const key=icon('M1 7H3V5H9V7H11V9H19V15H16V12H14V14H12V12H11V13H9V15H3V13H1ZM4 8V12H8V8Z')
let audio,timer
const levels={},outputs={}
const previousVolume=localStorage.getItem('auctionSound')==='off'?0:100
for(const channel of ['music','effects','voice']){
 const slider=$('#'+channel+'Volume')
 const saved=Number(localStorage.getItem('auctionVolume:'+channel)??(channel==='voice'&&previousVolume?80:previousVolume))
 slider.value=Number.isFinite(saved)?saved:previousVolume
 function readLevel(){
  levels[channel]=slider.valueAsNumber
  slider.nextElementSibling.textContent=slider.value+'%'
  slider.setAttribute('aria-valuetext',slider.value+'%')
 }
 readLevel()
 slider.oninput=()=>{
  readLevel()
  soundIcon()
  enableAudio()
  if(audio)outputs[channel].gain.setTargetAtTime(levels[channel]/100,audio.currentTime,.012)
  if(channel==='voice'&&!levels.voice)radio.stop()
  if(channel==='music')radio.mix()
  localStorage.setItem('auctionVolume:'+channel,slider.value)
 }
 if(channel==='effects')slider.onchange=()=>chime([660,880])
}
function soundIcon(){
 const sound=levels.music||levels.effects||levels.voice
 $('#sound').innerHTML=icon('M1 7H5L10 2V18L5 13H1Z'+(sound?'M12 7H14V13H12ZM15 4H17V6H19V14H17V16H15V14H17V6H15Z':'M12 7H14V9H16V7H18V9H16V11H18V13H16V11H14V13H12V11H14V9H12Z'))
 $('#sound').setAttribute('aria-label','음량 설정, 배경음악 '+levels.music+'%, 효과음 '+levels.effects+'%, AI 중계 '+levels.voice+'%')
}
soundIcon()
function enableAudio(){
 if(!(levels.music||levels.effects||levels.voice)||!window.AudioContext||document.hidden)return
 if(!audio){
  audio=new AudioContext()
  for(const channel of Object.keys(levels)){
   outputs[channel]=audio.createGain()
   outputs[channel].gain.value=levels[channel]/100
   outputs[channel].connect(audio.destination)
  }
  audio.onstatechange=syncMusic
 }
 if(audio.state!=='running')audio.resume().then(syncMusic).catch(()=>{})
 else syncMusic()
}
document.addEventListener('visibilitychange',()=>document.hidden?stopMusic():enableAudio())
window.addEventListener('pagehide',stopMusic)
window.addEventListener('pageshow',syncMusic)
document.addEventListener('keydown',enableAudio)
document.addEventListener('pointerdown',enableAudio)
document.addEventListener('click',e=>{
 enableAudio()
 if(!levels.effects||!audio||!e.target.closest('button'))return
 let o=audio.createOscillator(),v=audio.createGain()
 o.type='square';o.frequency.value=660;v.gain.value=.035
 o.connect(v).connect(outputs.effects);o.start();o.stop(audio.currentTime+.055)
})
function toast(t){
 const el=$('#toast')
 el.textContent=t;clearTimeout(timer);timer=setTimeout(()=>el.textContent='',3000)
}
function modal(body){
 dialog.innerHTML=body+'<button class="link" id="close">닫기</button>'
 $('#close').onclick=()=>dialog.close()
 dialog.showModal()
}
$('#help').onclick=()=>modal('<h2>참가 방법</h2><p>초대 링크나 방 코드로 입장한 뒤<br>본인 이름을 선택하세요.</p>')
function sky(){paint($('#sky'),'sky')}
sky();window.addEventListener('resize',sky)
function home(){
 setScene('home')
 const card=(id,title)=>'<button class="game" id="'+id+'"><canvas></canvas><strong>'+title+'</strong><span class="action">'+playIcon+'방 만들기</span></button>'
 main.innerHTML='<section class="home"><h1>내전 <span>경매장</span></h1><p class="subtitle">모드를 선택해 주세요!</p><div class="cards">'+card('lol','리그 오브 레전드')+card('five','4대4 · 5대5 · 6대6')+'</div><button class="join">'+key+'코드로 참가하기</button></section>'
 paint($('#lol canvas'),'blue');paint($('#five canvas'),'red')
 $('#lol').onclick=()=>setup(true)
 $('#five').onclick=()=>setup(false)
 $('.join').insertAdjacentHTML('afterend','<button id="demoMenu">'+eye+' 데모 관전</button>')
 $('#demoMenu').onclick=()=>{
  modal(`<h2>데모 관전</h2><p>두 팀장이 자동으로 선수를 고르고 입찰합니다.<br>낙찰부터 최종 팀 구성까지 지켜보세요.</p>
   <button class="primary wide" id="demoLol">롤 경매 관전</button>
   <button class="wide" id="demoRandom">랜덤 경매 관전</button>`)
  function watch(fixed){
   dialog.close()
   history.pushState(null,'',fixed?'#demo':'#demo-random')
   startDemo(fixed)
  }
  $('#demoLol').onclick=()=>watch(true)
  $('#demoRandom').onclick=()=>watch(false)
 }
 const last=localStorage.getItem('lastAuction')
 if(valid(last)){
  $('.home').insertAdjacentHTML('beforeend','<div><button id="resume" class="link">최근 방 다시 입장 · '+last+'</button></div>')
  $('#resume').onclick=()=>location.hash=last
  const lease=localStorage.getItem('lastLease')
  if(lease)checkLastRoom(last,lease,$('#resume'))
 }
 $('.join').onclick=()=>{
  modal('<h2>방 코드 입력</h2><form><input required maxlength="8" placeholder="8자리 코드" aria-label="방 코드" autocomplete="off"><button class="primary wide">참가하기</button></form>')
  $('dialog form').onsubmit=e=>{
   e.preventDefault()
   const id=$('dialog input').value.trim().toUpperCase()
   if(!valid(id))return $('dialog input').setCustomValidity('8자리 영문과 숫자를 확인하세요.'),$('dialog input').reportValidity()
   location.hash=id
  }
  $('dialog input').oninput=e=>e.target.setCustomValidity('')
 }
}
function panel(body){main.innerHTML='<section class="panel">'+body+'</section>'}
function setup(lol){
 setScene('setup')
 let size=5
 const rows=lol?lanes:Array(6).fill('')
 panel(`<h2>${lol?'롤':'랜덤'} 경매 설정</h2>
 <form>
 ${lol?'<div class="row"><strong>참가자 10명 · 라인 지정</strong></div>':
 `<div class="row" role="group" aria-label="팀 인원">${[4,5,6].map(n=>`<button type="button" data-size="${n}">${n}대${n}</button>`).join('')}</div>`}
 <div class="fields">
 <label>팀당 포인트<input id="budget" type="number" min="${lol?lanePrice:1}" max="1000000" value="1000" required></label>
 <label>${lol?'자동 첫 입찰':'최소 시작가'}<input id="step" type="number" min="1" value="10" ${lol?'readonly':'required'}></label></div>
 <div class="row"><b id="summary" aria-live="polite"></b></div>
 <div id="roster">${rows.map((lane,j)=>`<div class="pair"><b>${lane}</b>${[2*j,2*j+1].map(i=>`<div class="slot"><input required maxlength="16" autocomplete="off" id="player${i}"><button type="button" tabindex="-1" data-i="${i}" aria-pressed="false">☆</button></div>`).join('')}</div>`).join('')}</div>
 <button class="primary wide">경매방 만들기</button></form>
 <button id="back" class="link">돌아가기</button>`)
 const leaders=new Set([0,1])
 const inputs=Array.from(document.querySelectorAll('.slot input'))
 const stars=Array.from(document.querySelectorAll('.slot button'))
 function update(){
  let filled=0
  inputs.forEach((input,i)=>{
   const n=input.value.trim()
   if(n&&!input.disabled)filled++
   const selected=leaders.has(i)
   const star=stars[i]
   star.textContent=selected?'★':'☆'
   star.setAttribute('aria-pressed',String(selected))
   star.setAttribute('aria-label',(n||input.placeholder)+' 입찰자 선택')
  })
  $('#summary').textContent='참가자 '+filled+'/'+(size*2)+' · ★ 입찰자 '+leaders.size+'/2'
 }
 $('#roster').classList.toggle('free',!lol)
 inputs.forEach((input,i)=>{
  input.placeholder='참가자 '+(i+1)
  input.setAttribute('aria-label',(lol?lanes[Math.floor(i/2)]+' ':'')+input.placeholder)
 })
 $('#roster').oninput=update
 stars.forEach((star,i)=>star.onclick=()=>{
  if(leaders.has(i))leaders.delete(i)
  else if(leaders.size===2)return toast('선택한 별을 해제한 뒤 다른 입찰자를 고르세요.')
  else leaders.add(i)
  update()
 })
 const sizes=document.querySelectorAll('[data-size]')
 function resizeRoster(n){
  size=n
  sizes.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.size===size)))
  document.querySelectorAll('#roster .pair').forEach((row,j)=>row.hidden=j>=size)
  inputs.forEach((input,i)=>{
   input.disabled=stars[i].disabled=i>=size*2
   if(input.disabled)leaders.delete(i)
  })
  update()
 }
 sizes.forEach(b=>b.onclick=()=>resizeRoster(+b.dataset.size))
 resizeRoster(size)
 $('#back').onclick=home
 $('form').onsubmit=e=>{
  e.preventDefault()
  const names=inputs.slice(0,size*2).map(input=>input.value.trim())
  if(names.some(n=>!n)||new Set(names).size!==size*2)return toast('서로 다른 이름 '+size*2+'개를 입력하세요.')
  if(leaders.size!==2)return toast('별을 눌러 입찰자 2명을 선택하세요.')
  const budget=+$('#budget').value,step=+$('#step').value
  if(step>budget)return toast('시작가가 예산보다 커요.')
  state=lol?createLolRoom(names,[...leaders],budget,step,true):createRandomRoom(names,[...leaders],budget,step)
  code=Array.from(crypto.getRandomValues(new Uint8Array(8)),n=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[n%32]).join('')
  connect(state)
 }
}
let lastOffer,lockedUntil=0
let clockTick,retryAt=0
function updateCountdown(){
 const clock=$('#countdown')
 if(!clock)return
 const choosing=state.choice!=null
 const ms=state.reveal?Math.max(0,state.reveal.at+2000-serverNow()):
  choosing?(bothVoted(state)?0:choiceTime(state)):remaining(state,serverNow())
 if(ms===null)return
 const seconds=Math.ceil(ms/1000)
 clock.classList.toggle('urgent',!state.reveal&&seconds<=3)
 clock.querySelector('progress').value=ms
 clock.querySelector('strong').textContent=ms?seconds+'초':
  !connected&&!demo?'재연결 대기 중':!current.presence?.[current.host]?'방장 재접속 대기 중':choosing?'선택 마감':state.winner!==null?'자동 낙찰 중':isRetry(state)?'자동 배정 중':'맨 뒤로'
 if(choosing&&!ms)document.querySelectorAll('[data-candidate]').forEach(button=>button.disabled=true)
 if(!ms)hideSpeech()
 if($('#offerForm'))$('#offerForm').hidden=!ms
 if(!ms&&host&&connected&&!busy&&Date.now()>=retryAt){
  retryAt=Date.now()+300
  act({type:state.reveal?'resolve':choosing?'reveal':'expire'})
 }
}
function editLeaders(s,name){
 const original=s.teams.map(t=>t.id)
 const ids=[null,null]
 modal(`<div id="leaderEditor" data-original="${original.join()}">
  <h2 tabindex="-1" autofocus>입찰자 변경</h2>
  <div class="leaderDuel">
   <div data-side="1"><b id="leaderTeam1">1팀</b><strong></strong></div>
   <b>VS</b>
   <div data-side="2"><b id="leaderTeam2">2팀</b><strong></strong></div>
  </div>
  <p role="status" id="leaderHint"></p>
  <div class="leaderCards${s.fixedLanes?' withLanes':''}">${s.names.map((n,i)=>
   `${s.fixedLanes&&i%2?`<small>${roleGlyph(laneOf(i))}${lanes[laneOf(i)]}</small>`:''}
    <button data-leader="${i}" aria-label="${name(i)}${original.includes(i)?' 현재 입찰자':''}">
     ${original.includes(i)?'<span>★</span>':''}${escapeText(n)}
    </button>`
  ).join('')}</div>
  <small>★ 현재 입찰자</small>
  <button class="primary wide" id="saveLeaders" disabled>변경 저장</button>
 </div>`)
 const editor=$('#leaderEditor'),save=$('#saveLeaders')
 const cards=editor.querySelectorAll('[data-leader]')
 const slots=editor.querySelectorAll('.leaderDuel strong')
 function update(){
  const next=ids.indexOf(null),same=ids.every((id,i)=>id===original[i])
  slots.forEach((slot,i)=>{
   slot.textContent=ids[i]!==null?s.names[ids[i]]:i===next?'선택 중':'대기 중'
   slot.parentElement.classList.toggle('picking',i===next)
  })
  cards.forEach((card,i)=>{
   const side=ids.indexOf(i)
   card.dataset.side=side+1
   card.setAttribute('aria-pressed',String(side!==-1))
   if(side===-1)card.removeAttribute('aria-describedby')
   else card.setAttribute('aria-describedby','leaderTeam'+(side+1))
   card.disabled=next===-1&&side===-1
  })
  $('#leaderHint').textContent=ids.every(id=>id===null)?'1팀 → 2팀 순서로 두 명을 선택하세요.':
   next!==-1?`${next+1}팀 입찰자를 선택하세요.`:
   same?'현재와 같아요. 다시 누르면 해제돼요.':'선택한 이름을 다시 누르면 해제돼요.'
  save.disabled=next!==-1||same
 }
 cards.forEach((card,i)=>card.onclick=()=>{
  const side=ids.indexOf(i)
  if(side!==-1)ids[side]=null
  else ids[ids.indexOf(null)]=i
  update()
 })
 update()
 save.onclick=()=>{
  if(busy)return
  dialog.close()
  act({type:'leaders',ids})
 }
}
function render(){
 clearInterval(clockTick)
 radio.render(state)
 showNewSale(state)
 const previous=$('#amount'),focused=previous&&document.activeElement===previous
 const s=state,name=i=>(s.fixedLanes?'['+lanes[Math.floor(i/2)]+'] ':'')+escapeText(s.names[i]),team=s.teams.find(t=>t.id===me)
 const leader=i=>s.teams.some(t=>t.id===i)
 const ready=s.phase==='ready',live=s.phase==='live',target=s.queue[0]
 if(live&&s.fixedLanes&&s.quickBid&&s.choice!=null&&!s.reveal&&serverNow()<choiceOpensAt(s)){
  if(dialog.open)dialog.close()
  hideSpeech()
  showLaneIntro(s)
  return
 }
 if(ready&&!s.fixedLanes&&Number.isFinite(s.introAt)){
  if(dialog.open)dialog.close()
  showIntro(s)
  return
 }
 const editor=$('#leaderEditor')
 if(dialog.open&&editor&&(!ready||!host||editor.dataset.original!==s.teams.map(t=>t.id).join()))dialog.close()
 const watching=me===null&&(demo||isViewer())
 const viewers=viewerCount(),arena=!ready&&s.teams.length===2&&[8,10,12].includes(s.names.length)
 const before=arena?captureCards():null
 let html=ready?'<h2>'+(s.fixedLanes?'롤':matchLabel(s))+' 경매 대기실</h2><div class="row"><b>'+code+'</b><button id="copy">링크 복사</button></div><small>'+(host?'방장 · ':'')+(me===null?(watching?'관전 중':'선택 대기'):name(me))+' · 접속 '+s.online.length+'/'+s.names.length+'명</small>':''
 if(ready||me===null&&live&&!watching){
  if(!ready)html+='<details class="joinLate"><summary>참가자 선택</summary>'
  html+='<h3 style="margin-top:18px">'+(me===null&&!watching?'이름 또는 관전자를 선택하세요':'참가자')+'</h3><div class="grid">'+s.names.map((n,i)=>'<button data-pick="'+i+'" aria-pressed="'+(me===i)+'" '+(s.taken.includes(i)?'disabled':'')+' class="'+(s.online.includes(i)?'selected':'')+'">'+(leader(i)?'★ ':'')+name(i)+(me===i?' · 나':s.online.includes(i)?' ✓':s.taken.includes(i)?' (부재)':'')+'</button>').join('')+'</div>'
  html+='<button id="watch" class="wide '+(watching?'selected':'')+'" style="margin:0 0 16px;font-size:18px" aria-pressed="'+watching+'">'+eye+' 관전자 '+viewers+'명'+(watching?' ✓':'')+'</button>'
  html+='<small>★ 입찰자(팀장) · ✓ 접속 중 · '+(s.fixedLanes?'자동 첫 입찰 '+gold(lanePrice):'최소 시작가 '+gold(s.step))+'</small>'
  if(!ready)html+='</details>'
 }
 if(ready){
  html+='<p>팀당 '+gold(s.teams[0].money)+' · '+s.names.length/s.teams.length+'인 팀</p>'
  if(host)html+='<button class="wide" id="editLeaders">★ 입찰자 변경</button><button class="primary wide" id="start" '+(s.teams.every(t=>s.online.includes(t.id))?'>경매 시작':'disabled>팀장 전원 접속 후 시작')+'</button>'
  else html+='<p>방장이 시작할 때까지 기다려 주세요.</p>'
 }else if(arena){
  html+=laneArena(s,team,host,viewers)
 }else{
  html+='<h2>'+(live?'팀원 경매':'최종 팀 구성')+'</h2>'
  if(live){
   html+='<div class="info"><div class="big">'+name(target)+'</div>'+(s.winner===null?'입찰 대기':name(s.winner)+' 팀 · '+gold(s.price))+'</div>'
   html+=bidControls(s,team,host)
  }
  html+='<div class="grid">'+s.teams.map(t=>'<div class="team"><b>★ '+name(t.id)+'</b><br>'+gold(t.money)+'<br>'+t.members.slice(1).map(name).join(', ')+'</div>').join('')+'</div>'
 }
 if(host&&s.phase!=='done'&&s.taken.some(i=>!s.online.includes(i)))html+='<button class="link" id="release">자리를 비운 참가자 선택 해제</button>'
 if(arena&&s.phase==='done'&&!isFinalDuel(s))html+='<button class="primary" id="seeResults">최종 결과 보기</button>'
 panel(html+'<button class="link" id="leave">나가기</button>')
 bindResults(s)
 if(arena)showBroadcast(s)
 syncSpeech(s)
 if(arena){
  main.firstElementChild.classList.add('arenaPanel')
  moveCards(before)
  bindDuel(s,team)
 }
 if($('#watch'))$('#watch').onclick=()=>{
  if(busy)return
  setViewer(!watching)
  if(me!==null)act({type:'unpick'})
  else render()
 }
 $('#leave').onclick=leave
 if($('#copy'))$('#copy').onclick=async()=>{
  try{await navigator.clipboard.writeText(location.href);toast('초대 링크를 복사했어요!')}
  catch{prompt('링크를 복사하세요.',location.href)}
 }
 document.querySelectorAll('[data-pick]').forEach(b=>b.onclick=()=>{
  act({type:'pick',i:+b.dataset.pick})
 })
 if($('#editLeaders'))$('#editLeaders').onclick=()=>editLeaders(s,name)
 if($('#start'))$('#start').onclick=()=>act({type:s.fixedLanes?'start':'intro'})
 if(s.choice!=null){
  document.querySelectorAll('[data-candidate]:enabled').forEach(button=>button.onclick=()=>{
   if(busy||!connected||!choiceTime(s))return
   myPick=Number(button.dataset.candidate)
   act({type:'vote',id:myPick})
  })
  clockTick=setInterval(updateCountdown,100)
  updateCountdown()
 }
 if($('#release'))$('#release').onclick=()=>act({type:'release'})
 if(arena)stageEffects(s)
 const offerKey=target+'-'+s.price+'-'+s.log.length
 if(live&&lastOffer!==offerKey){
  lastOffer=offerKey
  lockedUntil=performance.now()+400
 }
 for(const button of document.querySelectorAll('#bid:enabled,#settle')){
  button.disabled=true
  setTimeout(()=>button.disabled=false,Math.max(0,lockedUntil-performance.now()))
 }
 if($('#offerForm')){
  const input=$('#amount')
  if(previous?.dataset.player===String(target)&&previous.dataset.turn===String(s.log.length)){
   input.value=previous.value
   if(focused)input.focus({preventScroll:true})
  }
  input.dataset.turn=String(s.log.length)
  $('#offerForm').onsubmit=e=>{
   e.preventDefault()
   const amount=input.valueAsNumber
   if(!Number.isSafeInteger(amount)||amount<minimumBid(s))return toast(minimumBid(s)+' 이상의 정수를 입력하세요.')
   if(amount>team.money)return toast('잔액을 초과했어요.')
   act({type:'bid',target,amount})
  }
 }
 if($('#settle'))$('#settle').onclick=()=>{
  if(confirm(s.fixedLanes?'입찰 없이 무료로 배정할까요?':'경매 순서 맨 뒤로 보낼까요?'))act({type:'pass'})
 }
 setScene('room')
 if(live&&remaining(s,serverNow())!==null){
  $('.info').insertAdjacentHTML('beforeend','<div id="countdown"><strong></strong><progress aria-label="입찰 남은 시간" max="'+bidWindow+'"></progress></div>')
  clockTick=setInterval(updateCountdown,100)
  updateCountdown()
 }
}
if(code==='DEMO'||code==='DEMO-RANDOM')startDemo(code==='DEMO')
else if(valid(code))connect()
else home()
