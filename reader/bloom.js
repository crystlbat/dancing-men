// Nine decoded panels settle onto the sleeve before it opens into the stage.
function bloom(art,code,signal){
 const root=document.createElement('div')
 root.style.cssText='position:fixed;inset:0;z-index:6;display:grid;place-items:center;overflow:hidden;pointer-events:none;background:radial-gradient(ellipse,#110c2388,transparent 75%)'
 const size='min(73vw,55dvh,418px)'
 const record=document.createElement('div')
 record.style.cssText='position:relative;display:grid;grid-template-columns:repeat(3,1fr);width:'+size+';aspect-ratio:1;overflow:hidden;box-shadow:0 18px 100px #100823aa;background:#131124 center/cover'
 record.style.backgroundImage='url("'+art+'")'
 const calm=matchMedia('(prefers-reduced-motion: reduce)').matches
 const label=document.createElement('span')
 label.style.cssText='position:absolute;bottom:12%;letter-spacing:.22em;font:13px monospace;color:#fff5dd;text-shadow:0 2px 8px #000'
 root.append(record,label);document.body.append(root)
 for(let i=0;i<9;i++){
  const el=document.createElement('i')
  el.style.cssText='aspect-ratio:1;mix-blend-mode:screen;filter:invert(1) sepia(.9) hue-rotate(210deg);background-size:300% 300%;opacity:0'
  el.style.backgroundImage='url("'+code+'")'
  el.style.backgroundPosition=(i%3*50)+'% '+Math.floor(i/3)*50+'%'
  record.append(el)
 }
 const rings=document.createElement('div')
 rings.style.cssText='position:absolute;inset:0;background:radial-gradient(circle,#130e23 3%,#edd2b2 3.4%,#1b1330 4% 13%,#ffdba7 13.4%,transparent 14%),repeating-radial-gradient(circle,#fff2 0 1px,transparent 1px 4px);opacity:0'
 record.append(rings)
 if(calm){root.remove();return Promise.resolve()}
 signal?.addEventListener('abort',()=>root.remove(),{once:true})
 const run=async()=>{
  const pause=ms=>new Promise(r=>setTimeout(r,ms))
  for(let i=0;i<9;i++){
   if(signal?.aborted)return
   label.textContent='0'+(i+1)+'  /  09'
   record.children[i].animate([{opacity:0,transform:'translateY(22px) scale(1.3)'},{opacity:.9,offset:.4},{opacity:.34,transform:'none'}],{duration:540,fill:'forwards'})
   await pause(215)
  }
  if(signal?.aborted)return
  label.textContent='G L Y P H H'
  rings.animate([{opacity:0},{opacity:1}],{duration:510,fill:'forwards'})
  await record.animate([{borderRadius:'3%',transform:'rotate(0deg)'},{borderRadius:'50%',transform:'rotate(20deg)',offset:.38},{borderRadius:'50%',transform:'rotate(205deg)'}],{duration:1200,fill:'forwards',easing:'ease-in-out'}).finished
  if(signal?.aborted)return
  await record.animate([{transform:'rotate(205deg)'},{transform:'rotate(265deg) scale(5)',filter:'blur(8px)',opacity:0}],{duration:580,easing:'ease-in',fill:'forwards'}).finished
 }
 return run().finally(()=>root.remove())
}
