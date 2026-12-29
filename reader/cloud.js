// Only the public read endpoint belongs in the website.
async function glyphCloud(id){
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
