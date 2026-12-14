const coin='<svg class="coin" viewBox="0 0 20 20" role="img" aria-label="금화" shape-rendering="crispEdges"><path fill="#663416" d="M6 0h8v2h3v2h2v3h1v7h-2v3h-3v2H5v-2H2v-3H0V6h2V4h2V2h2z"/><path fill="#e47b18" d="M5 4h10v2h3v7h-2v2h-2v2H6v-2H4v-2H2V6h3z"/><path fill="#ffd235" d="M6 2h8v2h2v2h2v5h-2v2h-2v2H6v-2H4v-2H2V6h2V4h2z"/><path fill="#fffab0" d="M6 2h8v2H6v2H4v5H2V6h2V4h2z"/><path fill="#b95b14" d="M9 5h3v2h2v4h-2v2H9v-2H7V7h2z"/><path fill="#fff388" d="M9 6h2v5H9z"/></svg>'
const gold=n=>'<span class="gold">'+coin+Number(n).toLocaleString('ko-KR')+'</span>'
const eye='<svg class="eye" aria-label="관전자" role="img" viewBox="0 0 24 16"><path fill="currentColor" fill-rule="evenodd" d="M0 6h3V3h4V1h10v2h4v3h3v4h-3v3h-4v2H7v-2H3v-3H0zM5 6v4h3v2h8v-2h3V6h-3V4H8v2zM10 5h4v6h-4z"/></svg>'
const rolePaths=[
 'M2 2h20l-5 5H7v10l-5 5zM11 11h10v10H11z',
 'M2 2l8 6 2 8 2-8 8-6-4 10 5-3-4 8-7 6-7-6-4-8 5 3z',
 'M2 2h12L2 14zm0 17L19 2h4v4L6 23H2zm9 4 12-12v12z',
 'M2 2h10v10H2zm20 0v20H2l5-5h10V7z',
 'M10 1h4v2h2v3h-2v2h-4V6H8V3h2zM10 10h4v9h-1v4h-2v-4h-1zM0 3h2v2h3v2h2v2h2v4H6v3H3v2H1v-5h2v-2H1V8H0zM24 3h-2v2h-3v2h-2v2h-2v4h3v3h3v2h2v-5h-2v-2h2V8h1z'
]
const roleGlyph=i=>'<svg viewBox="0 0 24 24" class="roleGlyph" aria-hidden="true"><path fill="currentColor" d="'+rolePaths[i]+'"/></svg>'
const laneOf=i=>Math.floor(i/2)
const matchLabel=s=>s.names.length/2+'대'+s.names.length/2
function captureCards(){
 const cards=new Map()
 for(const el of document.querySelectorAll('[data-card],[data-current],[data-candidate]')){
  cards.set(el.dataset.current??el.dataset.card??el.dataset.candidate,{box:el.getBoundingClientRect(),el})
 }
 return {cards,current:document.querySelector('[data-current]')?.dataset.current??document.querySelector('[data-candidate]')?.dataset.candidate}
}
function moveCards(before){
 const stage=document.querySelector('[data-current]')
 const id=stage?.dataset.current
 const source=stage&&document.querySelector('[data-card="'+id+'"]')
 const firstDraw=source&&!before.current&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&Element.prototype.animate
 const origin=source?.getBoundingClientRect()
 if(!firstDraw)source?.remove()
 if(matchMedia('(prefers-reduced-motion: reduce)').matches||!Element.prototype.animate)return
 function from(a,b){
  return 'translate('+(a.left-b.left+(a.width-b.width)/2)+'px,'+(a.top-b.top+(a.height-b.height)/2)+'px) scale('+(a.width/b.width)+','+(a.height/b.height)+')'
 }
 let delay=0
 const returned=before.current&&document.querySelector('[data-card="'+before.current+'"]')
 if(returned&&before.current!==id&&before.cards.get(before.current)?.el.hasAttribute('data-current')){
  returned.animate([{transform:from(before.cards.get(before.current).box,returned.getBoundingClientRect()),background:'#ffe088'},{transform:'none'}],{duration:440,easing:'ease-out'})
  delay=320
 }
 for(const slot of document.querySelectorAll('[data-assigned]')){
  const prior=before.cards.get(slot.dataset.assigned)
  if(!prior)continue
  const ghost=prior.el.cloneNode(true)
  ghost.querySelector('.speechBubble')?.remove()
  ghost.removeAttribute('data-current')
  ghost.removeAttribute('data-card')
  ghost.removeAttribute('data-candidate')
  ghost.setAttribute('aria-hidden','true')
  const a=prior.box
  Object.assign(ghost.style,{position:'fixed',left:a.left+'px',top:a.top+'px',width:a.width+'px',height:a.height+'px',zIndex:10,pointerEvents:'none'})
  document.body.append(ghost)
  ghost.animate([{transform:'none'},{transform:from(slot.getBoundingClientRect(),a),opacity:.15}],{duration:450,easing:'ease-in-out'}).onfinish=()=>ghost.remove()
  slot.animate([{opacity:.2},{opacity:1}],{delay:280,duration:260,fill:'backwards'})
  delay=460
 }
 for(const el of document.querySelectorAll('[data-candidate]')){
  const fromCard=before.cards.get(el.dataset.candidate)
  if(fromCard?.el.hasAttribute('data-candidate'))continue
  const start=fromCard?from(fromCard.box,el.getBoundingClientRect()):'translateY(-50px) scale(.7)'
  el.animate([{transform:start,opacity:.4},{transform:'none',opacity:1}],{delay,duration:450,fill:'backwards',easing:'ease-out'})
 }
 if(stage&&(before.current!==id||before.cards.get(id)?.el.hasAttribute('data-candidate'))){
  const start=before.cards.get(id)?.box||origin
  if(start){
   if(firstDraw){
    delay=350
    source.animate([{transform:'scale(1)'},{transform:'scale(1.12)',background:'#ffe088'}],{duration:delay}).onfinish=()=>source.remove()
   }
   stage.animate([{transform:from(start,stage.getBoundingClientRect())},{transform:'scale(1.06)',offset:.83},{transform:'none'}],{delay,duration:620,fill:'backwards',easing:'cubic-bezier(.22,.75,.3,1)'})
  }
 }
}
function portrait(i){
 const palette=['#5baafa','#ff8999','#51dbac','#efa54d','#ab86ff','#6dd9f6','#f28a60','#fdca42','#ef94dc','#95cf5b','#7181fb','#21babe']
 const plume=['M7 6V2h2V0h6v2h2v4','M4 7V0h2v2h2v3h8V2h2V0h2v7','M5 7V4h4V2h2V0h2v2h2v2h4v3','M3 7V1h2v2h3v2h8V3h3V1h2v6','M4 7V4h3V2h10v2h3v3','M4 7V2h3v2h3V0h4v4h3V2h3v5'][laneOf(i)]
 return `<svg class="portrait" viewBox="0 0 24 24" shape-rendering="crispEdges" aria-hidden="true" style="color:${palette[i]}">
 <path d="${plume}" stroke="#202245" stroke-width="2" fill="currentColor"/>
 <path fill="#1b1c40" d="M5 5h14v2h2v10h-2v2h2v3h-2v2h-6v-3h-2v3H5v-2H3v-3h2v-2H3V7h2z"/>
 <path fill="currentColor" d="M5 7h14v4H5zM5 11h2v5H5zm12 0h2v5h-2zM7 17h10v2H7zM4 19h4v2H4zm12 0h4v2h-4z"/>
 <path fill="#fff" d="M6 7h6v1H6zm2 5h2v3H8zm6 0h2v3h-2z"/>
 <path fill="#ffda56" d="M11 8h2v3h-2zm0 10h2v2h-2z"/></svg>`
}
function bidControls(s,team,host){
 let ui=''
 if(team&&eligible(s,team)&&s.winner!==me){
  const min=minimumBid(s)
  ui=min>team.money?'<small>잔액 부족</small>':
   `<form id="offerForm" novalidate><small>최소 ${gold(min)}</small>
    <div class="bidEntry"><label>${coin}<input id="amount" data-player="${s.queue[0]}" type="number" inputmode="numeric" aria-label="입찰 금액" placeholder="입찰 금액" min="${min}" max="${team.money}" step="1" required></label>
    <button class="primary" id="bid">입찰</button></div></form>`
 }
 if(host&&s.winner===null&&s.bidAt==null)ui+='<button class="link" id="settle">'+(s.fixedLanes?'무입찰 배정':'맨 뒤로')+'</button>'
 return ui
}
function firstBidSide(s){
 if(!s.fixedLanes||!s.quickBid||s.phase!=='live'||s.winner===null||s.price!==lanePrice)return -1
 // Votes use the original lane pair's first ID, even when the second player won the vote.
 const votes=current.voted?.['p'+(2*laneOf(s.queue[0]))]
 const side=s.teams.findIndex(t=>t.id===s.winner)
 return votes?.[0]&&votes[1]&&votes.last===1-side?side:-1
}
function laneArena(s,team,host,viewers){
 const live=s.phase==='live',target=s.queue[0],choosing=s.choice!=null
 const duel=s.fixedLanes&&!live,blue=duel?current.blueTeam??0:0
 const pending=s.queue.filter(i=>!choosing||(i!==target&&i!==s.choice))
 if(s.fixedLanes)pending.sort((a,b)=>a-b)
 const nick=i=>escapeText(s.names[i])
 const wing=(t,side)=>{
  const leading=s.winner===t.id
  const slots=Array.from({length:s.names.length/2},(_,j)=>{
   const member=s.fixedLanes?t.members.find(i=>laneOf(i)===j):t.members[j]
   const preview=member===undefined&&live&&s.winner!==null&&
    (s.fixedLanes?j===laneOf(target):leading&&j===t.members.length)
   const id=preview?(leading?target:target^1):member
   const occupied=id!==undefined
   return `<div class="position ${preview?'forecast':''} ${occupied?'filled':''}" ${member===undefined?'':'data-assigned="'+member+'"'}>
     <div class="role">${s.fixedLanes?roleGlyph(j)+lanes[j]:j===0?'팀장':j+1}</div>
     ${occupied?portrait(id):'<span class="empty">+</span>'}
     <span class="member">${occupied?(id===t.id?'★ ':'')+nick(id):'–'}${preview?'<small>배정 예정</small>':''}</span></div>`
  }).join('')
  return `<section class="wing ${side} ${leading?'leading':''}"><div class="captain">
   ${duel&&current.blueTeam!=null?'<strong>'+(side==='blue'?'블루':'레드')+'</strong>':''}
   <b>★ ${nick(t.id)}${team===t?' · 나':''}</b>
   <div>${gold(t.money)} <small>${t.members.length}/${s.names.length/2}</small></div></div>${slots}</section>`
 }
 const pool=pending.map(i=>`<div class="reserve" data-card="${i}">${portrait(i)}<span>${s.fixedLanes?'<small>'+lanes[laneOf(i)]+'</small>':''}${nick(i)}</span></div>`).join('')
 const side=s.teams.indexOf(team)
 const first=firstBidSide(s)
 const votes=choosing?votesFor(s):{}
 const picks=s.reveal?.picks
 const canPick=!picks&&side>=0&&!votes[side]
 const badges=i=>picks?s.teams.map((t,j)=>picks[j]===i?`<span class="pickBadge side${j}">★ ${nick(t.id)}</span>`:'').join(''):''
 const stage=choosing?`<section class="duel">
   <strong class="classTag">${roleGlyph(laneOf(target))} ${lanes[laneOf(target)]} · ${picks?'선택 결과':side<0?'선택 중':canPick?'선수 선택':'선택 완료'}</strong>
   <div class="candidates">${[target,s.choice].map(i=>`<button type="button" class="showcase" data-candidate="${i}" ${canPick?'':'disabled'}>
    <span class="sprite">${portrait(i)}</span><span class="fighter">${nick(i)}</span>${badges(i)}</button>`).join('')}</div>
   <div id="countdown"><strong></strong><progress aria-label="남은 시간" max="${picks?2000:bidWindow}"></progress></div>
   <small>${picks?(picks[0]===picks[1]?'경매 시작':'팀 배정'):'선택 '+(Number(!!votes[0])+Number(!!votes[1]))+'/2 · 미선택 시 랜덤'}</small>
   ${s.quickBid&&!picks?'<small style="display:block">같은 선수 선택 시 먼저 누른 팀이 '+gold(lanePrice)+' 자동 입찰</small>':''}
  </section>`:live?`<div class="info">
   <div class="showcase" data-current="${target}"><div class="sprite">${portrait(target)}</div>
    <div><strong class="classTag">${s.fixedLanes?roleGlyph(laneOf(target))+lanes[laneOf(target)]:matchLabel(s)} · ${isRetry(s)?'재경매':'경매 중'}</strong>
    <div class="fighter">${nick(target)}</div></div></div>
   <div class="price">${gold(s.price)}</div>
   ${first>=0?`<b class="buyer firstBuyer side${first}"><span>선착 입찰</span> ${first+1}팀 · ${nick(s.winner)}</b>`:
    `<b class="buyer">${s.winner===null?'입찰 대기':nick(s.winner)+' 팀'}</b>`}</div>
   ${bidControls(s,team,host)}`:
   duel?duelPanel(s,side):'<div class="finish"><span>★</span><b>팀 구성 완료</b></div>'
 return `<div class="arena ${isFinalDuel(s)?'neutral':''}">
  <div class="arenaBar"><b>${live?'대기 '+(pending.length-(choosing?0:1))+'명':isFinalDuel(s)?'진영 선택':'최종 팀 구성'}</b><span>${eye} ${viewers}</span></div>
  ${live&&pending.length?'<div class="pool">'+pool+'</div>':''}
  <div class="battle">${wing(s.teams[blue],'blue')}<div class="stage">${stage}</div>${wing(s.teams[1-blue],'red')}</div>
 </div>`
}
