const voices=['tc_60228e8775ecc9e7ab8ef334','tc_66f4ecd1e386a91199bb0bf1']
async function speak(key,role,text,emotion='normal',request=fetch){
 if(!voices[role]||typeof text!=='string'||!text.trim()||text.length>48)throw Error('Invalid script')
 const res=await request('https://api.typecast.ai/v1/text-to-speech',{
  method:'POST',headers:{'X-API-KEY':key,'Content-Type':'application/json'},redirect:'error',
  signal:AbortSignal.timeout(12000),
  body:JSON.stringify({voice_id:voices[role],text,model:'ssfm-v31',language:'kor',
   prompt:{emotion_type:'preset',emotion_preset:emotion,emotion_intensity:1},
   output:{audio_format:'mp3',audio_tempo:role?1.05:1.1}})
 })
 if(!res.ok)throw Error('Typecast HTTP '+res.status)
 const bytes=Buffer.from(await res.arrayBuffer())
 if(bytes.length<200||bytes.length>320000||(bytes.toString('ascii',0,3)!=='ID3'&&bytes[0]!==255))throw Error('Invalid MP3')
 return bytes
}
module.exports={speak}
