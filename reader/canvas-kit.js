


export const cellW=9,cellH=12,drop=1,font='bold 16px Menlo, monospace'
const code='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
const measured='AAAAAAAAAAAAAuAAtAAUAAhAhXgJGJAAAAAAKqritpzzjcbBVxVnsHGmsZyVqfAgkTQepAShfiKkrJxh1grmAsAAMAAAAAAAAsBFrAFrAAtBBsAArFArFBtAAOAftefweASAASASwSVxVAUAAAAAAAAPABzAAAALNMdigAAAAAAAAAAQAApAAIfAiFFiAfIAlplxfyuXuRuRY5AAxAAxActnZglAcbVjAlteWhmFybCGvitWByddhdtyvAOUnhRjuXBGugtSghTwsftIxRsYYopAjRCyBNYAngnexeuGuXsXrhjwaxKcsarOAFAAzAAQAApAAFAAzAAQAB2AAAMbpadoXABPAAAkpklplAAAMAAapbXodPBAUfnAnPAhAAgAakhlmwjkooYaL9LclctstkAkxetyslxB0jpbbrbsJAoQEKshwplwD1wLyiqOrjYrubrJBftjplapvdpLBdHAhncyNWuRvNtiwFwwvwwFwiDiV5VAzAAzAeteGoiARiHThjuNzZh07DzedkCmiRAiRAiRAYtp4f4u5usNsfAfzUtulttfxgIkomp0A0yHyTvTsjwshxsUEfFAomp0A0yHyT0gxkqxljxdhjCmsdWgvOGLxgsYc5cAzAAzAAkAzAzzAzyDyYvYxCxkYkVzVGtGpJor5qwrxfPgncoH+HX0YkEkuQvQ8QA0AAkAYoyBvMdeAltqCvDCtACtACvCgIAFiAAiFAIgCrIAnIAnICqIZvZNANAAAAAAAAAAAAAAAAAAAQAAAAAAAAAAHSFVktyayfkjuRGuhwuIzhobBRJgjUpMCNscGRuwhuzIubohDSEsgu1gfVqgK4XQ3SAyAAjAGOMugwyJwUnwqUGqkqqNseJfIdAN3AAyAdrlHbELyIAqIArIqJNqvSqwSeJjTrAHrAHtAAmeNONvyuqpqeddKOGqkqqNseJfDSDsdsyDyVsVLNGuhwuIzuqbGNLvhuzIubquGLQXvZXcAQTAESHnhOMmjZoXRxLX0RFtABmcLDKtNqsQqZpeMAMrMrXvYEtFJAJoXor2rdWdNDNZyZL8LhOhNANrQtT3VB4CKPLPqkOsBfocAwHIwARtAAwAAoAAoAAoAAoAHwAAwIAtRAvAAAAdQFSinAAA'
const S=12
const ink=Float32Array.from(measured,c=>code.indexOf(c)/63)
const mean=g=>{let t=0;for(let s=0;s<S;s++)t+=ink[g*S+s];return t/S}
const order=Array.from({length:95},(_,g)=>g).sort((a,b)=>mean(a)-mean(b))
const cover=Float32Array.from(order,mean)

const spread=new Float32Array(95)
const lean=Float32Array.from(order.flatMap((g,k)=>{
 const d=Array.from(ink.subarray(g*S,g*S+S),v=>v-cover[k]),size=spread[k]=Math.hypot(...d)
 return d.map(v=>v/(size||1))
}))
const full=cover[94]

function around(m,W,H,r){
 const pass=(from,n,lines,step,jump)=>{
  const to=new Float32Array(from.length)
  for(let l=0;l<lines;l++){
   const at=k=>from[l*jump+Math.min(n-1,Math.max(0,k))*step]
   let sum=0
   for(let k=-r;k<n+r;k++){
    sum+=at(k);const c=k-r
    if(c>=0){to[l*jump+c*step]=sum/(2*r+1);sum-=at(c-r)}
   }
  }
  return to
 }
 return pass(pass(m,W,H,1,W),H,W,W,1)
}



export function ascii(rgba,W,H,{paper=false,crisp=1.5,clarity=.7,grain=.10,seed=1}={}){
 const N=W*H,text=new Uint8Array(N).fill(32),rgb=new Uint8ClampedArray(N*3)
 const light=new Float32Array(N*S),tone=new Float32Array(N),mix=new Float32Array(N*3),stride=W*3*4
 for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i++){
  for(let s=0;s<S;s++){
   const p=(y*4+(s/3|0))*stride+(x*3+s%3)*4,r=rgba[p],g=rgba[p+1],b=rgba[p+2]
   mix[i*3]+=r/S;mix[i*3+1]+=g/S;mix[i*3+2]+=b/S
   tone[i]+=light[i*S+s]=(.299*r+.587*g+.114*b)/255
  }
  tone[i]/=S
 }
 const near=around(tone,W,H,3),wide=around(tone,W,H,14),want=new Float32Array(S)
 let noise=seed>>>0||1
 for(let i=0;i<N;i++){
  const l=tone[i]

  const lift=Math.min(1.7,Math.max(.45,1+clarity*(1.4*l-.7*near[i]-.7*wide[i])/(l+.06)))
  const m=paper?1-Math.min(1,l*lift):Math.min(1,l*lift)

  if(!(m>.012)){for(let s=0;s<S;s++)noise=Math.imul(noise,1664525)+1013904223>>>0;continue}
  const bright=paper?1:Math.sqrt(m),target=full*m/bright


  let contrast=0
  for(let s=0;s<S;s++)contrast=Math.max(contrast,Math.abs(light[i*S+s]-l))
  const detail=paper?1:Math.min(1,contrast*7+Math.abs(l-near[i])*3)
  const weight=paper?crisp:crisp*(.88+.38*detail)
  let edge=0
  for(let s=0;s<S;s++){
   noise=Math.imul(noise,1664525)+1013904223>>>0
   const v=want[s]=weight*full*(paper?l-light[i*S+s]:light[i*S+s]-l)*lift/bright+(noise/4294967296-.5)*grain*(.35+.65*detail)
   edge+=v*v
  }
  edge=2*Math.sqrt(edge)
  let lo=1,hi=94
  while(lo<hi){const k=lo+hi>>1;cover[k]<target?lo=k+1:hi=k}
  let best=1e9,pick=lo,up=lo,down=lo-1

  while(up<95||down>0){
   const a=up<95?cover[up]-target:9,b=down>0?target-cover[down]:9
   const k=a<b?up++:down--,gap=Math.min(a,b),off=60*gap*gap
   if(off-edge>=best)break
   let d=off+.22*spread[k]
   for(let s=0,t=k*S;s<S;s++)d-=2*lean[t+s]*want[s]
   if(d<best){best=d;pick=k}
  }
  text[i]=32+order[pick]
  const R=mix[i*3],G=mix[i*3+1],B=mix[i*3+2]
  const gain=paper?.35*lift:Math.min(lift*full/cover[pick],255/Math.max(R,G,B))
  rgb[i*3]=R*gain;rgb[i*3+1]=G*gain;rgb[i*3+2]=B*gain
 }
 return {text,rgb}
}



const weight=Uint8Array.from({length:95},(_,i)=>order.indexOf(i))

export const fills=Float32Array.from({length:127},(_,c)=>c<32?0:cover[weight[c-32]])
export function refinement(cells){
 const {W,text}=cells,rough=text.slice(),groups={edges:[],texture:[],light:[],shadow:[]}
 for(let i=0;i<text.length;i++){
  if(text[i]===32)continue
  const v=weight[text[i]-32]
  const dx=i%W?Math.abs(v-weight[text[i-1]-32]):0
  const dy=i>=W?Math.abs(v-weight[text[i-W]-32]):0
  const jump=Math.max(dx,dy)
  const group=jump>27?'edges':jump>9?'texture':v>=48?'light':'shadow'
  const sketch=32+order[Math.min(94,4+8*Math.floor(v/8))]
  if(text[i]===sketch)continue
  rough[i]=sketch
  groups[group].push(i)
 }
 const counts=Object.fromEntries(Object.entries(groups).map(([k,a])=>[k,a.length]))
 function apply(moves){
  const next=rough.slice()
  for(const {choice} of moves){
   if(!Object.hasOwn(groups,choice))continue
   for(const i of groups[choice])next[i]=text[i]
  }
  return {...cells,text:next}
 }
 return {counts,apply}
}


export function measure(cells,before){
 const {W,H,text,rgb,paper}=cells
 let changed=0,colored=0,total=0
 for(let i=0;i<text.length;i++){
  const j=i*3,area=cover[weight[text[i]-32]]
  const l=(.299*rgb[j]+.587*rgb[j+1]+.114*rgb[j+2])/255
  total+=area*l+(1-area)*(paper?1:.024)
  if(before){
   if(text[i]!==before.text[i])changed++
   if(rgb[j]!==before.rgb[j]||rgb[j+1]!==before.rgb[j+1]||rgb[j+2]!==before.rgb[j+2])colored++
  }
 }
 return {W,H,inkBrightness:+(100*total/text.length).toFixed(3),changed,colored}
}


export const pigments={gold:'#ffbc42',copper:'#ef7541',red:'#ef4250',rose:'#ff77ab',violet:'#ad82ff',blue:'#508dfc',cyan:'#43ddf2',green:'#41dc83',ivory:'#ffeacc',silver:'#b7c5da'}
export function inksOf(cells){
 const {rgb,text}=cells
 const masks={shadows:[],midtones:[],highlights:[],accents:[]}
 for(let i=0;i<text.length;i++){
  if(text[i]===32)continue
  const j=i*3,r=rgb[j],g=rgb[j+1],b=rgb[j+2],l=.299*r+.587*g+.114*b
  const group=Math.max(r,g,b)-Math.min(r,g,b)>90?'accents':l<95?'shadows':l<182?'midtones':'highlights'
  masks[group].push(i)
 }
 const counts=Object.fromEntries(Object.entries(masks).map(([k,v])=>[k,v.length]))
 function apply(moves){
  const next=rgb.slice()
  for(const {layer,choice} of moves){
   if(!Object.hasOwn(masks,layer)||!Object.hasOwn(pigments,choice))continue
   const color=pigments[choice].slice(1).match(/../g).map(x=>parseInt(x,16))
   const norm=.299*color[0]+.587*color[1]+.114*color[2]
   for(const i of masks[layer]){
    const j=i*3,l=.299*rgb[j]+.587*rgb[j+1]+.114*rgb[j+2]
    for(let k=0;k<3;k++)next[j+k]=.3*rgb[j+k]+.7*color[k]*l/norm
   }
  }
  return {...cells,rgb:next}
 }
 return {counts,apply}
}

export const columns=576,rows=270,tall=[324,480]  // tall: as many letters again, for a screen that stands upright

export const looks={
 Photo:{crisp:1.6,clarity:.5,grain:.03},
 Realistic:{crisp:1.68,clarity:.83,grain:.045},
 Hyperrealistic:{close:.86,crisp:1.95,clarity:.95,grain:.04},
 Abstract:{painted:true,crisp:1.7,grain:.05},
 Ink:{paper:true,crisp:1.9,clarity:1}
}
export const set=(rgba,W,H,look,seed)=>({...ascii(look.paper?levels(rgba):brighten(rgba),W,H,{...look,seed}),W,H,paper:!!look.paper})

const push=Uint8ClampedArray.from({length:256},(_,v)=>255*(1-(1-v/255)**1.4))
const brighten=rgba=>rgba.map((v,i)=>i%4===3?v:push[v])

function levels(rgba){
 const seen=new Uint32Array(256);for(let i=0;i<rgba.length;i+=16)seen[(rgba[i]*77+rgba[i+1]*151+rgba[i+2]*28)>>8]++
 const all=rgba.length/16,at=share=>{let n=0,v=0;while(v<255&&(n+=seen[v])<all*share)v++;return v}
 const low=at(.04),high=Math.max(low+24,at(.86)),out=new Uint8ClampedArray(rgba.length)
 for(let i=0;i<rgba.length;i+=4){const l=(rgba[i]*77+rgba[i+1]*151+rgba[i+2]*28)>>8,v=255*Math.pow(Math.min(1,Math.max(0,(l-low)/(high-low))),.72);out[i]=out[i+1]=out[i+2]=v;out[i+3]=255}
 return out
}

export const typed=(rgba,style,W=columns,H=rows)=>set(rgba,W,H,looks[style]||{},1)

const how='A line break is the next row. A form feed is the next sheet, in front of the last one. A space lets through what lies behind it. After the tab: red, green and blue of every other character, from ! (none) to ~ (full).'
const dim=v=>Math.round(v/255*93),lit=v=>Math.round((v-33)/93*255)

export function fold(about,sheets){
 const {W,H,paper}=sheets[0].cells,bare=paper?93:0,top=new Uint8Array(W*H*4).map((_,i)=>i%4?bare:46)
 let out='GLYPH\n'+how+'\n'+JSON.stringify({...about,columns:W,rows:H,paper},null,1).replace(/[^ -~\n]/g,c=>'\\u'+c.charCodeAt(0).toString(16).padStart(4,'0'))
 for(const [z,{name,cells:{text,rgb}}] of sheets.entries()){
  const near=z<sheets.length-1?3:0  // what hardly wavers stays with the sheet behind, the last one puts it all right
  out+='\n\f'+name.replace(/ *[^ -~]+ */g,' ')
  for(let y=0,i=0;y<H;y++){
   let row='',ink=''
   for(let x=0;x<W;x++,i++){
    const none=text[i]===32,c=none?46:text[i],r=none?bare:dim(rgb[i*3]),g=none?bare:dim(rgb[i*3+1]),b=none?bare:dim(rgb[i*3+2]),t=i*4
    if(top[t]===c&&Math.abs(top[t+1]-r)<=near&&Math.abs(top[t+2]-g)<=near&&Math.abs(top[t+3]-b)<=near){row+=' ';continue}
    top[t]=c;top[t+1]=r;top[t+2]=g;top[t+3]=b;row+=String.fromCharCode(c);ink+=String.fromCharCode(33+r,33+g,33+b)
   }
   out+='\n'+(ink?row.trimEnd()+'\t'+ink:'')
  }
 }
 return out
}

const face=94,first=33,hands=seed=>{let s=seed>>>0;return()=>(s=Math.imul(s,1664525)+1013904223>>>0)/2**32*face|0}
const through=async(data,stream)=>new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(stream)).arrayBuffer())

export const letters=text=>{const m=/^\s*Seed (\d+)\s*$/m.exec(text);if(!m)throw Error('This is not a glyph record. It has no line with a seed.');return {seed:+m[1],body:text.slice(m.index+m[0].length).replace(/^\s*```\w*\s*$/gm,'').replace(/[^!-~]+/g,'')}}
export async function unseal(text){
 const {seed,body}=letters(text),hand=hands(seed),n=Math.floor(body.length/5),full=new Uint8Array(n*4),torn=()=>Error('A piece of this glyph is missing. Copy the whole text, or use the file itself.')
 for(let i=0;i<n;i++){let v=0;for(let k=0;k<5;k++){const d=(body.charCodeAt(i*5+k)-first-hand()+face)%face;if(d>84)throw torn();v=v*85+d}if(v>=2**32)throw torn();full[i*4]=v>>>24;full[i*4+1]=v>>>16;full[i*4+2]=v>>>8;full[i*4+3]=v}
 const size=((full[0]<<24)|(full[1]<<16)|(full[2]<<8)|full[3])>>>0;if(!size||size>full.length-4)throw torn()
 let json;try{json=new TextDecoder().decode(await through(full.subarray(4,4+size),new DecompressionStream('gzip')))}catch{throw torn()}
 const rec=JSON.parse(json);if(rec.gone===false)rec.gone=rec.tape.findLast(e=>e[2]==='platter'&&e[3]===false)?.[0]??Math.max(0,rec.length-4.6)  // records from December 2026 were kept without their end
 return rec
}
