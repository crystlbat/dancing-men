// Only the public read endpoint belongs in the website.
async function liveScore(id){
 const config=await fetch('glyph-cloud.json',{cache:'no-store',signal:AbortSignal.timeout(5000)})
 if(!config.ok)throw Error()
 const {endpoint}=await config.json()
 if(endpoint!=='/.netlify/functions/glyph'&&!endpoint?.startsWith('https://'))throw Error()
 const get=async query=>{
  const response=await fetch(endpoint+query,{cache:'no-store',signal:AbortSignal.timeout(15000)})
  if(!response.ok)throw Error()
  return response.json()
 }
 if(!id)return get('')
 const query='?id='+id,meta=await get(query)
 if(meta.id!==id||!Number.isInteger(meta.count)||meta.count<1||meta.count>128)throw Error()
 const chunks=[]
 for(let i=0;i<meta.count;i++){
  const {data}=await get(query+'&part='+i)
  chunks.push(Uint8Array.from(atob(data),c=>c.charCodeAt(0)))
 }
 const blob=new Blob(chunks,{type:'text/plain'})
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer())),b=>b.toString(16).padStart(2,'0')).join('')
 if(hash!==meta.version)throw Error()
 return blob
}

async function glyphCloud(id){
 try{return await liveScore(id)}catch{
  const res=await fetch('performances.json',{cache:'no-store',signal:AbortSignal.timeout(10000)})
  if(!res.ok)throw Error('Public gallery unavailable')
  const records=await res.json()
  if(!id)return records
  const meta=records.find(r=>r.id===id)
  if(!meta||!/^[a-f0-9]{20}$/.test(id))throw Error('Unknown record')
  const file=await fetch('performances/'+id+'.bin',{signal:AbortSignal.timeout(60000)})
  if(!file.ok)throw Error('Missing score')
  const stream=file.body.pipeThrough(new DecompressionStream('gzip'))
  const blob=await new Response(stream,{headers:{'Content-Type':'text/plain'}}).blob()
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer())),b=>b.toString(16).padStart(2,'0')).join('')
  if(hash!==meta.version)throw Error('Incomplete score')
  return blob
 }
}
