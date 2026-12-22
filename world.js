// Fixed world coordinates. The renderer and placement rules sample the same fields.
export const W=1600,H=1120, clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n))
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
export function segment(p,a,b){
 const dx=b.x-a.x,dy=b.y-a.y,t=clamp(((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1))
 return Math.hypot(p.x-a.x-dx*t,p.y-a.y-dy*t)
}
export function random(seed){
 return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
}
const rng=random(827), noiseMap=Float32Array.from({length:65536},rng)
export function noise(x,y,s){
 x=x/s+256;y=y/s+256
 const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g)
 const k=(i+j*256)&65535
 return ((1-u)*noiseMap[k]+u*noiseMap[(k+1)&65535])*(1-v)+v*((1-u)*noiseMap[(k+256)&65535]+u*noiseMap[(k+257)&65535])
}
export const river=y=>805+81*Math.sin(y*.0102+.5)+37*Math.sin(y*.021-1)+11*Math.cos(y*.049)+.19*(y-560)
export const creek=x=>444+48*Math.cos(x*.012)+16*Math.cos(x*.029)+.22*(x-720)
export const stream=x=>618+32*Math.sin(x*.019)+63*Math.cos(x*.008)-.27*(x-950)
export const riverDist=(x,y)=>Math.min(Math.abs(x-river(y))-10,x<river(y)?Math.abs(y-creek(x))-4:Math.abs(y-stream(x))-5)
export const towns=[
 {x:682,y:486,name:'Falkenau',r:50,base:44},
 {x:990,y:405,name:'Lindenfeld',r:37,base:27},
 {x:933,y:651,name:'Rheindorf',industry:.35,r:42,base:35},
 {x:619,y:677,name:'Bergheim',r:32,base:22},
 {x:497,y:385,name:'Westtal',industry:.55,r:35,base:24},
 {x:1163,y:571,name:'Ostheim',industry:.7,r:34,base:28},
 {x:1085,y:841,name:'Weiden',r:35,base:25},
 {x:663,y:241,name:'Steinbach',r:28,base:16}
]
export const reserves=[{x:361,y:567,r:75},{x:1200,y:297,r:74},{x:756,y:874,r:49}]
export function elevation(x,y){
 const u=x+(noise(x,y,128)-.5)*133,v=y+(noise(x+30,y,113)-.5)*130
 const a=(u-322+.34*(v-480))/188,b=(v-450)/540,c=(u-1268+.48*(v-480))/216,d=(v-210)/373
 const e=(u-1143-.33*(v-1000))/302,f=(v-1100)/216
 const mass=Math.exp(-a*a-b*b)+Math.exp(-c*c-d*d)+Math.exp(-e*e-f*f)
 const ridge=s=>1-Math.abs(2*noise(u,v,s)-1)
 return clamp((.09+.13*noise(x,y,120)+mass*(.23+.46*ridge(128)+.21*ridge(61)+.10*ridge(24)+.05*ridge(9)))*(.56+.44*clamp(riverDist(x,y)/75)))
}
export function site({x,y}){
 const h=elevation(x,y),rd=riverDist(x,y)
 const wind=clamp(.24+h*.72+noise(x,y,153)*.47-.08)
 const sun=clamp(.48+.25*y/H+noise(x-62,y,170)*.26-.34*h)
 const city=towns.some(t=>distance({x,y},t)<t.r)
 const reserve=reserves.some(t=>distance({x,y},t)<t.r)
 const land=rd<0?'Gewässer':city?'Wohngebiet':reserve?'Schutzgebiet':h>.63?'Gebirge':h>.32||noise(x,y,79)>.72?'Wald':'Acker'
 return {h,rd,wind,sun,land,city,reserve}
}
export const voltages=[.4,20,110,380], ratings=[15,75,215,560], colors=['#07b2e8','#006695','#f5821d','#bb3bca']
export function routeError(points,voltage){
 for(let i=1;i<points.length;i++){
  const a=points[i-1],b=points[i]
  if(voltage>=110&&towns.some(t=>segment(t,a,b)<t.r+8))return 'Hochspannung über Wohngebiet. Setze einen Zwischenpunkt außerhalb.'
  if(reserves.some(r=>segment(r,a,b)<r.r))return 'Die Trasse führt durch ein Schutzgebiet.'
 }
 return ''
}
export function lineQuote(points,v){
 const length=points.slice(1).reduce((s,p,i)=>s+distance(p,points[i]),0)
 return {km:length/20,price:.15+length/20*[.12,.25,.58,1.05][voltages.indexOf(v)]}
}
