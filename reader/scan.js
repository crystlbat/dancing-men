'use strict'
const $=s=>document.querySelector(s),statusLine=$('#status'),video=$('video'),frame=$('#frame')
const fingerprint='a82fdcedc6365022a9f6f8c494a01df144a79b1799bd56cdc5a8ecaf9600338b'
const hex=b=>Array.from(b,x=>x.toString(16).padStart(2,'0')).join('')
const plates=Array.from({length:6},()=>new Map())
const tell=t=>statusLine.textContent=t
let recovered='',stream=null,scanning=false,working=false
ZXingWASM.prepareZXingModule({overrides:{locateFile:(p,prefix)=>p.endsWith('.wasm')?'reader/zxing_reader.wasm':prefix+p}})
function progress(){
 $('#grid').replaceChildren()
 const missed=[]
 plates.forEach((p,d)=>{
  const node=document.createElement('span')
  node.innerText='D0'+(d+1)+'\n'+p.size+'/24'
  if(p.size>=23)node.className='ok'
  else if(p.size)missed.push('D0'+(d+1)+' missing '+Array.from({length:24},(_,i)=>i).filter(i=>!p.has(i)).map(i=>i+1).join(', '))
  $('#grid').append(node)
 })
 $('#missing').textContent=missed.length?missed.join(' · ')+'. Count left to right, skipping the label. 23 symbols per disc are enough.':''
}
function stop(){
 scanning=false;stream?.getTracks().forEach(t=>t.stop());stream=null;video.srcObject=null;video.hidden=true
 $('#scan').textContent='Scan a code'
}
function offer(n){
 stop();$('#play').hidden=false
 $('#hint').textContent='Comet Shower · Drawn music by GLYPHS'
 tell(recovered?'Verified · 374,615 bytes ready to play.':'Disc 0'+n+' recognised. The online performance is ready.')
}
const disc=new URL(location.href).searchParams.get('disc')
if(/^[1-6]$/.test(disc))offer(disc)
function crc32(a){
 let c=-1
 for(const byte of a){c^=byte;for(let n=0;n<8;n++)c=(c>>>1)^((c&1)?0xedb88320:0)}
 return (c^-1)>>>0
}
async function assemble(){
 const flat=[]
 for(const p of plates){
  for(let j=0;j<23;j++){
   if(p.has(j)){flat.push(p.get(j));continue}
   const chunk=new Uint8Array(2259)
   for(const a of p.values())for(let i=0;i<a.length;i++)chunk[i]^=a[i]
   flat.push(chunk)
  }
 }
 const raw=new Blob(flat).slice(0,311666).stream().pipeThrough(new DecompressionStream('deflate'))
 const data=await new Response(raw).arrayBuffer()
 await verifyRecord(data)
}
async function verifyRecord(data){
 if(hex(new Uint8Array(await crypto.subtle.digest('SHA-256',data)))!==fingerprint)throw Error('This file does not match the Comet Shower record.')
 if(recovered)URL.revokeObjectURL($('#save').href)
 recovered=new TextDecoder().decode(data)
 $('#save').href=URL.createObjectURL(new Blob([data],{type:'text/plain'}));$('#save').hidden=false
 offer(6)
}
async function original(data){
 const text=new TextDecoder().decode(data),title=text.match(/^# Glyph record: (.+)/)
 if(!title)throw Error('Choose an original Glyphh score.')
 if(recovered)URL.revokeObjectURL($('#save').href)
 recovered=text
 stop()
 $('#save').href=URL.createObjectURL(new Blob([data],{type:'text/plain'}))
 $('#save').download='Glyphh.txt'
 $('#save').hidden=$('#play').hidden=false
 $('#hint').textContent=title[1]
 $('#play').textContent='Play full score'
 tell(data.byteLength.toLocaleString()+' bytes recovered from your file.')
}
async function read(image,max){
 const hits=await ZXingWASM.readBarcodes(image,{formats:['QRCode'],tryHarder:true,maxNumberOfSymbols:max})
 for(const hit of hits){
  const a=hit.bytes
  if(a.length<180){
   const link=new TextDecoder().decode(a)
   if(/^https:\/\/crystlbat\.github\.io\/dancing-men\/score\.html#[a-f0-9]{20}$/.test(link)){stop();location.assign(link);return true}
   if(link==='https://crystlbat.github.io/dancing-men/?play=1'||link.replace(/#[1-6]$/,'')==='https://crystlbat.github.io/dancing-men/01.html'){offer(1);return true}
   const cue=link.match(/^https:\/\/crystlbat\.github\.io\/dancing-men\/scan\.html\?disc=([1-6])$/)
   if(cue){offer(cue[1]);return true}
   continue
  }
  if(a.length!==2305||String.fromCharCode(...a.slice(0,4))!=='GLY1'||hex(a.slice(4,36))!==fingerprint)continue
  const d=a[36],j=a[37],v=new DataView(a.buffer,a.byteOffset,a.length),body=a.slice(46)
  if(d>5||j>23||v.getUint32(38)!==311666||crc32(body)!==v.getUint32(42))continue
  plates[d].set(j,body);$('#more').open=true;progress()
  tell('Disc 0'+(d+1)+' · '+plates[d].size+' of 24 symbols read')
  if(!recovered&&plates.every(p=>p.size>=23))await assemble()
 }
 return hits.length>0
}
const work=document.createElement('canvas'),g=work.getContext('2d',{willReadFrequently:true})
async function photo(file){
 const img=await createImageBitmap(file)
 try{
  const w=img.width,h=img.height
  if(w===2244&&h===2244){
   work.width=work.height=748
   g.imageSmoothingEnabled=false
   try{
    for(let j=0;j<144;j++){
     g.drawImage(img,j%12*187,Math.floor(j/12)*187,187,187,0,0,748,748)
     await read(g.getImageData(0,0,748,748),1)
     if(!j&&!plates[0].size)break
    }
    if(plates[0].size)return
   }finally{g.imageSmoothingEnabled=true}
  }
  if(Math.abs(w/h-1)<.05&&w>=1750){
   const before=plates.reduce((n,p)=>n+p.size,0)
   work.width=work.height=748
   for(let j=0;j<25;j++)if(j!==12){
    g.drawImage(img,(158+j%5*784)*w/4200,(366+Math.floor(j/5)*750)*h/4200,748*w/4200,748*h/4200,0,0,748,748)
    await read(g.getImageData(0,0,748,748),1)
   }
   if(plates.reduce((n,p)=>n+p.size,0)>before)return
  }
  const scale=Math.min(1,3600/Math.max(w,h))
  work.width=w*scale;work.height=h*scale;g.drawImage(img,0,0,work.width,work.height)
  await read(g.getImageData(0,0,work.width,work.height),32)
 }finally{img.close()}
}
// This edition stores one RGB pixel per QR module. Read the original marks
// directly, without rendering pages or executing any PDF actions.
function ascii85(source){
 const bytes=[]
 let n=0, count=0
 function emit(length){
  for(let j=0;j<length;j++)bytes.push((n>>>(24-j*8))&255)
  n=count=0
 }
 for(const char of source.replace(/\s/g,'')){
  if(char==='z'&&!count){emit(4);continue}
  const v=char.charCodeAt(0)-33
  if(v<0||v>84)throw Error('Invalid image stream')
  n=n*85+v
  if(++count===5)emit(4)
 }
 if(count){
  for(let j=count;j<5;j++)n=n*85+84
  emit(count-1)
 }
 return new Uint8Array(bytes)
}
async function readBook(file){
 if(file.size>32*1024*1024)throw Error('Choose the original Comet Shower PDF under 32 MB.')
 const pdf=new TextDecoder('latin1').decode(await file.arrayBuffer())
 const image=/\/Subtype\s*\/Image\s*\/BitsPerComponent\s+8\s*\/ColorSpace\s*\/DeviceRGB\s*\/Filter\s*\[\s*\/ASCII85Decode\s*\/FlateDecode\s*\]\s*\/Height\s+187\s*\/Length\s+\d+\s*\/Width\s+187\s*>>\s*stream\s*([!-uz\s]{1,16000})~>/g
 const tile=new ImageData(187,187)
 const sheet=document.createElement('canvas')
 sheet.width=sheet.height=187
 const pen=sheet.getContext('2d')
 work.width=work.height=748
 g.imageSmoothingEnabled=false
 let count=0
 try{
  for(const match of pdf.matchAll(image)){
   if(++count>144)break
   try{
    const reader=new Blob([ascii85(match[1])]).stream().pipeThrough(new DecompressionStream('deflate')).getReader()
    let offset=0
    const rgb=new Uint8Array(187*187*3)
    try{
     for(;;){
      const {value,done}=await reader.read()
      if(done)break
      rgb.set(value,offset);offset+=value.length
     }
    }finally{await reader.cancel()}
    if(offset!==rgb.length)continue
    for(let i=0;i<rgb.length;i+=3){
     const k=i/3*4
     tile.data[k]=tile.data[k+1]=tile.data[k+2]=rgb[i]
     tile.data[k+3]=255
    }
    pen.putImageData(tile,0,0)
    g.drawImage(sheet,0,0,748,748)
   }catch{continue} // One damaged symbol per plate is recoverable.
   await read(g.getImageData(0,0,748,748),1)
   if(count%8===0)await new Promise(resolve=>setTimeout(resolve,0))
  }
 }finally{g.imageSmoothingEnabled=true}
 if(!count)throw Error('Choose the original Comet Shower magazine or personal PDF.')
 if(!recovered)throw Error('Incomplete score. Add photos of the missing codes or choose the original PDF.')
}
$('#files').onchange=async e=>{
 if(working)return
 stop()
 if(recovered){
  const img=$('#scene img')
  URL.revokeObjectURL(img.src);img.src='reader/cover.jpg';img.alt='Comet Shower in coloured text'
  URL.revokeObjectURL($('#save').href);recovered=''
  $('#play').hidden=$('#save').hidden=true
  $('#play').textContent='Play Comet Shower';$('#save').download='Comet Shower.txt'
 }
 working=true;$('#scan').disabled=true
 try{
  for(const file of e.target.files){
   tell('Reading '+file.name+'…')
   if(file.type==='application/pdf'||/\.pdf$/i.test(file.name))await readBook(file)
   else if(file.type==='text/plain'||/\.txt$/i.test(file.name)){
    return await original(await file.arrayBuffer())
   }else{
    if(file.type==='image/png'||/\.png$/i.test(file.name)){
     let data=await (await import('./photo.js')).readPhoto(file)
     const header=new DataView(await file.slice(0,24).arrayBuffer())
     if(!data&&header.byteLength===24&&header.getUint32(16)%555===0&&header.getUint32(20)>=header.getUint32(16)){
      const url=URL.createObjectURL(file)
      try{
       data=await new Promise(resolve=>{
        const w=new Worker('reader/sheet.js')
        w.onerror=()=>{w.terminate();resolve(null)}
        w.onmessage=({data:d})=>{
         if(d.art)return
         if(d.count)return tell('Reading the score · '+d.count+' / 9')
         w.terminate();resolve(d.bytes)
        }
        w.postMessage(url)
       })
      }finally{URL.revokeObjectURL(url)}
     }
     if(data){
      await original(data)
      const img=$('#scene img')
      URL.revokeObjectURL(img.src);img.src=URL.createObjectURL(file);img.alt=$('#hint').textContent
      return
     }
    }
    await photo(file)
   }
  }
  if(recovered)offer(6)
  else if(statusLine.textContent.startsWith('Reading'))tell('No new symbols found. Try a sharper crop.')
 }catch(e){tell('Could not open file. '+e.message)}
 finally{working=false;$('#scan').disabled=false;$('#files').value=''}
}
$('label').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();$('#files').click()}}
$('#scan').onclick=async()=>{
 if(scanning)return stop()
 scanning=true;$('#scan').textContent='Stop camera'
 try{
  const camera=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1920}},audio:false})
  if(!scanning){camera.getTracks().forEach(t=>t.stop());return}
  stream=camera;video.srcObject=stream;video.hidden=false;await video.play()
  tell('Centre one code in the frame.')
  while(scanning){
   const side=Math.min(video.videoWidth,video.videoHeight)
   if(side&&!working){
    work.width=work.height=side;g.drawImage(video,(video.videoWidth-side)/2,(video.videoHeight-side)/2,side,side,0,0,side,side)
    await read(g.getImageData(0,0,side,side),4)
   }
   await new Promise(r=>setTimeout(r,260))
  }
 }catch(e){stop();tell('Camera unavailable. Choose a photo instead.')}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
$('#play').onclick=async()=>{
 stop()
 const audio=new (window.AudioContext||window.webkitAudioContext)()
 await audio.resume();$('#play').disabled=true
 frame.onload=()=>{
  try{
   if(!frame.contentWindow.playRecord)throw Error()
   frame.hidden=$('#back').hidden=false
   frame.contentWindow.playRecord(1,audio,recovered)
  }catch{audio.close();tell('Could not load the player. Try again.');$('#play').disabled=false}
 }
 frame.src='./?deck'
 $('#back').onclick=()=>{frame.onload=null;frame.src='about:blank';frame.hidden=$('#back').hidden=true;audio.close().catch(()=>{});$('#play').disabled=false}
}
progress()
