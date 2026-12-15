const {onValueUpdated,onValueDeleted}=require('firebase-functions/v2/database')
const {defineSecret}=require('firebase-functions/params')
const {initializeApp}=require('firebase-admin/app')
const {getDatabase}=require('firebase-admin/database')
const {eventFor,generate}=require('./luna')
initializeApp()
const apiKey=defineSecret('OPENAI_API_KEY')
const options={ref:'/rooms/{code}',region:'asia-southeast1',maxInstances:3}
exports.auctionBroadcast=onValueUpdated({...options,secrets:[apiKey],timeoutSeconds:60},async event=>{
 const {before,after}=event.data
 const lease=after.child('lease').val()
 if(!lease||!after.hasChild('presence'))return
 const facts=eventFor(before.child('game').val(),after.child('game').val())
 if(!facts)return
 const db=getDatabase(),base=db.ref('broadcasts/'+event.params.code+'/'+lease)
 const news=facts.key==='news'
 if(!news&&Date.now()-Date.parse(event.time)>10000)return
 // One pack, one high-bid reaction and one article, even with concurrent events.
 const slot=news?'news':facts.key==='pack'?'pack':'highlight'
 const claim=await base.child('claims').transaction(old=>{
  if(old?.[slot])return
  return {...old,[slot]:facts.key}
 })
 if(!claim.committed)return
 try{
  const day=new Date().toISOString().slice(0,10)
  const quota=await db.ref('broadcastUsage/'+day).transaction(n=>(n||0)<300?(n||0)+1:undefined)
  if(!quota.committed)return
  const content=await generate(facts,apiKey.value())
  // Claims are unique. Write only this event so concurrent results cannot overwrite it.
  if((await after.ref.child('lease').get()).val()===lease){
   await base.child('feed/'+facts.key).set(content)
  }
 }catch(error){
  console.warn('Broadcast unavailable',error.message?.match(/^OpenAI HTTP \d+$/)?.[0]||error.name)
 }finally{
  if((await after.ref.child('lease').get()).val()!==lease)await base.remove()
 }
})
exports.clearAuctionBroadcast=onValueDeleted(options,async event=>{
 const lease=event.data.child('lease').val()
 if(lease)await getDatabase().ref('broadcasts/'+event.params.code+'/'+lease).remove()
})
