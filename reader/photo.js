// Private ancillary PNG chunk. Editors should discard it if they alter the image.
function crc(bytes){
 let c=-1
 for(const byte of bytes){c^=byte;for(let n=0;n<8;n++)c=(c>>>1)^((c&1)?0xedb88320:0)}
 return (c^-1)>>>0
}
export function packPhoto(png,bytes){
 const chunk=new Uint8Array(bytes.length+12),view=new DataView(chunk.buffer)
 view.setUint32(0,bytes.length)
 chunk.set([103,108,89,80],4) // glYP
 chunk.set(bytes,8)
 view.setUint32(chunk.length-4,crc(chunk.subarray(4,-4)))
 return new Blob([png.slice(0,-12),chunk,png.slice(-12)],{type:'image/png'})
}
export async function readPhoto(file){
 if(file.size<32)return
 const head=new DataView(await file.slice(0,8).arrayBuffer())
 if(head.getUint32(0)!==0x89504e47||head.getUint32(4)!==0x0d0a1a0a)return
 const data=await file.arrayBuffer(),view=new DataView(data)
 for(let pos=8;pos+12<=data.byteLength;){
  const n=view.getUint32(pos),end=pos+12+n
  if(view.getUint32(pos+4)===0x676c5950){
   if(end>data.byteLength||crc(new Uint8Array(data,pos+4,n+4))!==view.getUint32(end-4))throw Error('Damaged score. Choose the original PNG.')
   return data.slice(pos+8,end-4)
  }
  pos=end
 }
}
