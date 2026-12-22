import {W,H,towns,reserves,river,creek,stream,elevation,noise,site,random,clamp,riverDist} from './world.js'
const palette=[[0,195,220,150],[.19,184,215,148],[.31,143,194,133],[.52,88,157,122],[.69,95,144,122],[.79,155,167,143],[.92,206,206,180],[1,239,237,221]]
function tint(h){
 let k=1
 while(palette[k][0]<h)k++
 const a=palette[k-1],b=palette[k],t=(h-a[0])/(b[0]-a[0])
 return [1,2,3].map(i=>a[i]+t*(b[i]-a[i]))
}
const ramp=Array.from({length:256},(_,i)=>tint(i/255))
const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h})
export function terrain(){
 const rand=random(651),base=canvas(W,H),p=base.getContext('2d')
 const field=new Float32Array(W*H),img=p.createImageData(W,H)
 for(let y=0;y<H;y++)for(let x=0;x<W;x++)field[y*W+x]=elevation(x,y)
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const i=x+y*W,h=field[i],hx=x?field[i-1]:h,hy=y?field[i-W]:h
  const shade=clamp((2*h-hx-hy)*2000,-45,49)
  const contour=Math.floor(h*21)!==Math.floor(hx*21)||Math.floor(h*21)!==Math.floor(hy*21)
  const col=ramp[Math.floor(h*255)],delta=shade-(contour?(h<.3?5:19):0)
  for(let k=0;k<3;k++)img.data[i*4+k]=col[k]+delta
  img.data[i*4+3]=255
 }
 p.putImageData(img,0,0)
 const map=canvas(W*2,H*2),c=map.getContext('2d');c.scale(2,2);c.drawImage(base,0,0)
 function trace(pts,stroke,width,fill){
  c.beginPath();for(const [x,y] of pts)c.lineTo(x,y)
  if(fill){c.closePath();c.fillStyle=fill;c.fill()}
  if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke()}
 }
 // Rotate and bend a patchwork of small agricultural plots.
 const bend=(x,y)=>[x+20*Math.sin(y*.016)+7*Math.cos(x*.023),y+17*Math.cos(x*.013)+7*Math.sin(y*.022)]
 const crops=['#e9d288','#e7df9d','#d5e591','#efdea5','#a7ce7f','#c6d883','#ecc681','#98bf76']
 for(let y=-30;y<H+30;){
  const dy=14+rand()*22
  for(let x=-30;x<W+30;){
   const dx=16+rand()*39,[u,v]=bend(x+dx/2,y+dy/2)
   if(elevation(u,v)<.32&&noise(u,v,79)<.69&&rand()>.09){
    c.globalAlpha=.38+rand()*.28
    trace([bend(x,y),bend(x+dx,y),bend(x+dx,y+dy),bend(x,y+dy)],'#e4e6af',1,crops[Math.floor(rand()*crops.length)])
   }
   x+=dx
  }y+=dy
 }
 c.globalAlpha=1
 for(let i=0;i<87000;i++){
  const x=rand()*W,y=rand()*H,h=field[Math.floor(x)+W*Math.floor(y)]
  if(h>.77||noise(x,y,48)+.4*noise(x,y,18)<(h>.3?.76:1.04))continue
  const r=1+rand()*3.4
  c.fillStyle=h>.32?'#195e4840':'#43845055'
  c.beginPath();c.arc(x,y,r,0,7);c.fill()
  c.fillStyle='#beea9748';c.beginPath();c.arc(x-.6,y-.9,r*.68,0,7);c.fill()
 }
 c.lineJoin=c.lineCap='round'
 function water(pts,size){
  trace(pts,'#6da888',size+3);trace(pts,'#d7eed1',size+2)
  trace(pts,'#4197c1',size);trace(pts,'#66bde1',size*.84)
  trace(pts,'#94d4e988',size*.35)
 }
 let tributary=fn=>Array.from({length:W/2+1},(_,i)=>[i*2,fn(i*2)])
 water(tributary(creek).filter(([x,y])=>x<=river(y)+3),7.6)
 water(tributary(stream).filter(([x,y])=>x>=river(y)-3),9.5)
 water(Array.from({length:H/2+1},(_,i)=>[river(i*2),i*2]),20)
 const road=(a,b,k,width)=>{
  const pts=Array.from({length:61},(_,i)=>{
   const t=i/60,u=t*Math.PI
   return [a.x+(b.x-a.x)*t+Math.sin(u*2)*k+Math.sin(5*u)*k*.15,a.y+(b.y-a.y)*t+Math.sin(u)*k*1.6+Math.sin(4*u)*k*.3]
  })
  trace(pts,'#968f7188',width+1.35);trace(pts,'#fffae5',width)
 }
 for(const [a,b,k] of [[4,0,16],[4,7,9],[7,1,-29],[0,1,-20],[0,3,-7],[0,2,28],[3,2,25],[2,5,-12],[2,6,12],[5,1,7],[6,5,21]]){
  road(towns[a],towns[b],k,2.4)
 }
 for(const [i,x,y,k] of [[4,-5,590,26],[6,1620,1010,-37],[7,710,-10,28],[3,455,1140,41],[1,1460,0,28],[5,1620,480,28]]){
  road(towns[i],{x,y},k,2)
 }
 for(const t of towns){
  c.save();c.translate(t.x,t.y);c.rotate(-.43+rand()*.8)
  const r=t.r
  c.fillStyle='#ebe3cebb';c.beginPath();c.arc(0,0,r*.96,0,7);c.fill()
  for(let i=-6;i<=6;i++)for(let j=-6;j<=6;j++){
   const x=i*10,y=j*10
   if(Math.hypot(x,y)>r*(.8+rand()*.44)||riverDist(t.x+x,t.y+y)<2)continue
   c.fillStyle='#fff9e9';c.fillRect(x-6,y-6,11.9,11.9)
   c.fillStyle='#c9bcaa';c.fillRect(x-5,y-5,10,10)
   for(let n=0;n<3;n++){
    c.fillStyle=['#a69387','#ede2c9','#ad998e','#dba591','#fbf3db'][Math.floor(rand()*5)]
    c.fillRect(x-5+rand()*6,y-5+rand()*6,2+rand()*3,2+rand()*3)
   }
  }
  c.restore()
 }
 for(const r of reserves){
  c.beginPath();c.arc(r.x,r.y,r.r,0,7);c.fillStyle='#086b4322';c.fill()
  c.setLineDash([6,4]);c.strokeStyle='#23674899';c.lineWidth=1.5;c.stroke();c.setLineDash([])
 }
 return map
}
export function resourceMap(mode){
 const map=canvas(W/4,H/4),ctx=map.getContext('2d')
 for(let y=0;y<H;y+=4)for(let x=0;x<W;x+=4){
  const s=site({x,y})
  if(mode==='land')ctx.fillStyle=({Acker:'#edca4b',Wald:'#007349',Gebirge:'#8c7c75',Wohngebiet:'#ae5485',Schutzgebiet:'#e65341',Gewässer:'#378bdd'})[s.land]
  else{
   const value=mode==='solar'?clamp((s.sun-.35)*1.8):mode==='wind'?clamp((s.wind-.19)*1.26):s.h
   ctx.fillStyle='hsl('+(235-235*value)+' 86% 54%)'
  }
  ctx.fillRect(x/4,y/4,1,1)
 }
 return map
}
