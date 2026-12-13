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
const rules='팀장이 포인트로 입찰하고 방장이 낙찰을 확정해요. 정원이 찬 팀은 입찰할 수 없어요. 입찰이 없으면 인원이 가장 적은 팀에 0P로 배정해요. 동률이면 추첨해요.'
$('#help').onclick=()=>modal('<h2>경매 방법</h2><p class="left">① 롤 방을 만들고 참가자와 팀장을 정하세요.<br>② 초대 링크를 공유하고 각자 이름을 골라요. 방장도 참여할 수 있어요.<br>③ '+rules+'</p><p>같은 브라우저로 재접속하면 이전 자리를 복구해요. 방장이 돌아오면 낙찰을 진행할 수 있어요.</p>')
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
 <form><div class="fields"><label>참가 인원<select id="count">${[4,6,8,9,10,12,14,15,16,18,20].map(n=>'<option '+(n===10?'selected':'')+' value="'+n+'">'+n+'명</option>').join('')}</select></label>
 <label>팀당 포인트<input id="budget" type="number" min="1" max="1000000" value="1000" required></label>
 <label>입찰 단위<input id="step" type="number" min="1" value="10" required></label>
 <label>경매 순서<select id="order"><option>무작위</option><option>입력 순서</option></select></label></div>
 <label>참가자 이름 <small>쉼표 또는 줄바꿈으로 구분</small>
 <textarea id="names" rows="3" maxlength="800" placeholder="민수, 지우, 하늘, 보라, ..." required></textarea></label>
 <div class="row"><b>입찰할 팀장 선택</b><small id="summary"></small></div><div id="leaders" class="grid"></div>
 <small class="left">${rules}</small><button class="primary wide">경매방 만들기</button></form>
 <button id="back" class="link">돌아가기</button>`)
 let leaders=[0,1],names=[]
 function update(){
  const count=+$('#count').value
  names=$('#names').value.split(/[,\n]/).map(n=>n.trim()).filter(Boolean)
  leaders=leaders.filter(i=>i<count)
  $('#summary').textContent=names.length+'/'+count+'명 · 팀장 '+leaders.length+'명'
  $('#leaders').innerHTML=names.slice(0,count).map((n,i)=>'<button type="button" class="'+(leaders.includes(i)?'selected':'')+'" data-i="'+i+'">'+(leaders.includes(i)?'★ ':'')+escapeText(n)+'</button>').join('')
 }
 $('#leaders').onclick=e=>{
  if(!e.target.dataset.i)return
  let i=+e.target.dataset.i
  if(leaders.includes(i))leaders=leaders.filter(v=>v!==i)
  else leaders.push(i)
  update()
 }
 $('#names').oninput=$('#count').onchange=update;update()
 $('#back').onclick=home
 $('form').onsubmit=e=>{
  e.preventDefault()
  if(names.length!==+$('#count').value)return toast('설정한 인원만큼 이름을 입력해 주세요.')
  if(names.some(n=>n.length>16)||new Set(names).size!==names.length)return toast('이름은 중복 없이 16자 이내로 입력하세요.')
  if(leaders.length<2||names.length%leaders.length||leaders.length===names.length)return toast('팀당 인원이 같도록 팀장을 2명 이상 선택하세요.')
  const budget=+$('#budget').value,step=+$('#step').value
  if(step>budget)return toast('입찰 단위가 예산보다 커요.')
  state=createRoom(names,leaders,budget,step,!$('#order').selectedIndex)
  code=Array.from(crypto.getRandomValues(new Uint8Array(8)),n=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[n%32]).join('')
  connect(state)
 }
}
let lastOffer,lockedUntil=0
function render(){
 const s=state,name=i=>escapeText(s.names[i]),team=s.teams.find(t=>t.id===me)
 const leader=i=>s.teams.some(t=>t.id===i)
 const ready=s.phase==='ready',live=s.phase==='live',target=s.queue[0]
 let html='<h2>'+(ready?'경매 대기실':live?'팀원 경매':'최종 팀 구성')+'</h2>'
 html+='<div class="row"><b>'+code+'</b><button id="copy">링크 복사</button></div><small>'+(host?'방장 · ':'')+(me===null?'관전 중':name(me))+' · 접속 '+s.online.length+'/'+s.names.length+'명</small>'
 if(ready||me===null&&live){
  html+='<h3 style="margin-top:18px">'+(me===null?'내 이름을 선택하세요':'참가자')+'</h3><div class="grid">'+s.names.map((n,i)=>'<button data-pick="'+i+'" '+(me!==null||s.taken.includes(i)?'disabled':'')+' class="'+(s.online.includes(i)?'selected':'')+'">'+(leader(i)?'★ ':'')+name(i)+(s.online.includes(i)?' ✓':s.taken.includes(i)?' (부재)':'')+'</button>').join('')+'</div>'
  html+='<small>★ 팀장 · ✓ 접속 중 · 입찰 단위 '+s.step+'P</small>'
 }
 if(ready){
  html+='<p>팀당 '+s.teams[0].money+'P · '+s.names.length/s.teams.length+'인 팀</p>'
  if(me!==null)html+='<button class="link" id="unpick">이름 다시 선택</button>'
  if(host)html+='<small>이 브라우저에서 초대 링크로 다시 들어오면 방장 권한이 유지돼요.</small><button class="primary wide" id="start" '+(s.teams.every(t=>s.online.includes(t.id))?'>경매 시작':'disabled>팀장 전원 접속 후 시작')+'</button>'
  else html+='<p>방장이 시작할 때까지 기다려 주세요.</p>'
 }else{
  if(live){
   html+='<div class="info">경매 대상 · '+(s.log.length+1)+' / '+(s.queue.length+s.log.length)+'<div class="big">'+name(target)+'</div>'+(s.winner===null?'첫 입찰 대기 중':name(s.winner)+' 팀 · '+s.price+'P')+'</div>'
   if(team&&eligible(s,team)&&s.winner!==me){
    const amt=s.price+s.step
    html+='<div class="row"><button id="bid" class="primary" '+(amt>team.money?'disabled':'')+'>'+amt+'P 입찰</button><button id="more" '+(amt+4*s.step>team.money?'disabled':'')+'>'+(amt+4*s.step)+'P 입찰</button></div>'
   }
   if(host)html+='<button class="wide" id="settle">'+(s.winner===null?'무입찰 배정':'낙찰 확정')+'</button>'
   html+='<p><small>다음 순서 · '+(s.queue.slice(1).map(name).join(' → ')||'마지막 경매')+'</small></p>'
  }
  html+='<div class="grid">'+s.teams.map(t=>'<div class="team"><b>★ '+name(t.id)+'</b><br>'+t.money+'P 남음<br>'+t.members.slice(1).map(name).join(', ')+'</div>').join('')+'</div>'
  if(s.log.length)html+='<h3>낙찰 기록</h3>'+s.log.map(l=>'<p>'+name(l.player)+' → '+name(l.id)+' 팀 · '+l.price+'P</p>').join('')
 }
 if(host&&s.phase!=='done'&&s.taken.some(i=>!s.online.includes(i)))html+='<button class="link" id="release">자리를 비운 참가자 선택 해제</button>'
 panel(html+'<button class="link" id="leave">나가기</button>')
 if($('#unpick'))$('#unpick').onclick=()=>act({type:'unpick'})
 $('#leave').onclick=leave
 $('#copy').onclick=async()=>{
  try{await navigator.clipboard.writeText(location.href);toast('초대 링크를 복사했어요!')}
  catch{prompt('링크를 복사하세요.',location.href)}
 }
 document.querySelectorAll('[data-pick]').forEach(b=>b.onclick=()=>act({type:'pick',i:+b.dataset.pick}))
 if($('#start'))$('#start').onclick=()=>act({type:'start'})
 if($('#release'))$('#release').onclick=()=>act({type:'release'})
 if(live&&lastOffer!==target+'-'+s.price){
  lastOffer=target+'-'+s.price
  lockedUntil=performance.now()+400
 }
 for(const button of document.querySelectorAll('#bid:enabled,#more:enabled,#settle')){
  button.disabled=true
  setTimeout(()=>button.disabled=false,Math.max(0,lockedUntil-performance.now()))
 }
 if($('#bid'))for(const [sel,n] of [['#bid',1],['#more',5]]){
  const amount=s.price+s.step*n
  $(sel).onclick=()=>act({type:'bid',target,amount})
 }
 if($('#settle'))$('#settle').onclick=()=>{
  if(s.winner===null&&!confirm('입찰 없이 0P로 배정할까요?'))return
  act({type:'settle'})
 }
}
if(valid(code))connect()
else home()
