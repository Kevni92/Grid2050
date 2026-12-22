import {towns,reserves,distance,segment,routeError,lineQuote} from './world.js'

// Visibility graph. Use tangent-like segments around settlement and reserve buffers.
// Exempt an endpoint settlement only for its own distribution connection.
export function route(a,b,v){
 const blocks=[...reserves,...towns.filter(t=>v>=110||[a,b].every(p=>distance(t,p)>t.r+4))]
   .map(t=>({...t,r:t.r+(t.base?(v>=110?10:4):2)}))
 const clear=(a,b)=>blocks.every(t=>segment(t,a,b)>=t.r)
 if(clear(a,b))return []
 const points=[a,b]
 for(const t of blocks)for(let i=0;i<12;i++){
  const angle=i*Math.PI/6
  const p={x:t.x+Math.cos(angle)*(t.r+6),y:t.y+Math.sin(angle)*(t.r+6)}
  if(clear(p,p))points.push(p)
 }
 const prev=[],seen=new Set(),cost=points.map(()=>Infinity)
 cost[0]=0
 while(true){
  let k=-1,best=Infinity
  for(let i=0;i<points.length;i++){
   if(!seen.has(i)&&cost[i]<best){k=i;best=cost[i]}
  }
  if(k<0)return null
  if(k===1)break
  seen.add(k)
  for(let i=1;i<points.length;i++){
   if(seen.has(i))continue
   const score=best+distance(points[k],points[i])+8 // avoid needless bends
   if(score<cost[i]&&clear(points[k],points[i])){prev[i]=k;cost[i]=score}
  }
 }
 const via=[]
 for(let i=prev[1];i;i=prev[i])via.unshift(points[i])
 return via
}
export function planPath(src,dst,v,stops=[]){
 const path=[src]
 for(const next of [...stops,dst]){
  const via=route(path.at(-1),next,v)
  if(!via)return {error:'Keine freie Trasse. Prüfe den Abstand zum Wohn- oder Schutzgebiet.'}
  path.push(...via,next)
 }
 return {via:path.slice(1,-1),v,...lineQuote(path,v),error:routeError(path,v)}
}
