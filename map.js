import {facility} from './scenery.js'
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
 priorView=null
 resize()
 view.x=815;view.y=540
 view.z=Math.max(min,Math.min(w/(w<800?545:1050),h/864));bounds()
}
export function focus(p,detail=false){
 view.x=p.x;view.y=p.y
 view.z=Math.max(view.z,1.3)
 if(detail&&w<690)view.y+=h*.125/view.z
 bounds()
}
let priorView=null
export function restoreView(){
 if(priorView){Object.assign(view,priorView);priorView=null;bounds()}
}
export function frameRoute(points,footer){
 priorView??={...view}
 const xs=points.map(p=>p.x),ys=points.map(p=>p.y)
 const left=w<800?0:430,bottom=w<800?footer:0,top=w<800?142:126
 const dx=Math.max(...xs)-Math.min(...xs),dy=Math.max(...ys)-Math.min(...ys)
 view.z=clamp(Math.min((w-left-96)/(dx||1),(h-top-bottom-84)/(dy||1)),min,1.65)
 view.x=(Math.min(...xs)+Math.max(...xs))/2-left/2/view.z
 view.y=(Math.min(...ys)+Math.max(...ys))/2+(bottom-top)/2/view.z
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
 rect(x-width/2,y-9,width,18,1,color);text(value,x,y+.5,11,'white')
}
function marker(g,n,r,layer,selected,build,time){
 const t=tech[n.type],s=r.stats[n.id],city=n.type==='city',bad=s.lack>.01
 const {x,y}=screen(n),pending=n.ready>g.tick
 const size=city?9:16,k=clamp(view.z*1.14,.79,1.35)
 if(x< -80||x>w+80||y< -60||y>h+70)return
 if(selected||bad){
  const radius=selected?24:15+Math.sin(time/460)*2
  disk(x,y,radius,bad?'#db360f44':'#fff1c65e',bad?'#d04416':'#f54d15',2)
 }
 const suitable=build?.line&&build.a&&t.ports.some(v=>tech[getNode(g,build.a).type].ports.includes(v))
 if(suitable&&!selected&&!build.b)disk(x,y,city?12:21,'#fff9e943','#1b5747',2)
 if(city){
  disk(x,y,bad?10:5,bad?'#c8320e':'#fffbdf',bad?'#fff9ed':'#333935',2)
  if(bad)text('!',x,y+1,15,'#fff9ed')
  else disk(x,y,2,'#333935')
  const labelY=y-(bad?24:17)
  const fontSize=clamp(11+view.z*3,12,17)
  ctx.font='bold '+fontSize+'px Georgia, serif';ctx.textAlign='center';ctx.textBaseline='middle'
  const tw=ctx.measureText(n.name).width
  if(x>=0&&x<w){
   const tx=clamp(x,tw/2+5,w-tw/2-5)
   ctx.lineWidth=3.8;ctx.strokeStyle='#fffae5';ctx.strokeText(n.name,tx,labelY)
   ctx.fillStyle=bad?'#9c2c0a':'#242822';ctx.fillText(n.name,tx,labelY)
  }
 }else{
  ctx.save()
  if(!active(n,g))ctx.globalAlpha=.66
  facility(ctx,n.type,x,y,k,time)
  ctx.restore()
  if(ageOf(n,g)>=t.life-2)tag('!',x+14,y-18,'#ca4823')
 }
 let val=''
 if(pending)val=Math.ceil((n.ready-g.tick)/24)+' Mon.'
 else if(!active(n,g))val='Aus'
 else if(bad&&layer==='terrain')val='−'+Math.ceil(s.lack)+' MW'
 else if(layer==='demand'&&city)val=Math.round(s.demand)+' MW'
 else if(layer==='prod'&&!transformer(t))val=Math.round(city?s.roof:s.out)+' MW'
 else if(layer==='air'&&t.co2)val=(s.out*(s.co2??t.co2)).toFixed(1)+' t/h'
 else if(layer==='noise'&&!city)val=(t.noise/20).toLocaleString('de-DE')+' km'
 else if(layer==='supply'&&city)val=Math.round((1-s.lack/s.demand)*100)+' %'
 else if(layer==='grid'&&!city)val=t.ports.join('/')+' kV'
 else if(t.capacity)val=Math.round(n.soc/(s.cap||t.capacity)*100)+' %'
 else if(!city&&layer==='terrain'&&view.z>1.17)val=transformer(t)?t.name:t.name+' · '+Math.round(s.out)+' MW'
 if(val)tag(val,x,y+size+8,bad?'#be350f':'#28342d')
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
 if(m===11||m<2){ctx.fillStyle='#f2f4ff24';ctx.fillRect(0,0,w,h)}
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
  if(layer==='air'&&s.out*(s.co2??t.co2))heat(n,Math.min(1,s.out*(s.co2??t.co2)/90),90+Math.min(s.out,130))
  if(layer==='supply'&&n.type==='city')heat(n,s.lack/s.demand,110)
  if(layer==='noise'&&t.noise)heat(n,t.noise/110,t.noise)
 }
 if(build&&!build.route&&!build.b){
  for(const n of [...towns,...reserves]){
   const {x,y}=screen(n),pad=n.base?(build.line?(build.v>=110?8:0):tech[build.type]?.noise||0):0
   if(n.base&&build.line&&(!build.v||build.v<110))continue
   if(n.base&&['home','small'].includes(build.type))continue
   disk(x,y,(n.r+pad)*view.z,'#ce40251f','#ae452c99',1.5)
  }
 }
 const grid=layer==='grid'&&!build?.b&&!build?.route
 for(const l of g.lines){
  const pts=points(g,l).map(screen),flow=r.edges[l.id].flow,usage=Math.abs(flow)/lineCap(l)
  const major=l.v>=110,highlight=selected===l.id
  const color=grid&&l.v===20?'#18c6ff':colors[voltages.indexOf(l.v)]
  if(!grid&&!highlight){
   ctx.save()
   ctx.globalAlpha=build?.line||build?.route?0.45:layer==='terrain'?.91:.48
   stroke(pts,'#fffae2cf',major?3.4:2.6)
   if(!major)ctx.setLineDash([5,3])
   stroke(pts,major?'#495052':'#245878',major?1.7:1.35)
   ctx.setLineDash([])
   if(major)for(let i=1;i<pts.length;i++){
    const a=pts[i-1],b=pts[i],len=distance(a,b),count=Math.round(len/56)
    for(let j=0;j<count;j++){
     const x=a.x+(b.x-a.x)*(j+.5)/count,y=a.y+(b.y-a.y)*(j+.5)/count
     drawIcon('tower',x,y-4,13,'#fff9dc');drawIcon('tower',x,y-4,11,'#3e4749')
    }
   }
   ctx.restore()
   continue
  }
  const lw=major?4:3
  stroke(pts,highlight?'#faf5d8':usage>.998?'#fe4838':'#10334d',lw+(highlight?5:2))
  stroke(pts,color,lw)
  if(Math.abs(flow)>.01){
   ctx.setLineDash([3,18]);ctx.lineDashOffset=(playing?time/75:0)*(flow>0?-1:1)
   stroke(pts,'#ffffffea',1.8);ctx.setLineDash([])
  }
  if(grid&&view.z>.85){
   const mid=pts.slice(1).map((b,i)=>({a:pts[i],b,len:distance(pts[i],b)})).sort((a,b)=>b.len-a.len)[0]
   const {a,b}=mid;tag(Math.round(usage*100)+' %',(a.x+b.x)/2,(a.y+b.y)/2,usage>.98?'#bd4027':'#142c3c')
  }
 }
 if(build?.a||build?.route){
  const route=build.route||build
  const pts=[build.point||getNode(g,route.a),...route.via,...(route.b?[getNode(g,route.b)]:[])].map(screen)
  stroke(pts,'#fff9e5',7);ctx.setLineDash([8,5]);stroke(pts,'#ee4912',4.5);ctx.setLineDash([])
  for(const p of pts.slice(1))disk(p.x,p.y,5,'white','#194134',2)
 }
 for(const n of g.nodes)marker(g,n,r,layer,selected===n.id||build?.a===n.id||build?.b===n.id||build?.route?.b===n.id,build,time)
 if(build?.point){
  const p=screen(build.point);disk(p.x,p.y,20,'#142f37','#ff6738',3);drawIcon(tech[build.type].icon,p.x,p.y,23,'white')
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
