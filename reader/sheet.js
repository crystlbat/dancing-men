importScripts('zxing.js')
ZXingWASM.prepareZXingModule({overrides:{locateFile:p=>new URL(p,location.href).href}})
onmessage=async({data:url})=>{
 try{
  const img=await createImageBitmap(await (await fetch(url)).blob())
  const side=img.width/555,total=9*side*side
  if(!Number.isInteger(side)||side<1||side>16||img.height<img.width)throw Error('Invalid dimensions')
  const canvas=new OffscreenCanvas(555,555),g=canvas.getContext('2d',{willReadFrequently:true})
  g.imageSmoothingEnabled=false
  const mini=new OffscreenCanvas(640,640),m=mini.getContext('2d')
  m.drawImage(img,0,0,img.width,img.width,0,0,640,640)
  const pattern=await mini.convertToBlob()
  const cover=img.height-img.width
  mini.height=360
  if(cover)m.drawImage(img,0,img.width,img.width,cover,0,0,640,360)
  else m.drawImage(img,0,0,640,360)
  postMessage({pattern,art:await mini.convertToBlob()})
  const blocks=[]
  let size,stamp
  for(let i=0;i<total;i++){
   const group=Math.floor(i/(side*side)),k=i%(side*side)
   const x=group%3*side+k%side,y=Math.floor(group/3)*side+Math.floor(k/side)
   g.drawImage(img,x*185,y*185,185,185,0,0,555,555)
   const [hit]=await ZXingWASM.readBarcodes(g.getImageData(0,0,555,555),{formats:['QRCode'],maxNumberOfSymbols:1})
   if(!hit)throw Error('Unreadable tile '+i)
   const a=hit.bytes,v=new DataView(a.buffer,a.byteOffset,a.byteLength)
   stamp??=a.slice(4,36);size??=v.getUint32(40)
   if(v.getUint32(0)!==0x474c5932||!stamp.every((b,j)=>a[j+4]===b)||v.getUint16(36)!==i||v.getUint16(38)!==total||v.getUint32(40)!==size)throw Error('Mixed scores')
   blocks.push(a.slice(44))
   if(k===side*side-1)postMessage({count:group+1})
  }
  const packed=new Blob(blocks)
  if(packed.size!==size)throw Error('Incomplete')
  const bytes=await new Response(packed.stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()
  const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))
  if(!stamp.every((b,i)=>b===hash[i]))throw Error('Score mismatch')
  postMessage({bytes},[bytes])
 }catch(e){postMessage({error:e.message})}
}
