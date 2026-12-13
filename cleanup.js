// A lease is a random ID. Only closed rooms resolve to a cleanup target.
// Firebase rechecks that presence is empty on every path of the atomic delete.
async function purgeClosedRoom(code,lease,base=firebaseConfig.databaseURL){
 if(!/^[A-Z2-9]{8}$/.test(code)||!/^[-_A-Za-z0-9]{20}$/.test(lease))return false
 const changes={}
 for(const path of ['rooms/'+code,'hands/'+code,'ballots/'+code,'leases/'+lease,'targets/'+lease])changes[path]=null
 const response=await fetch(new URL('/.json?print=silent',base),{
  method:'PATCH',body:JSON.stringify(changes),headers:{'Content-Type':'application/json'}
 })
 return response.ok
}
async function checkLastRoom(code,lease,button){
 if(!/^[-_A-Za-z0-9]{20}$/.test(lease))return
 try{
  const read=path=>fetch(new URL(path+'.json',firebaseConfig.databaseURL),{cache:'no-store'})
  const status=await read('/leases/'+lease)
  if(!status.ok)return
  if(await status.json()){
   const target=await read('/targets/'+lease)
   if(!target.ok||await target.json()!==code)return
   await purgeClosedRoom(code,lease)
  }
  button.remove()
  if(localStorage.getItem('lastAuction')===code&&localStorage.getItem('lastLease')===lease){
   localStorage.removeItem('lastAuction')
   localStorage.removeItem('lastLease')
  }
 }catch{ /* Keep the shortcut when offline. */ }
}
if(typeof module!=='undefined')module.exports=purgeClosedRoom
