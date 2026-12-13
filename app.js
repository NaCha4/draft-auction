const $=s=>document.querySelector(s),main=$('main'),dialog=$('dialog')
const escapeText=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const icon=path=>'<svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="'+path+'"/></svg>'
const lock=icon('M5 8V4H7V2H13V4H15V8H17V18H3V8ZM7 8H13V4H7ZM9 11V15H11V11Z')
const key=icon('M1 7H3V5H9V7H11V9H19V15H16V12H14V14H12V12H11V13H9V15H3V13H1ZM4 8V12H8V8Z')
let sound=true,audio,timer
function soundIcon(){
 $('#sound').innerHTML=icon('M1 7H5L10 2V18L5 13H1Z'+(sound?'M12 7H14V13H12ZM15 4H17V6H19V14H17V16H15V14H17V6H15Z':'M12 7H14V9H16V7H18V9H16V11H18V13H16V11H14V13H12V11H14V9H12Z'))
 $('#sound').setAttribute('aria-pressed',sound)
}
soundIcon()
$('#sound').onclick=()=>{sound=!sound;soundIcon()}
document.addEventListener('click',e=>{
 if(!sound||!e.target.closest('button')||!window.AudioContext)return
 audio??=new AudioContext()
 let o=audio.createOscillator(),v=audio.createGain()
 o.type='square';o.frequency.value=660;v.gain.value=.035
 o.connect(v).connect(audio.destination);o.start();o.stop(audio.currentTime+.055)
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
 main.innerHTML='<section class="home"><h1>내전 <span>경매장</span></h1><p class="subtitle">게임을 선택해 주세요!</p><div class="cards"><button class="game" id="lol"><canvas></canvas><strong>리그 오브 레전드</strong><span class="action">'+icon('M4 2H7V4H10V6H13V8H16V12H13V14H10V16H7V18H4Z')+'방 만들기</span></button><button class="game" disabled><canvas></canvas><strong>발로란트</strong><span class="action">'+lock+'준비 중</span></button></div><button class="join">'+key+'코드로 참가하기</button></section>'
 paint($('#lol canvas'),'blue');paint($('.game:disabled canvas'),'red')
 $('#lol').onclick=setup
 const last=localStorage.getItem('lastAuction')
 if(valid(last)){
  $('.home').insertAdjacentHTML('beforeend','<div><button id="resume" class="link">최근 방 다시 입장 · '+last+'</button></div>')
  $('#resume').onclick=()=>location.hash=last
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
function setup(){
 panel(`<h2>롤 경매 설정</h2>
 <form>
 <div class="row"><strong>참가자 10명 · 5 대 5</strong></div>
 <div class="fields">
 <label>팀당 포인트<input id="budget" type="number" min="1" max="1000000" value="1000" required></label>
 <label>최소 입찰 단위<input id="step" type="number" min="1" value="10" required></label></div>
 <div class="row" id="mode"><button type="button" id="fixed">라인 지정</button><button type="button" id="free">라인 비지정</button></div>
 <div class="row"><b id="summary" aria-live="polite"></b></div>
 <div id="roster">${lanes.map((lane,j)=>`<div class="pair"><b>${lane}</b>${[2*j,2*j+1].map(i=>`<div class="slot"><input required maxlength="16" autocomplete="off" id="player${i}"><button type="button" data-i="${i}" aria-pressed="false">☆</button></div>`).join('')}</div>`).join('')}</div>
 <button class="primary wide">경매방 만들기</button></form>
 <button id="back" class="link">돌아가기</button>`)
 const leaders=new Set([0,1])
 const inputs=Array.from(document.querySelectorAll('.slot input'))
 const stars=Array.from(document.querySelectorAll('.slot button'))
 let fixed=true
 function update(){
  let filled=0
  inputs.forEach((input,i)=>{
   const n=input.value.trim()
   if(n)filled++
   const selected=leaders.has(i)
   const star=stars[i]
   star.textContent=selected?'★':'☆'
   star.setAttribute('aria-pressed',String(selected))
   star.setAttribute('aria-label',(n||input.placeholder)+' 입찰자 선택')
  })
  $('#summary').textContent='참가자 '+filled+'/10 · ★ 입찰자 '+leaders.size+'/2'
 }
 function setMode(value){
  fixed=value
  $('#fixed').setAttribute('aria-pressed',String(fixed))
  $('#free').setAttribute('aria-pressed',String(!fixed))
  $('#roster').classList.toggle('free',!fixed)
  inputs.forEach((input,i)=>{
   input.placeholder='참가자 '+(i+1)
   input.setAttribute('aria-label',(fixed?lanes[Math.floor(i/2)]+' ':'')+input.placeholder)
  })
  update()
 }
 $('#fixed').onclick=()=>setMode(true)
 $('#free').onclick=()=>setMode(false)
 $('#roster').oninput=update
 stars.forEach((star,i)=>star.onclick=()=>{
  if(leaders.has(i))leaders.delete(i)
  else if(leaders.size===2)return toast('선택한 별을 해제한 뒤 다른 입찰자를 고르세요.')
  else leaders.add(i)
  update()
 })
 setMode(true)
 $('#back').onclick=home
 $('form').onsubmit=e=>{
  e.preventDefault()
  const names=inputs.map(input=>input.value.trim())
  if(names.some(n=>!n)||new Set(names).size!==10)return toast('서로 다른 이름 10개를 입력하세요.')
  if(leaders.size!==2)return toast('별을 눌러 입찰자 2명을 선택하세요.')
  const budget=+$('#budget').value,step=+$('#step').value
  if(step>budget)return toast('입찰 단위가 예산보다 커요.')
  state=createLolRoom(names,[...leaders],budget,step,fixed)
  code=Array.from(crypto.getRandomValues(new Uint8Array(8)),n=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[n%32]).join('')
  connect(state)
 }
}
let lastOffer,lockedUntil=0
let clockTick,retryAt=0
function updateCountdown(){
 const clock=$('#countdown')
 if(!clock)return
 const ms=remaining(state,serverNow())
 if(ms===null)return
 const seconds=Math.ceil(ms/1000)
 clock.classList.toggle('urgent',seconds<=3)
 clock.querySelector('progress').value=ms
 clock.querySelector('strong').textContent=ms?'자동 낙찰까지 '+seconds+'초':
  !connected?'재연결 대기 중':current.presence?.[current.host]?'입찰 마감 · 자동 낙찰 중':'입찰 마감 · 방장 재접속 대기 중'
 if($('#offerForm'))$('#offerForm').hidden=!ms
 if(!ms&&host&&connected&&!busy&&Date.now()>=retryAt){
  retryAt=Date.now()+1000
  act({type:'expire'})
 }
}
function render(){
 clearInterval(clockTick)
 const previous=$('#amount'),focused=previous&&document.activeElement===previous
 const s=state,name=i=>(s.fixedLanes?'['+lanes[Math.floor(i/2)]+'] ':'')+escapeText(s.names[i]),team=s.teams.find(t=>t.id===me)
 const leader=i=>s.teams.some(t=>t.id===i)
 const ready=s.phase==='ready',live=s.phase==='live',target=s.queue[0]
 const viewKey='spectator-'+code
 const watching=me===null&&sessionStorage.getItem(viewKey)==='yes'
 let html='<h2>'+(ready?'경매 대기실':live?'팀원 경매':'최종 팀 구성')+'</h2>'
 html+='<div class="row"><b>'+code+'</b><button id="copy">링크 복사</button></div><small>'+(host?'방장 · ':'')+(me===null?(watching||!ready?'관전 중':'선택 대기'):name(me))+' · 접속 '+s.online.length+'/'+s.names.length+'명</small>'
 if(ready||me===null&&live&&!watching){
  html+='<h3 style="margin-top:18px">'+(me===null&&!watching?'이름 또는 관전자를 선택하세요':'참가자')+'</h3><div class="grid">'+s.names.map((n,i)=>'<button data-pick="'+i+'" '+(me!==null||s.taken.includes(i)?'disabled':'')+' class="'+(s.online.includes(i)?'selected':'')+'">'+(leader(i)?'★ ':'')+name(i)+(s.online.includes(i)?' ✓':s.taken.includes(i)?' (부재)':'')+'</button>').join('')+'</div>'
  html+='<button id="watch" class="wide '+(watching?'selected':'')+'" style="margin:0 0 16px;font-size:18px" aria-pressed="'+watching+'">관전자'+(watching?' ✓':'')+'</button>'
  html+='<small>★ 입찰자(팀장) · ✓ 접속 중 · 입찰 단위 '+s.step+'P</small>'
 }
 if(ready){
  html+='<p>팀당 '+s.teams[0].money+'P · '+s.names.length/s.teams.length+'인 팀</p>'
  if(me!==null)html+='<button class="link" id="unpick">이름 다시 선택</button>'
  if(host)html+='<button class="primary wide" id="start" '+(s.teams.every(t=>s.online.includes(t.id))?'>경매 시작':'disabled>팀장 전원 접속 후 시작')+'</button>'
  else html+='<p>방장이 시작할 때까지 기다려 주세요.</p>'
 }else{
  if(live){
   const order=auctionOrder(s),completed=s.log.filter(l=>!l.automatic).length
   html+='<div class="info">경매 대상 · '+(completed+1)+' / '+(order.length+completed)+'<div class="big">'+name(target)+'</div>'+(s.winner===null?'첫 입찰 대기 중':name(s.winner)+' 팀 · '+s.price+'P')+'</div>'
   if(s.fixedLanes&&s.queue.includes(target^1))html+='<p><small>'+name(target^1)+' → 상대 팀 자동 배정 · 0P</small></p>'
   if(team&&eligible(s,team)&&s.winner!==me){
    const amt=s.price+s.step
    html+=amt>team.money?'<p>잔액이 부족해 입찰할 수 없어요.</p>':
     '<form id="offerForm" novalidate><small>최소 '+amt+'P · '+s.step+'P 단위 · 잔액 '+team.money+'P</small><div class="row"><input id="amount" data-player="'+target+'" type="number" inputmode="numeric" aria-label="입찰 금액" placeholder="입찰 금액 (P)" min="'+amt+'" max="'+team.money+'" step="'+s.step+'" required><button class="primary" id="bid">입찰</button></div></form>'
   }
   if(host&&s.winner===null)html+='<button class="wide" id="settle">무입찰 배정</button>'
   html+='<p><small>다음 순서 · '+(order.slice(1).map(name).join(' → ')||'마지막 경매')+'</small></p>'
  }
  html+='<div class="grid">'+s.teams.map(t=>'<div class="team"><b>★ '+name(t.id)+'</b><br>'+t.money+'P 남음<br>'+t.members.slice(1).map(name).join(', ')+'</div>').join('')+'</div>'
  if(s.log.length)html+='<h3>낙찰 및 배정 기록</h3>'+s.log.map(l=>'<p>'+name(l.player)+' → '+name(l.id)+' 팀 · '+l.price+'P'+(l.automatic?' (자동 배정)':'')+'</p>').join('')
 }
 if(host&&s.phase!=='done'&&s.taken.some(i=>!s.online.includes(i)))html+='<button class="link" id="release">자리를 비운 참가자 선택 해제</button>'
 panel(html+'<button class="link" id="leave">나가기</button>')
 if($('#watch'))$('#watch').onclick=()=>{
  if(busy)return
  if(watching)sessionStorage.removeItem(viewKey)
  else sessionStorage.setItem(viewKey,'yes')
  if(me!==null)act({type:'unpick'})
  else render()
 }
 if($('#unpick'))$('#unpick').onclick=()=>act({type:'unpick'})
 $('#leave').onclick=leave
 $('#copy').onclick=async()=>{
  try{await navigator.clipboard.writeText(location.href);toast('초대 링크를 복사했어요!')}
  catch{prompt('링크를 복사하세요.',location.href)}
 }
 document.querySelectorAll('[data-pick]').forEach(b=>b.onclick=()=>{
  sessionStorage.removeItem(viewKey)
  act({type:'pick',i:+b.dataset.pick})
 })
 if($('#start'))$('#start').onclick=()=>act({type:'start'})
 if($('#release'))$('#release').onclick=()=>act({type:'release'})
 if(live&&lastOffer!==target+'-'+s.price){
  lastOffer=target+'-'+s.price
  lockedUntil=performance.now()+400
 }
 for(const button of document.querySelectorAll('#bid:enabled,#settle')){
  button.disabled=true
  setTimeout(()=>button.disabled=false,Math.max(0,lockedUntil-performance.now()))
 }
 if($('#offerForm')){
  const input=$('#amount')
  if(previous?.dataset.player===String(target)){
   input.value=previous.value
   if(focused)input.focus({preventScroll:true})
  }
  $('#offerForm').onsubmit=e=>{
   e.preventDefault()
   const amount=input.valueAsNumber
   if(!Number.isSafeInteger(amount)||amount<s.price+s.step||amount%s.step)return toast((s.price+s.step)+'P 이상, '+s.step+'P 단위로 입력하세요.')
   if(amount>team.money)return toast('남은 포인트를 초과했어요.')
   act({type:'bid',target,amount})
  }
 }
 if($('#settle'))$('#settle').onclick=()=>{
  if(confirm('입찰 없이 0P로 배정할까요?'))act({type:'pass'})
 }
 if(live&&s.winner!==null){
  $('.info').insertAdjacentHTML('beforeend','<div id="countdown"><strong></strong><progress aria-label="낙찰까지 남은 시간" max="'+bidWindow+'"></progress></div>')
  clockTick=setInterval(updateCountdown,100)
  updateCountdown()
 }
}
if(valid(code))connect()
else home()
