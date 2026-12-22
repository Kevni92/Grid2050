import {studies,lock,advanceResearch} from './research.js'
import {planPath} from './routing.js'
import {towns,site,clamp,distance,voltages,ratings,routeError,lineQuote,river,W,H} from './world.js'
// Prices and accounts in millions of constant euros. One day represents one month.
export const tech={}
function define(id,name,icon,color,ports,mw,price,months,year,fuel=0,co2=0,noise=0,capacity=0,life=35){
 tech[id]={id,name,icon,color,ports,mw,price,months,year:studies[id]?.year??year,fuel,co2,noise,capacity,life:ports.length===2?65:life}
}
define('city','Ortsnetz','city','#183b43',[20,.4],0,0,0,1983)
define('coal','Kohlekraftwerk','factory','#5a5661',[110],175,158,22,1983,31,.96,100,0,50)
define('gas','Gaskraftwerk','flame','#dc6241',[110],110,84,10,1983,54,.43,75)
define('nuke','Kernkraftwerk','atom','#974cce',[380],420,650,65,1983,15,.01,155,0,55)
define('water','Laufwasserkraft','drop','#087cb5',[20],42,63,16,1983,4,0,25,0,60)
define('wind','Windpark','wind','#008369',[20],42,86,6,1991,1,0,61,0,25)
define('solar','Solarpark','sun','#d58e00',[20],48,112,4,2000,1,0,12,0,30)
define('bio','Biogasanlage','leaf','#4b8b2e',[20],26,36,7,1991,44,.12,55)
define('pump','Pumpspeicher','waves','#3666b8',[110],95,117,18,1983,0,0,35,760,60)
define('battery','Batteriepark','battery','#008d8b',[20],40,62,3,2005,0,0,18,160,15)
define('home','Quartierspeicher','battery','#13827a',[.4],10,12,2,2014,0,0,0,35,15)
define('h2','Wasserstoff','flask','#7652c2',[110],90,148,15,2025,0,0,52,2160,30)
define('tx','Umspannwerk','transform','#11685d',[110,20],180,14,2,1983)
define('big','Netzknoten','transform','#813f99',[380,110],440,36,6,1983)
define('small','Ortsnetztrafo','transform','#087b95',[20,.4],28,3,1,1983)
export const transformer=t=>t.id!=='city'&&t.ports.length>1
export const green=['solar','wind','water','bio']
export const projects=[
 ['Lindenfeld anschließen',10,'Lindenfeld fehlt der Anschluss. Prüfe den vorgeschlagenen Weg zum nächsten Umspannwerk und bestätige den Leitungsbau.'],
 ['Erstes Forschungsprojekt',5,'Wähle ein Projekt im Labor und lass die Zeit laufen. Abwärmenutzung spart sofort nach Abschluss Gas. Windmessungen und Solarzellen bereiten spätere Kraftwerke vor.'],
 ['Energie speichern',24,'Schließe einen Speicher an und lade ihn zu mindestens 40 %. Wir schlagen ein Flussufer und einen Anschluss vor. Der Modus „Abendspitze“ lädt den Speicher nachts aus dem Netz.'],
 ['Alle Orte versorgen',30,'Versorge alle acht Ortsnetze einen Spielmonat lang vollständig. Verstärke ausgelastete Leitungen und Ortsnetze.'],
 ['Saubere Energie',55,'Erreiche bei voller Versorgung einen Anteil von 60 % erneuerbarer Erzeugung für einen ganzen Monat.'],
 ['Ziel 2050',100,'Versorge im Jahr 2050 alle Orte einen Monat lang vollständig mit mindestens 80 % erneuerbarer Erzeugung.']
]
export const events=[
 [1983,'Pilotphase','Kohle dominiert. Erste Versuche mit Wind und Sonne im Labor.'],
 [1991,'Einspeisegesetz','Windparks und Biogas erforschbar. Erneuerbare erhalten Zuschüsse.'],
 [2000,'EEG','Solarparks erforschbar. Höhere Zuschüsse. Haushalte bauen Dach-PV.'],
 [2005,'Emissionshandel','CO₂ kostet Geld. Batterieparks erforschbar.'],
 [2010,'Elektromobilität','Abends steigt der Ladebedarf. Erste Wärmepumpen erhöhen die Winterlast.'],
 [2014,'Heimspeicher','Haushalte puffern Solarstrom. Quartierspeicher erforschbar.'],
 [2022,'Gaspreisschock','Zwei Jahre lang kostet Gas das Doppelte. Die EEG-Umlage entfällt.'],
 [2025,'Sektorkopplung','Wasserstoff erforschbar. Steuerbare Ladezeiten verfügbar.'],
 [2032,'Bidirektionales Laden','Vernetzte Elektroautos können Haushalte abends versorgen.'],
 [2050,'Zieljahr erreicht','Schließe deinen letzten Auftrag ab oder betreibe das Netz weiter.']
]
export const year=g=>1983+Math.floor(g.tick/288)
export const funds=(g,price)=>g.cash>=price
export function cost(g,t){
 const y=year(g)-1983
 const factor=({wind:Math.max(.45,1-y*.013),solar:Math.max(.21,1-y*.021),battery:Math.max(.4,1-(y-22)*.032)})[t.id]??1
 return t.price*factor
}
export function makeNode(g,type,x,y,extra={}){
 let t=tech[type]
 return {id:g.next++,type,x,y,ready:g.tick,born:g.tick,level:1,enabled:true,soc:0,lease:0,...extra}
}
export const getNode=(g,id)=>g.nodes.find(n=>n.id===id)
export function connection(g,a,b,v,via=[]){
 const src=getNode(g,a),dst=getNode(g,b)
 if(!src||!dst||a===b)return {error:'Wähle zwei verschiedene Anschlüsse.'}
 if(![src,dst].every(n=>tech[n.type].ports.includes(v)))return {error:'Spannungen passen nicht. Setze einen Trafo dazwischen.'}
 if(g.lines.some(l=>l.v===v&&[l.a,l.b].includes(a)&&[l.a,l.b].includes(b)))return {error:'Leitung vorhanden. Tippe sie zum Verstärken an.'}
 const path=[src,...via,dst],error=routeError(path,v)
 return {a,b,v,via,level:1,...lineQuote(path,v),error}
}
export function wire(g,a,b,v,via=[]){
 const l=connection(g,a,b,v,via)
 if(l.error)return l.error
 if(!funds(g,l.price))return 'Budget zu niedrig'
 g.cash-=l.price;g.lines.push({...l,id:g.next++})
}
// Defined corridors link the substations around the valley; distribution lines fan out locally.
const corridors=[
 [9,10,110,[[782,565]]],[10,11,110,[[869,500]]],
 [11,12,110,[[927,412],[927,470],[993,536]]],[9,14,110,[[598,353]]],
 [10,1,20,[[745,528],[724,528]]],[10,4,20,[[715,654],[642,654]]],
 [10,3,20,[[858,576]]],[14,5,20,[[526,356]]],[14,8,20,[[566,241]]],
 [3,6,20,[[1013,571]]],[13,3,20,[]],[13,7,20,[[1041,841]]]
]
export function migrate(g){
 if(!g.done){
  g.done=[];g.lab=null
  // Only original cables retain the original IDs. Never replace custom connections.
  corridors.forEach(([a,b,v,points],i)=>{
   const l=g.lines.find(l=>l.id===15+i&&l.a===a&&l.b===b)
   if(l&&!g.nodes.some(n=>n.id>26&&points.some(([x,y])=>distance(n,{x,y})<24))){
    l.via=points.map(([x,y])=>({x,y}))
    l.km=lineQuote([getNode(g,a),...l.via,getNode(g,b)],v).km
   }
  })
 }
 return g
}
export function plan(g,a,b,stops=[],preferred){
 const src=getNode(g,a),dst=getNode(g,b)
 if(!src||!dst||a===b)return {error:'Wähle zwei verschiedene Anschlüsse.'}
 const options=tech[src.type].ports.filter(v=>tech[dst.type].ports.includes(v))
 if(!options.length)return {error:'Kein gemeinsamer Anschluss. Baue einen Trafo zwischen '+tech[src.type].ports.join('/')+' und '+tech[dst.type].ports.join('/')+' kV.'}
 const v=preferred??options.find(v=>!g.lines.some(l=>l.v===v&&[l.a,l.b].includes(a)&&[l.a,l.b].includes(b)))??options[0]
 const path=planPath(src,dst,v,stops)
 if(path.error)return path
 return {...connection(g,a,b,v,path.via),options}
}
export function suggest(g,n){
 // Search from the existing central system, excluding the new node.
 const linked=new Set(g.nodes.filter(p=>p.id!==n.id&&p.type!=='city'&&active(p,g)&&!tech[p.type].capacity&&!transformer(tech[p.type])&&g.lines.some(l=>l.a===p.id||l.b===p.id)).map(p=>p.id))
 const queue=[...linked]
 for(const id of queue)for(const l of g.lines){
  const next=l.a===id?l.b:l.b===id?l.a:null
  if(next&&next!==n.id&&!linked.has(next)&&active(getNode(g,next),g)){
   linked.add(next);queue.push(next)
  }
 }
 const choices=g.nodes.filter(p=>linked.has(p.id)&&tech[n.type].ports.some(v=>tech[p.type].ports.includes(v)))
   .sort((a,b)=>distance(a,n)-distance(b,n))
 let best=null
 for(const p of choices){
  if(best&&distance(n,p)>best.km*20)break
  const q=plan(g,n.id,p.id)
  if(!q.error&&(!best||q.km<best.km))best=q
 }
 return best
}
export function fresh(){
 const g={tick:9,done:[],lab:null,next:1,nodes:[],lines:[],cash:230,loans:[],goal:0,streak:0,smart:false,history:[],policy:'normal',accounts:{},previous:null}
 g.nodes=towns.map(t=>makeNode(g,'city',t.x,t.y,t))
 for(const [id,x,y] of [['coal',598,565],['tx',793,576],['tx',869,354],['gas',1065,536],['water',river(735)-19,735],['tx',526,281]]){
  g.nodes.push(makeNode(g,id,x,y))
 }
 for(const [a,b,v,points] of corridors){
  const error=wire(g,a,b,v,points.map(([x,y])=>({x,y})))
  if(error)throw Error(error+' '+a+' '+b)
 }
 g.cash=230;return g
}
export function quote(g,type,p,buy=false){
 const t=tech[type],loc=site(p),land=loc.land==='Wald'?4:loc.land==='Gebirge'?5:2
 const rent=buy?0:land*.05,price=cost(g,t)+(buy?land:0)
 let error=''
 if(lock(g,type))error=lock(g,type)
 else if(p.x<12||p.y<12||p.x>W-12||p.y>H-12)error='Außerhalb der Karte'
 else if(loc.reserve)error='Naturschutzgebiet'
 else if(loc.rd<0)error='Wähle das Ufer statt der Wasserfläche.'
 else if(g.nodes.some(n=>distance(p,n)<32))error='Hier steht bereits ein Gebäude.'
 else if(towns.some(n=>distance(n,p)<n.r+t.noise)&&!['small','home'].includes(type))error='Wohngebiet zu nah · Abstand '+(t.noise/20).toLocaleString('de-DE')+' km ab Ortsrand'
 else if(['water','nuke','pump'].includes(type)&&loc.rd>32)error='Ein Standort am Fluss ist nötig.'
 else if(type==='pump'&&loc.h<.24)error='Am Ufer fehlt Gefälle. Suche weiter im Gebirge.'
 else if(loc.h>.82&&!['wind','pump'].includes(type))error='Hang zu steil'
 else if(!funds(g,price))error='Budget zu niedrig. Prüfe einen Kredit.'
 return {price,rent,loc,error}
}
export function place(g,type,p,buy){
 const q=quote(g,type,p,buy)
 if(q.error)return q.error
 const ready=g.tick+tech[type].months*24
 g.cash-=q.price
 const n=makeNode(g,type,p.x,p.y,{ready,born:ready,lease:q.rent})
 g.nodes.push(n);return n
}
export const lineCap=l=>ratings[voltages.indexOf(l.v)]*l.level
export function capacity(n,g){
 const t=tech[n.type],age=Math.max(0,(g.tick-n.born)/288)
 return t.capacity*(t.life===15?Math.max(.65,1-.018*age):1)
}
export const ageOf=(n,g)=>Math.max(0,(g.tick-n.born)/288)
export const active=(n,g)=>n.enabled&&n.ready<=g.tick&&ageOf(n,g)<tech[n.type].life
export function clock(g){
 const y=year(g),h=g.tick%24,m=Math.floor(g.tick/24)%12
 const winter=Math.cos(m*Math.PI/6),half=6-2*winter
 const sun=Math.max(0,Math.cos(Math.PI*(h-12)/2/half))*(.78-.22*winter)
 const wind=clamp(.55+.29*Math.sin(g.tick*.061)+.15*Math.sin(g.tick*.176)+.12*winter,.07,1)
 const gas=(54+15*Math.sin(g.tick/125))*(y===2022||y===2023?2:1),coal=31+6*Math.cos(g.tick/170)
 const carbon=y<2005?0:Math.min(180,(y-2004)*4)*(g.policy==='green'?1.5:1)
 return {y,h,m,winter,sun,wind,gas,coal,carbon,day:Math.abs(h-12)<half}
}
export function adoption(g){
 const y=year(g),rate=g.policy==='green'?1.25:g.policy==='cheap'?.8:1
 return {pv:clamp((y-1999)*.015*rate,0,.8),ev:clamp((y-2009)*.021*rate),hp:clamp((y-2009)*.016*rate),bat:clamp((y-2013)*.016*rate),v2g:g.smart?clamp((y-2031)*.025):0}
}
function households(n,g,c,a){
 const {h,winter,y}=c
 const night=h<6,evening=h>=17&&h<22
 const ev=a.ev*(g.smart?(night?.54:.06):(evening?.76:.05))
 const industry=n.industry||0
 const usage=(night?.58:evening?1.18:.91)+.12*winter+ev+a.hp*(.32+.32*winter)
 const demand=n.base*(1+(y-1983)*.005)*(usage*(1-industry)+industry*(h>=6&&h<18?1.3:.88))
 const roof=n.base*(1-industry)*a.pv*2*c.sun*site(n).sun
 const cap=n.base*(1-industry)*(a.bat*2.7+a.v2g*4)
 const local=Math.min(n.soc,Math.max(0,demand-roof),cap*.3)
 const charge=Math.max(0,Math.min(cap-n.soc,roof-demand,cap*.35))
 return {demand,roof,local,charge,net:demand-roof-local+charge,cap}
}
// Bidirectional cable edges share one capacity. Conversion happens only through a transformer edge.
export function solve(g){
 const c=clock(g),ad=adoption(g),graph=new Map(),edges={},stats={},sources=[],loads=[],stores=[]
 const port=(n,v)=>n.id+'@'+v
 function edge(a,b,cap,id){
  const e={a,b,cap,flow:0}
  for(const key of [a,b]){if(!graph.has(key))graph.set(key,[]);graph.get(key).push(e)}
  edges[id]=e
 }
 let demand=0,local=0,fixed=0,pollution=0
 for(const n of g.nodes){
  const t=tech[n.type],s=stats[n.id]={out:0,used:0,want:0,available:0,add:0},at=port(n,t.ports[0])
  if(n.type==='city'){
   const home=households(n,g,c,ad)
   Object.assign(s,home);demand+=s.demand;local+=s.demand-Math.max(s.net,0);s.add=s.charge*.92-s.local
   const dest='city'+n.id
   edge(at,dest,55*n.level,n.id);edge(port(n,.4),dest,15*n.level,'lv'+n.id)
   if(s.net>0){s.want=s.net;loads.push({at:dest,s,n})}
   else {s.available=-s.net;sources.push({at:dest,s,n,rate:0})}
   continue
  }
  fixed+=n.lease
  if(n.ready>g.tick)continue
  fixed+=t.price*(n.enabled?.019:.005)*(1+Math.max(0,ageOf(n,g)-20)*.025)*n.level
  if(!active(n,g))continue
  if(transformer(t)){edge(at,port(n,t.ports[1]),t.mw*n.level,n.id);continue}
  if(t.capacity){s.cap=capacity(n,g);stores.push({at,n,s,t});continue}
  const loc=site(n)
  const factor=({wind:clamp(c.wind*loc.wind*1.65),solar:c.sun*loc.sun,water:.76+.16*Math.cos((c.m-3)*Math.PI/6)})[n.type]??1
  s.available=t.mw*factor
  const efficiency=n.type==='gas'&&g.done.includes('gasHeat')?.85:1
  const rate=(({gas:c.gas,coal:c.coal})[n.type]??t.fuel)*efficiency
  s.co2=t.co2*efficiency
  sources.push({at,s,n,rate:rate+c.carbon*s.co2})
 }
 for(const l of g.lines){
  edge(l.a+'@'+l.v,l.b+'@'+l.v,lineCap(l),l.id)
  fixed+=l.price*.014*l.level
 }
 // Shortest available path dispatch, with reverse flows allowed.
 function send(src,dst,limit){
  const previous=new Map([[src,null]]),queue=[src]
  for(let i=0;i<queue.length&&!previous.has(dst);i++){
   const a=queue[i]
   for(const e of graph.get(a)||[]){
    const sign=e.a===a?1:-1,b=sign>0?e.b:e.a
    if(previous.has(b)||e.cap-sign*e.flow<1e-6)continue
    previous.set(b,{a,e,sign});queue.push(b)
   }
  }
  if(!previous.has(dst))return 0
  let amount=limit
  for(let p=previous.get(dst);p;p=previous.get(p.a))amount=Math.min(amount,p.e.cap-p.sign*p.e.flow)
  for(let p=previous.get(dst);p;p=previous.get(p.a))p.e.flow+=amount*p.sign
  return amount
 }
 function supply(src){
  for(const d of loads){
   while(src.s.available-src.s.out>1e-6&&d.s.want-d.s.used>1e-6){
    const v=send(src.at,d.at,Math.min(src.s.available-src.s.out,d.s.want-d.s.used))
    if(v<1e-6)break
    src.s.out+=v;d.s.used+=v
   }
  }
 }
 sources.sort((a,b)=>a.rate-b.rate)
 for(const src of sources.filter(p=>p.rate<12))supply(src)
 for(const st of stores){
  st.s.available=Math.min(st.n.soc,st.t.mw)
  if(st.n.mode!=='hold'&&(st.n.mode!=='peak'||(c.h>=17&&c.h<22)))supply(st)
  st.s.add=-st.s.out
 }
 for(const src of sources.filter(p=>p.rate>=12))supply(src)
 for(const st of stores){
  if(st.s.out>0)continue
  const eff=st.t.id==='pump'?.8:st.t.id==='h2'?.42:.91
  let remaining=Math.min(st.t.mw,Math.max(0,st.s.cap-st.n.soc)/eff)
  for(const src of sources.filter(p=>p.rate<12||(st.n.mode==='peak'&&c.h<6))){
   const v=send(src.at,st.at,Math.min(remaining,src.s.available-src.s.out))
   src.s.out+=v;st.s.add+=v*eff;remaining-=v
  }
 }
 let generation=0,fuel=0,renew=0,short=0,grant=0
 for(const {n,s,rate} of sources){
  if(n.type==='city')continue
  generation+=s.out;fuel+=s.out*(rate-c.carbon*s.co2)
  pollution+=s.out*s.co2
  if(green.includes(n.type)){renew+=s.out;grant+=s.out*(c.y>=2000?15:c.y>=1991?8:0)}
 }
 for(const n of g.nodes.filter(n=>n.type==='city')){
  const s=stats[n.id];s.lack=Math.max(0,s.want-s.used);short+=s.lack
  generation+=s.roof;renew+=s.roof
 }
 const scale=8760/288/1e6,sold=Math.max(0,demand-short-local),tariff=g.policy==='cheap'?94:115
 const accounts={sales:sold*tariff*scale,grant:grant*scale,fuel:-fuel*scale,carbon:-pollution*c.carbon*scale,
  fixed:-fixed/288,concession:-sold*3*scale,powerTax:c.y>=1999?-sold*2*scale:0,
  eeg:c.y>=2000&&c.y<2022?-sold*6*scale:0,kwk:c.y>=2002?-sold*.6*scale:0,
  offshore:c.y>=2013?-sold*.8*scale:0,network:c.y>=2012?-sold*1.1*scale:0,
  outage:-short*180*scale,smart:g.smart?-2/288:0}
 return {c,ad,stats,edges,demand,short,generation,renew,accounts,pollution,share:renew/(generation||1),supply:1-short/(demand||1)}
}
export function loan(g,amount){
 if(amount<=0||g.loans.reduce((a,l)=>a+l.left,0)+amount>750)return false
 g.loans.push({left:amount,rate:.045,term:2880});g.cash+=amount;return true
}
export const sum=a=>Object.values(a).reduce((x,y)=>x+y,0)
export function tick(g){
 const r=solve(g),a=r.accounts
 for(const n of g.nodes){
  const s=r.stats[n.id]
  if(s.cap!==undefined)n.soc=clamp(n.soc+s.add,0,s.cap)
 }
 const prev=g.accounts
 a.interest=0;a.repayment=0
 for(const l of g.loans){
  a.interest-=l.left*l.rate/288
  const part=l.left/l.term--;a.repayment-=part;l.left-=part
 }
 g.loans=g.loans.filter(l=>l.term>0)
 for(const [k,v] of Object.entries(a))prev[k]=(prev[k]||0)+v
 g.cash+=sum(a)
 g.tick++
 const finished=advanceResearch(g)
 const met=[r.stats[2]?.lack<.01,g.done.length>0,
  g.nodes.some(n=>tech[n.type].capacity&&n.soc>=capacity(n,g)*.4),r.short<.01,
  r.short<.01&&r.share>=.6,r.c.y>=2050&&r.short<.01&&r.share>=.8][g.goal]
 g.streak=met?g.streak+1:0
 let message=''
 if(g.goal<projects.length&&g.streak>=(g.goal<3?1:24)){
  const [name,bonus]=projects[g.goal++];g.cash+=bonus;g.streak=0;message=name+' · +'+bonus+' Mio. €'
 }
 if(g.tick%288===0){
  prev.tax=-Math.max(0,sum(prev)-prev.repayment)*.25;g.cash+=prev.tax
  g.previous=prev;g.accounts={};g.history.push({y:r.c.y,net:sum(prev)})
  g.history=g.history.slice(-12)
  const aging=g.nodes.filter(n=>n.type!=='city'&&Math.ceil(tech[n.type].life-ageOf(n,g))===2)
  if(aging.length)message=aging.length+' Anlage(n) bald am Lebensende. Prüfe „Wandel“.'
  const event=events.find(e=>e[0]===year(g))
  if(event)message=event[1]+' · '+event[2]
 }
 return [finished,message].filter(Boolean).join(" · ")
}

// Compare one upgrade at a time against the same hour. Never advance the real save.
export function bottlenecks(g){
 const sim=JSON.parse(JSON.stringify(g))
 let result=solve(sim),ahead=0
 while(result.short<.01&&ahead<24){
  tick(sim);ahead++;result=solve(sim)
 }
 const fixes=[]
 const outages=sim.nodes.filter(n=>result.stats[n.id].lack>.01).map(n=>({id:n.id,lack:result.stats[n.id].lack}))
 if(outages.length){
  for(const item of [...sim.nodes,...sim.lines]){
   const edge=result.edges[item.id]
   if(!edge||Math.abs(edge.flow)<edge.cap-.001)continue
   const asset=item.type?getNode(g,item.id):g.lines.find(l=>l.id===item.id)
   const price=upgradeCost(asset)
   item.level++
   const saved=result.short-solve(sim).short
   item.level--
   if(saved>.01)fixes.push({asset,saved,price})
  }
 }
 return {ahead,short:result.short,outages,fixes:fixes.sort((a,b)=>b.saved-a.saved),clock:result.c}
}
export const upgradeCost=item=>!item.type?item.price*.7:item.type==='city'?6:tech[item.type].price*.65
