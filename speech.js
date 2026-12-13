const speechForm=document.querySelector('#speechForm')
const speechInput=document.querySelector('#speechText')
let bubbleTimer,speechTurn='',sendingSpeech=false
function hideSpeech(){
 clearTimeout(bubbleTimer)
 document.querySelector('.speechBubble')?.remove()
 speechForm.hidden=true
 speechInput.value=''
 speechTurn=''
}
function syncSpeech(s){
 const turn=s.queue[0]+'-'+s.log.length
 if(s.phase!=='live'||s.choice!=null||remaining(s,serverNow())===0)return hideSpeech()
 if(speechTurn!==turn)hideSpeech()
 speechTurn=turn
 speechForm.hidden=me!==s.queue[0]
 if(speechForm.hidden)speechInput.value=''
 showSpeech()
}
function showSpeech(){
 clearTimeout(bubbleTimer)
 const card=document.querySelector('[data-current]')
 const msg=current?.game.speech
 const left=msg?msg.at+5000-serverNow():0
 const prior=document.querySelector('.speechBubble')
 if(!speechTurn||!card||!msg||msg.target!==state.queue[0]||msg.turn!==state.log.length||left<=0){
  prior?.remove()
  return
 }
 const bubble=prior||document.createElement('div')
 bubble.className='speechBubble'
 bubble.setAttribute('role','status')
 if(!prior)card.append(bubble)
 if(bubble.textContent!==msg.text){
  bubble.textContent=msg.text
  if(!reducedMotion())bubble.animate?.([{scale:'.7',opacity:0},{scale:'1.06'},{scale:'1',opacity:1}],220)
 }
 bubbleTimer=setTimeout(()=>bubble.remove(),Math.min(5000,left))
}
speechForm.onsubmit=async event=>{
 event.preventDefault()
 const text=speechInput.value.trim()
 if(!text||sendingSpeech||speechForm.hidden||!speechTurn||me!==state.queue[0])return
 if(!connected)return toast('연결 후 다시 보내세요.')
 if(remaining(state,serverNow())===0)return hideSpeech()
 const turn=speechTurn
 const prior=current.game.speech
 if(prior&&serverNow()-prior.at<1000)return toast('잠시 후 다시 보내세요.')
 sendingSpeech=true
 speechInput.value=''
 try{
  await room.child('game/speech').set({target:me,turn:state.log.length,text,at:firebase.database.ServerValue.TIMESTAMP})
 }catch(e){
  if(turn===speechTurn){
   if(!speechInput.value)speechInput.value=text
   toast('전송하지 못했어요. 다시 시도하세요.')
  }
 }finally{sendingSpeech=false}
}
