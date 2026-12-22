import {W,H,clamp,distance,segment,colors,voltages,site,towns,reserves} from './world.js'
import {terrain,resourceMap} from './terrain.js'
import {tech,getNode,lineCap,active,transformer,ageOf} from './engine.js'
import {symbols} from './icons.js'
const paths=Object.fromEntries(Object.entries(symbols).map(([k,v])=>[k,new Path2D(v)]))
const canvas=document.querySelector('#map'),ctx=canvas.getContext('2d')
let w,h,dpr,min,ratio,bg,overlay,oldMode
const view={x:805,y:535,z:1}
function bounds(){
 view.z=clamp(view.z,min,4.6)
 view.x=clamp(view.x,w/(2*view.z),W-w/(2*view.z))
 view.y=clamp(view.y,Math.max(0,h/2-172)/view.z,H-Math.max(0,h/2-150)/view.z)
}
export function resize(){
 w=innerWidth;h=innerHeight;dpr=Math.min(devicePixelRatio,2)
 canvas.width=w*dpr;canvas.height=h*dpr
 min=Math.max(w/W,(h-205)/H)
 ratio=clamp(w/930,.74,1.3);bounds()
}
export function reset(){
 resize()
 view.x=w<690?825:805;view.y=535
 view.z=Math.max(min,Math.min(w/(w<690?565:940),h/850));bounds()
}
export function focus(p,detail=false){
 view.x=p.x;view.y=p.y
 view.z=Math.max(view.z,1.3)
 if(detail&&w<690)view.y+=h*.125/view.z
 bounds()
}
export function initMap(){reset();bg=terrain()}
export const screen=p=>({x:(p.x-view.x)*view.z+w/2,y:(p.y-view.y)*view.z+h/2})
const world=p=>({x:(p.x-w/2)/view.z+view.x,y:(p.y-h/2)/view.z+view.y})
export function zoom(f,p={x:w/2,y:h/2}){
 const a=world(p);view.z=clamp(view.z*f,min,4.6)
 const b=world(p);view.x+=a.x-b.x;view.y+=a.y-b.y;bounds()
}
export function hit(g,p,threshold=24){
 const nearest=g.nodes.map(n=>[n,distance(n,p)*view.z]).sort((a,b)=>a[1]-b[1])[0]
 return nearest&&nearest[1]<threshold?nearest[0]:null
}
export function hitLine(g,p){
 return g.lines.find(l=>{
  const pts=points(g,l)
  return pts.slice(1).some((b,i)=>segment(p,pts[i],b)*view.z<10)
 })
}
function points(g,l){return [getNode(g,l.a),...l.via,getNode(g,l.b)]}
function disk(x,y,r,fill,border,width=1){
 ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill()
 if(border){ctx.lineWidth=width;ctx.strokeStyle=border;ctx.stroke()}
}
function rect(x,y,width,height,r,fill){
 ctx.beginPath();ctx.roundRect(x,y,width,height,r);ctx.fillStyle=fill;ctx.fill()
}
function drawIcon(name,x,y,size,color){
 ctx.save();ctx.translate(x-size/2,y-size/2);ctx.scale(size/24,size/24)
 ctx.strokeStyle=color;ctx.lineWidth=2.1;ctx.stroke(paths[name]);ctx.restore()
}
function stroke(path,color,width){
 ctx.beginPath();for(const p of path)ctx.lineTo(p.x,p.y)
 ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()
}
function text(value,x,y,size,color,strokeColor){
 ctx.font='bold '+size+'px Arial';ctx.textAlign='center';ctx.textBaseline='middle'
 if(strokeColor){ctx.lineWidth=3.5;ctx.strokeStyle=strokeColor;ctx.strokeText(value,x,y)}
 ctx.fillStyle=color;ctx.fillText(value,x,y)
}
function heat(n,value,rad){
 const {x,y}=screen(n),r=rad*view.z
 const grad=ctx.createRadialGradient(x,y,0,x,y,r)
 const col=clamp(1-value)*180
 grad.addColorStop(0,'hsla('+col+',92%,48%,.94)')
 grad.addColorStop(.58,'hsla('+col+',100%,48%,.55)')
 grad.addColorStop(1,'hsla('+col+',100%,48%,0)')
 disk(x,y,r,grad)
}
function tag(value,x,y,color='#173738'){
 ctx.font='bold 11px Arial';const width=ctx.measureText(value).width+14
 rect(x-width/2,y-9,width,18,6,color);text(value,x,y+.5,11,'white')
}
function marker(g,n,r,layer,selected,build,time){
 const t=tech[n.type],s=r.stats[n.id],city=n.type==='city',bad=s.lack>.01
 const {x,y}=screen(n),pending=n.ready>g.tick
 const size=clamp((city?13:18)*ratio,city?10:14,city?17:22),color=bad?'#cb4c22':!active(n,g)?'#777f83':t.color
 if(bad||selected){
  disk(x,y,size+8+Math.sin(time/460)*2,bad?'#f5782855':'#e6ff8999',bad?'#f57226':'#fafb87',2)
 }
 ctx.save();ctx.shadowColor='#172e3f60';ctx.shadowBlur=6;ctx.shadowOffsetY=3
 if(transformer(t)){
  rect(x-size,y-size,size*2,size*2,9,'white');rect(x-size+2.5,y-size+2.5,size*2-5,size*2-5,7,color)
 }else disk(x,y,size,color,'#fffef9',2.6)
 ctx.restore()
 if(city){
  if(bad)text('!',x,y+1,size*1.35,'white')
  else disk(x,y,size*.38,'#f8ffed')
  text(n.name,x,y-size-12,w<690?12:15,'#142d35','#fffef4')
 }else drawIcon(pending?'clock':t.icon,x,y,size*1.26,'white')
 if(!city&&ageOf(n,g)>=t.life-2)disk(x-size*.7,y-size*.72,5,'#ff815e','white',1.5)
 if(build&&build.line&&(!build.v||t.ports.includes(build.v)))disk(x+size*.7,y-size*.72,5,'#c7ff70','#1f453d',1.8)
 let val=''
 if(pending)val=Math.ceil((n.ready-g.tick)/24)+' Mon.'
 else if(!active(n,g))val='Aus'
 else if(layer==='demand'&&city)val=Math.round(s.demand)+' MW'
 else if(layer==='prod'&&!transformer(t))val=Math.round(city?s.roof:s.out)+' MW'
 else if(layer==='air'&&t.co2)val=(s.out*t.co2).toFixed(1)+' t/h'
 else if(layer==='noise'&&!city)val=(t.noise/20).toLocaleString('de-DE')+' km'
 else if(layer==='supply'&&city)val=Math.round((1-s.lack/s.demand)*100)+' %'
 else if(layer==='grid')val=t.ports.join('/')+' kV'
 else if(t.capacity)val=Math.round(n.soc/(s.cap||t.capacity)*100)+' %'
 else if(!city&&!transformer(t)&&layer==='terrain')val=Math.round(s.out)+' MW'
 if(val)tag(val,x,y+size+11,bad?'#bc4119':'#183638')
}
export function draw(g,r,layer,selected,build,time,playing){
 if(!bg)return
 ctx.setTransform(dpr,0,0,dpr,0,0)
 ctx.lineJoin=ctx.lineCap='round'
 const start=screen({x:0,y:0}),width=W*view.z,height=H*view.z
 ctx.fillStyle='#adc7b8';ctx.fillRect(0,0,w,h)
 if(start.y>0||start.y+height<h){
  ctx.save();ctx.globalAlpha=.48;ctx.scale(1,-1)
  if(start.y>0)ctx.drawImage(bg,start.x,-start.y,width,height)
  if(start.y+height<h)ctx.drawImage(bg,start.x,-start.y-height*2,width,height)
  ctx.restore()
 }
 ctx.drawImage(bg,start.x,start.y,width,height)
 const {m,h:hour,day}=r.c
 if(m===11||m<2){ctx.fillStyle='#edf6ff52';ctx.fillRect(0,0,w,h)}
 if(m>7&&m<11){ctx.fillStyle='#ffae3435';ctx.fillRect(0,0,w,h)}
 if(!day||hour===6||hour===18){
  ctx.fillStyle=day?'#f29a4f38':'#10234385';ctx.fillRect(0,0,w,h)
  if(!day)for(const t of towns){
   const {x,y}=screen(t)
   for(let i=1;i<=38;i++)disk(x+Math.cos(i*8)*i*t.r*view.z/38,y+Math.sin(i*8)*i*t.r*view.z/38,1.4,'#ffe997')
  }
 }
 if(['wind','solar','height','land'].includes(layer)){
  if(oldMode!==layer){overlay=resourceMap(layer);oldMode=layer}
  ctx.globalAlpha=.66;ctx.drawImage(overlay,start.x,start.y,width,height);ctx.globalAlpha=1
 }else if(layer!=='terrain'){ctx.fillStyle=layer==='grid'?'#102b40a8':'#e3ede57a';ctx.fillRect(0,0,w,h)}
 if(layer==='wind'){
  for(let i=0;i<230;i++){
   const x=(i*383+(playing?time*.025:0))%W,y=(i*197+19*Math.sin(x/90+i))%H
   const speed=site({x,y}).wind*r.c.wind
   const a=screen({x,y}),b={x:a.x+speed*30,y:a.y+Math.cos(x/90+i)*5}
   stroke([a,b],'#ffffffbd',1.5)
   stroke([{x:b.x-3,y:b.y-2},b,{x:b.x-3,y:b.y+2}],'#ffffffbd',1.2)
  }
 }
 for(const n of g.nodes){
  const s=r.stats[n.id],t=tech[n.type]
  if(layer==='demand'&&n.type==='city')heat(n,s.demand/62,125)
  if(layer==='prod'&&(s.out||s.roof))heat(n,(s.out||s.roof)/130,123)
  if(layer==='air'&&s.out*t.co2)heat(n,Math.min(1,s.out*t.co2/90),90+Math.min(s.out,130))
  if(layer==='supply'&&n.type==='city')heat(n,s.lack/s.demand,110)
  if(layer==='noise'&&t.noise)heat(n,t.noise/110,t.noise)
 }
 if(build){
  for(const n of [...towns,...reserves]){
   const {x,y}=screen(n),pad=n.base?(build.line?(build.v>=110?8:0):tech[build.type]?.noise||0):0
   if(n.base&&build.line&&build.v<110)continue
   if(n.base&&['home','small'].includes(build.type))continue
   disk(x,y,(n.r+pad)*view.z,'#ce40251f','#ae452c99',1.5)
  }
 }
 const grid=layer==='grid'||build?.line
 for(const l of g.lines){
  const pts=points(g,l).map(screen),flow=r.edges[l.id].flow,usage=Math.abs(flow)/lineCap(l)
  const color=grid&&l.v===20?'#18c6ff':colors[voltages.indexOf(l.v)]
  const lw=(l.v>=110?4:3)*Math.min(1.35,ratio)+(grid?1.5:0)
  stroke(pts,selected===l.id?'#edff73':usage>.998?'#fe4838':grid?'#10334d':'#fffbe6',lw+(selected===l.id?6:2.4))
  stroke(pts,color,lw)
  if(Math.abs(flow)>.01){
   ctx.setLineDash([2,19]);ctx.lineDashOffset=(playing?time/75:0)*(flow>0?-1:1)
   stroke(pts,'#ffffffea',1.8);ctx.setLineDash([])
  }
  if(layer==='grid'&&view.z>.85){
   const a=pts[0],b=pts[1];tag(Math.round(usage*100)+' %',(a.x+b.x)/2,(a.y+b.y)/2,usage>.98?'#bd4027':'#142c3c')
  }
 }
 if(build?.a){
  const pts=[getNode(g,build.a),...build.via,...(build.b?[getNode(g,build.b)]:[])].map(screen)
  stroke(pts,'#1b303a',6);ctx.setLineDash([7,5]);stroke(pts,'#d7ff70',3.5);ctx.setLineDash([])
  for(const p of pts.slice(1))disk(p.x,p.y,5,'white','#194134',2)
 }
 for(const n of g.nodes)marker(g,n,r,layer,selected===n.id||build?.a===n.id,build,time)
 if(build?.point){
  const p=screen(build.point);disk(p.x,p.y,20,'#142f37','#d5fd72',3);drawIcon(tech[build.type].icon,p.x,p.y,23,'white')
 }
 const km=view.z>2?1:view.z>1?2:4
 const scale=document.querySelector('#scale'),str=km+' km'
 if(scale.dataset.z!==String(view.z)){scale.dataset.z=view.z;scale.innerHTML=str+'<div style="width:'+km*20*view.z+'px"></div>'}
}
export function controls(tap,refresh){
 const pointers=new Map()
 let moved=false,origin
 const point=e=>({x:e.clientX,y:e.clientY})
 canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,point(e));moved=pointers.size>1;origin=point(e)
 }
 canvas.onpointermove=e=>{
  if(!pointers.has(e.pointerId))return
  const p=point(e),q=pointers.get(e.pointerId)
  if(!moved&&distance(p,origin)<5)return
  moved=true
  if(pointers.size===2){
   const other=[...pointers].find(([id])=>id!==e.pointerId)[1]
   zoom(distance(p,other)/Math.max(1,distance(q,other)),other)
  }else if(pointers.size===1){view.x-=(p.x-q.x)/view.z;view.y-=(p.y-q.y)/view.z;bounds()}
  pointers.set(e.pointerId,p);refresh()
 }
 canvas.onpointerup=e=>{
  if(!pointers.has(e.pointerId))return
  pointers.delete(e.pointerId);if(!moved&&!pointers.size)tap(world(point(e)))
 }
 canvas.onpointercancel=e=>{pointers.delete(e.pointerId);moved=true}
 canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.0015),point(e));refresh()}
 addEventListener('resize',()=>{resize();refresh()})
}
