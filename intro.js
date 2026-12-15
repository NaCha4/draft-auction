// The opening shares the room clock. Presence updates must not restart the scene.
function showIntro(s){
 if(!$('#opening')){
  main.innerHTML=`<section id="opening" class="shuffle">
   <div class="introSky" aria-hidden="true"></div>
   <div class="introBody">
    <h2>${matchLabel(s)} 랜덤 경매</h2>
    <div class="introMatch" aria-live="polite"></div>
    <div class="introPool" style="--count:${s.queue.length}">${s.queue.map((id,i)=>`<span style="--i:${i}">${portrait(id)}<b>${escapeText(s.names[id])}</b></span>`).join('')}</div>
    <div class="introLine"><div></div></div>
    <div class="introStatus"></div>
   </div>
   <button class="link" id="leave">나가기</button>
  </section>`
  $('#leave').onclick=leave
  setScene('opening')
 }
 function tick(){
  const left=introLeft(s,serverNow()),finale=left<=800
  const stage=finale?'start':'captains'
  const match=$('.introMatch')
  if(!match)return
  if(match.dataset.stage!==String(stage)){
   match.dataset.stage=stage
   if(finale){
    match.innerHTML='<strong class="introCall">경매 시작!</strong>'
    chime([523,659,784,1047],.08)
   }else{
    const pair=s.teams.map(t=>t.id)
    const player=id=>`<div class="introPlayer">${portrait(id)}
     <strong>${s.teams.some(t=>t.id===id)?'<i>★</i> ':''}${escapeText(s.names[id])}</strong></div>`
    match.innerHTML=`<div class="introPair">${player(pair[0])}
     <div class="introVersus"><span>팀장</span><b>VS</b></div>
     ${player(pair[1])}</div>`
    chime([196,294],.08,'sine')
   }
  }
  $('.introLine div').style.transform='scaleX('+(1-left/introDuration)+')'
  $('.introStatus').textContent=left?'경매 시작까지 '+Math.ceil(left/1000)+'초':
   !connected?'재연결 중':!current.presence?.[current.host]?'방장 재접속 대기 중':'경매 준비 중'
  if(left||!host||!connected||busy||Date.now()<retryAt)return
  retryAt=Date.now()+1500
  if(s.teams.every(t=>s.online.includes(t.id)))act({type:'start'})
  else{
   toast('입찰자가 접속을 끊어 대기실로 돌아갑니다.')
   act({type:'cancelIntro'})
  }
 }
 clockTick=setInterval(tick,100)
 tick()
}

function showLaneIntro(s){
 const lane=laneOf(s.queue[0])
 const vsAt=laneVsStartsAt(s)
 const selling=serverNow()<vsAt&&vsAt>s.choiceAt
 if(selling){
  if($('#laneAward')?.dataset.lane!==String(lane)){
   const banner=saleBanner(s)
   if(banner){
    banner.classList.add('laneSale')
    main.innerHTML=`<section id="laneAward" data-lane="${lane}"></section>`
    $('#laneAward').append(banner)
    setScene('sale')
   }
  }
 }else if($('#laneVs')?.dataset.lane!==String(lane)){
  if(demo)$('#demoLabel').textContent=lanes[lane]+' 데모'
  const player=id=>`<div class="vsTeam">${portrait(id)}<strong>${escapeText(s.names[id])}</strong></div>`
  main.innerHTML=`<section id="laneVs" data-lane="${lane}" role="dialog" aria-modal="true" aria-label="${lanes[lane]} 선수 소개">
   <span class="laneCall"><small>이번 라인</small><strong>${roleGlyph(lane)} ${lanes[lane]}</strong></span>
   ${player(s.queue[0])}<b class="vsMark">VS</b>${player(s.choice)}
  </section>`
  setScene('matchup')
  chime([196,294,392],.06)
 }
 const next=selling?vsAt:choiceOpensAt(s)
 clockTick=setInterval(()=>{
  if(serverNow()>=next)render()
 },50)
}
