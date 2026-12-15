let resultKey='',resultTimeout
const points=n=>n.toLocaleString('ko-KR')
function collectResults(s){
 const blue=s.fixedLanes?current.blueTeam:0
 const sales=new Map(s.log.filter(row=>!row.deferred).map(row=>[row.player,row.price]))
 const teams=[blue,1-blue].map((index,i)=>{
  const t=s.teams[index],ids=t.members.slice()
  if(s.fixedLanes)ids.sort((a,b)=>laneOf(a)-laneOf(b))
  const players=ids.map(id=>({
   id,name:s.names[id],role:s.fixedLanes?lanes[laneOf(id)]:'',
   captain:id===t.id,price:sales.get(id)??0
  }))
  return {label:i?'레드팀':'블루팀',players,left:t.money,spent:players.reduce((sum,p)=>sum+p.price,0)}
 })
 const players=teams.flatMap(t=>t.players)
 const high=Math.max(...players.map(p=>p.price))
 return {mode:s.fixedLanes?'리그 오브 레전드':matchLabel(s),teams,high,
  stars:players.filter(p=>high>0&&p.price===high).map(p=>p.name)}
}
function discordResults(result){
 // Keep nicknames literal, including mentions and Markdown characters.
 const safe=name=>name.replaceAll('`','ˋ').replaceAll('@','@\u200b').replace(/[\r\n]/g,' ')
 const lines=['🏆 **내전 경매 결과 · '+result.mode+'**']
 result.teams.forEach((team,i)=>{
  lines.push('',(i?'🔴':'🔵')+' **'+team.label+'**  ·  사용 '+points(team.spent)+'  /  잔액 '+points(team.left))
  for(const p of team.players){
   const tag=p.captain?'★ 팀장':p.price?points(p.price)+' 금화':'무료 (0)'
   lines.push((p.role?'['+p.role+'] ':'')+'`'+safe(p.name)+'` · '+tag)
  }
 })
 if(result.high)lines.push('','👑 **최고가** '+result.stars.map(n=>'`'+safe(n)+'`').join(', ')+' · '+points(result.high)+' 금화')
 return lines.join('\n')
}
function bindResults(s){
 const box=$('#results'),open=$('#seeResults')
 if(!open){
  clearTimeout(resultTimeout)
  resultKey=''
  if(box.open)box.close()
  return
 }
 const show=()=>{if(!box.open)box.showModal()}
 open.onclick=show
 const key=code+'-'+current.blueTeam
 if(resultKey===key)return
 resultKey=key
 const result=collectResults(s)
 const row=p=>`<div class="scoreRow ${p.price&&p.price===result.high?'topSale':''}">
   ${portrait(p.id)}<div class="scoreName">${p.role?'<small>'+p.role+'</small>':''}<b>${escapeText(p.name)}</b></div>
   ${p.captain?'<strong class="leaderTag">★ 팀장</strong>':p.price?gold(p.price):'<span class="freeTag">무료 '+gold(0)+'</span>'}
  </div>`
 const teams=result.teams.map(t=>`<section class="scoreTeam">
   <h3>${t.label}</h3>
   <div class="balances"><span>사용 ${gold(t.spent)}</span><span>잔액 ${gold(t.left)}</span></div>
   ${t.players.map(row).join('')}
  </section>`).join('')
 box.innerHTML=`<button class="resultClose" aria-label="결과 닫기" autofocus>×</button>
  <small>${result.mode}</small><h2 id="resultTitle">최종 경매 결과</h2>
  ${result.high?'<div class="record"><strong>♛ 최고가</strong> '+result.stars.map(escapeText).join(' · ')+' '+gold(result.high)+'</div>':''}
  <div class="scoreTeams">${teams}</div>
  <article id="auctionNews" aria-live="polite"></article>
  <div class="resultActions"><button id="copyScore">디스코드용 복사</button><button class="primary" id="saveScore">이미지 저장</button></div>
  <div id="scoreNotice" role="status"></div>`
 box.querySelector('.resultClose').onclick=()=>box.close()
 const notice=$('#scoreNotice')
 $('#copyScore').onclick=async()=>{
  const text=discordResults(result)
  try{
   await navigator.clipboard.writeText(text)
   notice.textContent='복사했어요! 디스코드에 붙여넣으세요.'
  }catch{
   const field=document.createElement('textarea')
   field.value=text
   field.readOnly=true
   field.setAttribute('aria-label','디스코드용 결과')
   notice.replaceChildren(field)
   field.focus()
   field.select()
  }
 }
 $('#saveScore').onclick=async event=>{
  const button=event.currentTarget
  button.disabled=true
  try{
   const url=URL.createObjectURL(await resultImage(result))
   const a=document.createElement('a')
   a.href=url
   a.download='내전경매-'+result.mode+'.png'
   box.append(a)
   a.click()
   a.remove()
   setTimeout(()=>URL.revokeObjectURL(url),60000)
   notice.textContent='PNG 다운로드를 요청했어요.'
  }catch{notice.textContent='이미지를 저장하지 못했어요. 다시 시도하세요.'}
  finally{button.disabled=false}
 }
 // Let the last card movement or side selection finish before opening.
 resultTimeout=setTimeout(()=>{if(resultKey===key&&$('#seeResults'))show()},$('.saleFlash')?saleDuration:900)
}

async function resultImage(result){
 await document.fonts.ready
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
 const ink='#202245',height=324+result.teams[0].players.length*80
 canvas.width=2400
 canvas.height=height*2
 ctx.scale(2,2)
 ctx.textBaseline='middle'
 function rect(x,y,w,h,color,r=0){
  ctx.fillStyle=color
  ctx.beginPath()
  ctx.roundRect(x,y,w,h,r)
  ctx.fill()
 }
 function text(value,x,y,size,color=ink,align='left',width=1100){
  ctx.font='bold '+size+'px pixel, sans-serif'
  ctx.fillStyle=color
  ctx.textAlign=align
  ctx.fillText(value,x,y,width)
 }
 function sprite(svg,x,y,size,unit){
  const node=document.createElement('template')
  node.innerHTML=svg
  const el=node.content.firstElementChild
  ctx.save()
  ctx.translate(x,y)
  ctx.scale(size/unit,size/unit)
  for(const path of el.querySelectorAll('path')){
   const shape=new Path2D(path.getAttribute('d'))
   const color=path.getAttribute('fill')
   ctx.fillStyle=color==='currentColor'?el.style.color:color
   ctx.fill(shape)
   if(path.hasAttribute('stroke')){
    ctx.strokeStyle=path.getAttribute('stroke')
    ctx.lineWidth=Number(path.getAttribute('stroke-width'))
    ctx.stroke(shape)
   }
  }
  ctx.restore()
 }
 const sky=ctx.createLinearGradient(0,0,0,height)
 sky.addColorStop(0,'#7acbff')
 sky.addColorStop(1,'#e1f9ff')
 rect(0,0,1200,height,sky)
 rect(20,20,1160,height-40,ink,26)
 rect(26,26,1148,height-58,'#fff8df',20)
 text(result.mode,600,56,20,'#505578','center')
 text('최종 경매 결과',600,103,42,ink,'center')
 result.teams.forEach((team,i)=>{
  const x=44+i*564,color=i?'#b52c4b':'#2454ad',tint=i?'#ffe1dd':'#d9f1ff'
  rect(x,146,548,84+team.players.length*80,ink,14)
  rect(x+4,150,540,77,color,10)
  text(team.label,x+20,188,30,'white')
  text('사용 '+points(team.spent),x+348,188,22,'#fff6ae','right',185)
  text('잔액 '+points(team.left),x+528,188,22,'white','right',170)
  team.players.forEach((p,j)=>{
   const y=226+j*80
   rect(x+4,y,540,80,p.price&&p.price===result.high?'#fff0ac':j%2?tint:'#fffefa')
   sprite(portrait(p.id),x+15,y+16,48,24)
   if(p.role)text(p.role,x+78,y+20,17,color)
   text(p.name,x+78,y+(p.role?51:40),25,ink,'left',308)
   if(p.captain)text('★ 팀장',x+526,y+40,22,color,'right')
   else{
    const price=p.price?points(p.price):'무료 0'
    text(price,x+526,y+40,22,ink,'right',105)
    sprite(coin,x+495-Math.min(ctx.measureText(price).width,105),y+28,24,20)
   }
  })
 })
 text(result.high?'최고가  '+result.stars.join(' · ')+'   '+points(result.high)+' 금화':'전원 무료 배정',600,height-60,22,ink,'center',1080)
 return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('png')),'image/png'))
}
