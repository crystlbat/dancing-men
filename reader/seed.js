import {columns,rows,tall,typed,fold,cellW,cellH} from './canvas-kit.js'

// Fit the full frame into Studio's native cell geometry, independent of camera DPI.
export function photoSeed(source){
 const width=source.videoWidth||source.width,height=source.videoHeight||source.height
 if(!width||!height)throw Error('Wait for the photo to appear.')
 const [W,H]=height>width?tall:[columns,rows]
 const c=document.createElement('canvas'),g=c.getContext('2d',{willReadFrequently:true})
 c.width=W*3;c.height=H*4
 const scale=Math.min(c.width/width,c.height/height),w=width*scale,h=height*scale
 g.fillStyle='#080811';g.fillRect(0,0,c.width,c.height)
 g.imageSmoothingQuality='high'
 g.drawImage(source,(c.width-w)/2,(c.height-h)/2,w,h)
 const cells=typed(g.getImageData(0,0,c.width,c.height).data,'Photo',W,H)
 let seed=2166136261
 for(const v of cells.rgb)seed=Math.imul(seed^v,16777619)
 const title='Photo study '+(seed>>>0).toString(16).padStart(8,'0')
 const text=fold({name:title,style:'Photo',seed:seed>>>0,source:'photo-study'},[{name:'Photograph',cells}])
 // A view of the actual characters, separate from the source photo.
 const preview=document.createElement('canvas')
 preview.width=W*cellW;preview.height=H*cellH
 const p=preview.getContext('2d')
 p.fillStyle='#080811';p.fillRect(0,0,preview.width,preview.height)
 p.font='bold 14px monospace';p.textBaseline='middle'
 for(let i=0;i<cells.text.length;i++){
  if(cells.text[i]===32)continue
  const k=i*3
  p.fillStyle='rgb('+cells.rgb[k]+','+cells.rgb[k+1]+','+cells.rgb[k+2]+')'
  p.fillText(String.fromCharCode(cells.text[i]),i%W*cellW,(Math.floor(i/W)+.5)*cellH)
 }
 return {text,title,preview}
}
