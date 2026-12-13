const purge=require('../cleanup.js')
const base='https://auction-33f12-default-rtdb.asia-southeast1.firebasedatabase.app/'
async function read(path){
 const res=await fetch(base+path+'.json',{signal:AbortSignal.timeout(15000)})
 if(res.status===401||res.status===403)return null
 if(!res.ok)throw Error('Cleanup index HTTP '+res.status)
 return res.json()
}
async function run(){
 const ids=Object.keys(await read('leases')||{})
 let count=0
 while(ids.length){
  await Promise.all(ids.splice(0,6).map(async id=>{
   if(!/^[-_A-Za-z0-9]{20}$/.test(id))return
   const code=await read('targets/'+id)
   if(code&&await purge(code,id,base))count++
  }))
 }
 console.log('Closed rooms removed:',count)
}
run().catch(error=>{console.error(error.message);process.exitCode=1})
