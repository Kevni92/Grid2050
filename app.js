import {studies,lock,research,researchError} from './research.js'
import {bottlenecks,upgradeCost,tech,events,projects,year,cost,plan,migrate,suggest,wire,place,quote,ageOf,transformer,lineCap,getNode,solve,loan,sum,tick,fresh} from './engine.js'
import {W,H,voltages,colors,site} from './world.js'
import {icon} from './icons.js'
import {initMap,draw,controls,restoreView,frameRoute,focus,reset,zoom,hit,hitLine} from './map.js'
const $=id=>document.getElementById(id)
const num=(n,d=1)=>n.toLocaleString('de-DE',{minimumFractionDigits:d,maximumFractionDigits:d})
const money=n=>num(n)+' Mio. €',mw=n=>num(n)+' MW',pct=n=>num(n*100,0)+' %'
const key='grid2050-v1'
let game
try{game=JSON.parse(localStorage.getItem(key))}catch{}
if(!game?.nodes)game=fresh()
let g=migrate(game),r=solve(g),speed=0,layer='terrain',panel='',selected=null,build=null,buy=false,toastTimer,dirty=true,last=0,acc=0,painted=0,infoPoint,pausedByTool=false
const layers={
 terrain:['Gelände','hill','Relief, Flüsse und Orte'],grid:['Stromnetz','tower','Leitungen und Auslastung'],wind:['Wind','wind','Windpotenzial an Land'],solar:['Sonne','sun','Jährliches Solarpotenzial'],demand:['Verbrauch','demand','Bedarf der Orte'],prod:['Erzeugung','bolt','Einspeisung in MW'],supply:['Versorgung','city','Regionale Engpässe'],land:['Flächen','leaf','Nutzung und Schutzgebiete'],height:['Höhen','hill','Geländehöhe'],air:['Luft','cloud','CO₂ und Belastungszonen'],noise:['Lärm','alert','Abstand zu Wohngebieten']
}
const nav=[['plants','factory','Bauen'],['grid','tower','Netz'],['lab','flask','Forschung'],['money','wallet','Finanzen'],['policy','chart','Wandel']]
const nameOf=n=>n.name||tech[n.type].name
const months='Jan Feb Mär Apr Mai Jun Jul Aug Sep Okt Nov Dez'.split(' ')
const fmtTime=c=>months[c.m]+' '+c.y+' · '+String(c.h).padStart(2,'0')+':00'
const btn=(a,t,cl='',attrs='')=>'<button data-act="'+a+'" class="'+cl+'" '+attrs+'>'+t+'</button>'
const row=(l,v,cl='')=>'<div class="row '+cl+'"><span>'+l+'</span><b>'+v+'</b></div>'
const option=(a,i,color,title,desc='',tail='',disabled=false)=>btn(a,'<span class="badge" style="background:'+color+'">'+icon(i,21)+'</span><span class="copy">'+title+'<small>'+desc+'</small></span><strong>'+tail+'</strong>','option',disabled?'disabled':'')
const segments=(a,items,chosen)=>'<div class="segments">'+items.map(([v,t])=>btn(a+':'+v,t,chosen===v?'active':'')).join('')+'</div>'
const notice=(t,bad=false)=>'<div class="'+(bad?'error':'hint')+'">'+t+'</div>'
function toast(s){$('toast').hidden=false;$('toast').textContent=s;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,3400)}
function save(){try{localStorage.setItem(key,JSON.stringify(g))}catch{toast('Speicher nicht verfügbar. Spielstand nur für diese Sitzung.')}}
function redraw(){dirty=true}
function update(){r=solve(g);dirty=true;hud();save()}
function time(v){
 speed=v;acc=0;last=performance.now();redraw()
 renderSpeed()
}
function renderSpeed(){
 const running=pausedByTool?0:speed
 $('speed').innerHTML=btn('speed:'+(running?0:1),icon(running?'pause':'play',17),running?'':'active','aria-label="'+(running?'Pause':'Start mit 1×')+'"')+
 [1,5,30,120].map(v=>btn('speed:'+v,v+'×',v===running?'active':'')).join('')
}
function hud(){
 // Keep buttons mounted while fast-forwarding, including between touch down and release.
 const values=[
  ['money','Budget €',num(g.cash,g.cash>999?0:1)+' Mio.',g.cash<0],
  ['layer:prod','Erzeugung',num(r.generation,0)+' MW'],
  ['layer:demand','Bedarf',num(r.demand,0)+' MW'],
  ['checkgrid',r.short>.01?'Fehlmenge':'Versorgt',r.short>.01?num(r.short,1)+' MW':pct(r.supply),r.short>.01]
 ]
 const metrics=$('metrics')
 if(!metrics.children.length)metrics.innerHTML=values.map(([a])=>btn(a,'<div><span></span><b></b></div>','metric')).join('')
 values.forEach(([,label,value,warn],i)=>{
  const el=metrics.children[i]
  el.querySelector('span').textContent=label
  el.querySelector('b').textContent=value
  el.classList.toggle('warn',!!warn)
 })
 $('date').innerHTML=icon(r.c.day?'sun':'moon',17)+fmtTime(r.c)
 const task=projects[g.goal],lab=g.lab,busy=g.nodes.find(n=>tech[n.type].capacity&&n.ready>g.tick)
 const remaining=lab?Math.ceil((lab.end-g.tick)/24):0
 const done=g.goal===0&&r.stats[2].lack<.01
 const title=done?'Anschluss in Betrieb':g.goal===1&&lab?studies[lab.id].name:g.goal===2&&busy?nameOf(busy)+' im Bau':task?.[0]||'Ziel 2050 erreicht'
 const label=done?'Auftrag abschließen':g.goal===1&&lab?'Labor · noch '+remaining+' Mon.':g.goal===2&&busy?'Noch '+Math.ceil((busy.ready-g.tick)/24)+' Monate':task?'Auftrag · +'+task[1]+' Mio. €':'Freies Spiel'
 const taskEl=$('task')
 if(!taskEl.children.length)taskEl.innerHTML=btn('mission','<span class="stamp"></span><div><small></small><strong></strong></div><span class="next"></span>')
 taskEl.children[0].dataset.act=done?'speed:1':g.goal===1&&lab?'lab':'mission'
 taskEl.querySelector('.stamp').textContent='0'+Math.min(6,g.goal+1)
 taskEl.querySelector('small').textContent=label
 taskEl.querySelector('strong').textContent=title
 taskEl.querySelector('.next').innerHTML=icon(done?'play':'right',24)
 const bar=$('dock').querySelector('i')
 if(bar)bar.style.width=(lab?100*(1-(lab.end-g.tick)/(24*studies[lab.id].months)):0)+'%'
}
function renderDock(){
 const activePanel=panel==='storage'?'plants':panel==='study'?'lab':panel
 $('dock').innerHTML=nav.map(([a,i,title])=>{
  const bar=a==='lab'?'<i style="width:'+(g.lab?100*(1-(g.lab.end-g.tick)/(24*studies[g.lab.id].months)):0)+'%"></i>':''
  return btn(a,icon(i,23)+title+bar,a===activePanel?'chosen':'')
 }).join('')
}
function frame(now){
 const delta=Math.min(300,now-last);last=now
 if(speed&&!pausedByTool&&!document.hidden){
  acc+=delta*speed/1000
  if(acc>=1){
   while(acc>=1){
    acc--
    const wasBusy=g.lab,goal=g.goal
    const msg=tick(g)
    if(msg)toast(msg)
    if(g.goal!==goal||wasBusy&&!g.lab){time(0);save();break}
    if(g.tick%24===0)save()
    if(g.cash< -50){time(0);toast('Liquiditätskrise! Öffne Finanzen und prüfe einen Kredit.');break}
   }
   r=solve(g);dirty=true;hud()
  }
 }
 if(dirty||((speed&&!pausedByTool||r.short>.01)&&now-painted>75)){
  draw(g,r,layer,selected,build,now,speed&&!pausedByTool)
  painted=now;dirty=false
 }
 requestAnimationFrame(frame)
}
function changeLayer(next){
 layer=next;redraw()
 $('layers').innerHTML=icon('layers',20)+layers[layer][0]+icon('down',15)
 const l=$('legend');l.hidden=layer==='terrain'
 const labels={wind:'Schwach → Stark',solar:'Wenig → Viel',height:'Tal → Gipfel'}
 l.innerHTML=labels[layer]?labels[layer]+'<div class="ramp"></div>':layer==='grid'?voltages.map((v,i)=>'<i style="background:'+colors[i]+'"></i>'+num(v,v<1?1:0)+' kV').join(' &nbsp; '):layer==='land'?'Gelb · Acker<br>Grün · Wald<br>Violett · Wohngebiet<br>Rot · Schutzgebiet':({supply:'Rot · Strom fehlt',noise:'Rot · großer Abstand',demand:'Rot · hoher Bedarf',prod:'Rot · viel Leistung',air:'Rot · hohe Emissionen'})[layer]
}
function sync(){
 const open=!!panel
 $('panel').hidden=!open;$('dock').hidden=!!build||['node','line','point','confirm','fix'].includes(panel)
 $('task').hidden=open||!!build
 $('tool').hidden=!build||open
 $('zoom').hidden=open&&innerWidth<800
 $('scale').hidden=!!build||open
 $('layerbox').hidden=!!build
 renderDock()
 pausedByTool=!!build||open
 renderSpeed()
 dirty=true
}
function show(id,title,html,detail=false){
 panel=id;const el=$('panel')
 el.classList.toggle('detail',detail)
 el.innerHTML='<div class="head">'+title+btn('close',icon('close'),'close','aria-label="Schließen"')+'</div><div class="content">'+html+'</div>'
 el.querySelector('.content').scrollTop=0
 sync()
}
function clear(){
 restoreView()
 panel='';selected=null;build=null;here=false;sync()
}
function buildToolbar(){
 panel='';selected=null;const b=build
 let msg,detail
 if(b.line){
  msg=b.a?nameOf(getNode(g,b.a))+' → Ziel antippen':'Startpunkt antippen'
  detail=b.a?'Freie Fläche setzt Wegpunkt · '+b.stops.length+' gesetzt':'Ort, Kraftwerk oder Umspannwerk wählen'
 }else{
  msg=tech[b.type].name+' · Standort wählen'
  detail=['water','pump','nuke'].includes(b.type)?'Am Flussufer bauen · rote Flächen meiden':'Karte antippen · rote Flächen meiden'
 }
 $('tool').innerHTML='<div><strong>'+msg+'</strong><small>'+detail+'</small></div>'+(b.a?btn('undo',icon('undo'),'close','aria-label="Zurück"'):'')+btn('cancel',icon('close'),'close','aria-label="Abbrechen"');sync()
}
function selectTech(id){
 if(lock(g,id))return study(id)
 build={type:id};buildToolbar()
}
function buildList(id){
 const grid=id==='grid'
 const list=Object.values(tech).filter(t=>t.id!=='city'&&(grid?transformer(t):id==='storage'?t.capacity:!t.capacity&&!transformer(t)))
 const header=grid?option('wire','tower','#254951','Leitung planen','Start und Ziel wählen · automatische Trasse',icon('right'))+option('checkgrid','demand','#983819','Engpässe prüfen','Versorgung der nächsten 24 Spielstunden',icon('right'))+option('layer:grid','layers','#207195','Stromnetz anzeigen','Spannungen und Auslastung',icon('right'))+'<h3>Spannung umwandeln</h3>':segments('catalog',[['plants','Kraftwerke'],['storage','Speicher']],id)
 const cards=list.filter(t=>!lock(g,t.id)).map(t=>{
  const desc=(transformer(t)?t.ports.join(' ↔ ')+' kV · '+t.mw+' MW':t.mw+' MW · '+t.ports[0]+' kV'+(t.capacity?' · '+t.capacity+' MWh':''))+' · '+t.months+' Mon.'
  return option('select:'+t.id,t.icon,t.color,t.name,desc,num(cost(g,t),0)+' Mio.')
 }).join('')
 const future=list.filter(t=>lock(g,t.id)).sort((a,b)=>a.year-b.year).map(t=>option('study:'+t.id,'flask','#77786d',t.name,lock(g,t.id),icon('right',16))).join('')
 show(id,grid?'Netzausbau':'Bauplanung',header+cards+(future?'<h3>Im Labor entwickeln</h3>'+future:'')+'<p>'+(grid?'Orte haben 20 und 0,4 kV. Ein Umspannwerk verbindet verschiedene Spannungsebenen.':'Preise ohne Grundstück und Leitung. Du siehst die Gesamtkosten vor Baubeginn.')+'</p>')
}
function lab(){
 const active=g.lab,items=Object.values(studies)
 let body=active?'<h3>In Arbeit</h3>'+progress()+btn('speed:5','Weiter mit 5×','primary'):'<p>Dein Labor bearbeitet ein Projekt zur Zeit. Du bezahlst beim Start. Der Bau der neuen Anlage kostet extra.</p>'
 const available=s=>lock(g,s.id)==='Forschung nötig'
 for(const [label,filter] of [['Jetzt erforschbar',available],['Nächste Schritte',s=>!g.done.includes(s.id)&&s.id!==active?.id&&!available(s)],['Abgeschlossen',s=>g.done.includes(s.id)]]){
  const list=items.filter(filter)
  if(list.length)body+='<h3>'+label+'</h3>'+list.map(s=>{
   const done=g.done.includes(s.id)
   const status=done?'Erforscht':available(s)?money(s.price)+' · '+s.months+' Monate':s.requires&&!g.done.includes(s.requires)?'Benötigt '+studies[s.requires].name:'Ab '+s.year+' · '+money(s.price)
   return btn('study:'+s.id,'<time>'+s.year+'</time><i class="rail"></i><span class="copy">'+s.name+'<small>'+status+'</small></span>'+icon(done?'check':'right',17),'study '+(available(s)?'ready':''))
  }).join('')
 }
 show('lab','Forschung',body)
}
function progress(){
 const s=studies[g.lab.id],remaining=g.lab.end-g.tick
 return row(s.name,'Noch '+Math.ceil(remaining/24)+' Mon.')+'<progress value="'+(s.months*24-remaining)+'" max="'+s.months*24+'"></progress>'
}
function study(id){
 const s=studies[id],error=researchError(g,id),parent=s.requires&&!g.done.includes(s.requires)
 let body='<p>'+s.benefit+'</p>'+row('Frühester Start',s.year)+row('Dauer',s.months+' Monate')+row('Forschungskosten',money(s.price))+row('Budget',money(g.cash))
 if(g.done.includes(id))body+=notice('Erfolgreich entwickelt')+(tech[id]?btn('select:'+id,'Standort wählen','primary'):'')
 else if(g.lab?.id===id)body+=progress()+btn('speed:5','Zeit laufen lassen · 5×','primary')
 else if(parent)body+=btn('study:'+s.requires,'Zuerst '+studies[s.requires].name,'primary')
 else if(error)body+=notice(error,year(g)>=s.year)
 else body+=btn('research:'+id,'Starten für '+money(s.price),'primary')
 show('study',s.name,body+btn('lab','Alle Projekte','secondary'))
}
function confirmBuild(){
 const t=tech[build.type],q=quote(g,t.id,build.point,buy),s=q.loc
 // Preview the combined investment before any money is taken.
 const ghost={...build.point,type:t.id,id:g.next}
 const route=q.error?null:suggest({...g,nodes:[...g.nodes,ghost]},ghost)
 build.route=route
 const total=q.price+(route?.price||0)
 if(route)frameRoute([ghost,...route.via,getNode(g,route.b)],355)
 show('confirm',t.name,
  (q.error?notice(q.error,true):'')+
  row(s.land+' · '+num(s.h*1400,0)+' m',t.mw+' MW · '+t.months+' Mon.')+
  (t.capacity?row(build.peak?'Speicher · Abendspitze':'Speicher',t.capacity+' MWh'):'')+
  (['wind','solar'].includes(t.id)?row('Potenzial',pct(t.id==='wind'?s.wind:s.sun)):'')+
  '<details><summary>Standort und Betrieb</summary>'+row('Abstand / CO₂',num(t.noise/20)+' km · '+num(t.co2,2)+' t/MWh')+row('Anschluss / Lebensdauer',t.ports.join('/')+' kV · '+t.life+' Jahre')+'</details>'+
  segments('tenure',[['lease','Pachten'],['buy','Kaufen']],buy?'buy':'lease')+
  row(buy?'Anlage inkl. Grundstück':'Anlage · '+num(q.rent,2)+' Mio. Pacht/Jahr',money(q.price))+
  (route?row(nameOf(getNode(g,route.b))+' · '+num(route.v,route.v<1?1:0)+' kV',money(route.price)):q.error?'':notice('Kein passender Netzanschluss in Betrieb. Plane einen Trafo oder eine eigene Leitung.'))+
  (q.error?'':(route?btn('connected','Mit Leitung bauen · '+money(total),'primary',total>g.cash?'disabled':''):'')+
  btn('place','Nur Anlage · '+money(q.price),route?'secondary':'primary'))+
  btn('back','Anderen Standort wählen','secondary'),true)
}
function wireTool(n=null){
 build={line:true,a:n?.id,v:n&&tech[n.type].ports.at(-1),via:[],stops:[]};buildToolbar()
}
function checkLine(v){
 const b=build,l=plan(g,b.a,b.b,b.stops,v)
 if(l.error){toast(l.error);if(v)return;b.b=null;buildToolbar();return}
 b.v=l.v;b.via=l.via
 const start=getNode(g,b.a),end=getNode(g,b.b)
 frameRoute([start,...l.via,end],260)
 show('confirm','Trassenvorschlag','<p><b>'+nameOf(start)+' → '+nameOf(end)+'</b></p>'+
 (l.options.length>1?segments('voltage',l.options.map(v=>[v,num(v,v<1?1:0)+' kV']),l.v):'')+
 row(num(l.v,l.v<1?1:0)+' kV · '+num(lineCap(l),0)+' MW',num(l.km)+' km')+
 (l.price>g.cash?notice('Budget zu niedrig',true):btn('finish','Leitung bauen · '+money(l.price),'primary'))+btn('back','Wegpunkte oder Ziel ändern','secondary'),true)
}
function inspect(n){
 selected=n.id
 const t=tech[n.type],s=r.stats[n.id],city=n.type==='city',trafo=transformer(t)
 let body=row('Anschlüsse',t.ports.join(' / ')+' kV')
 if(city){
  body+=row('Industrieanteil',pct(n.industry||0))+row('Verbrauch',mw(s.demand))+row('Dach-PV',mw(s.roof))+row('Lokaler Speicher',num(n.soc)+' / '+num(s.cap)+' MWh')+
   row('Ortsnetz',55*n.level+' MW')+(s.lack>.01?notice(mw(s.lack)+' fehlen.',true)+btn('checkgrid','Ursache prüfen','secondary'):notice('Vollständig versorgt'))
 }else{
  if(n.ready>g.tick)body+=notice('Bau läuft · noch '+Math.ceil((n.ready-g.tick)/24)+' Monate')
  if(lock(g,n.type))body+=notice('Bestandsanlage aus einem früheren Spielstand. Neubau und Erneuerung erfordern Forschung.')
  if(ageOf(n,g)>=t.life)body+=notice('Lebensdauer erreicht. Anlage erneuern.',true)
  if(trafo)body+=row('Auslastung',pct(Math.abs(r.edges[n.id]?.flow||0)/(t.mw*n.level)))
  else if(t.capacity)body+=row('Ladung',num(n.soc)+' / '+num(s.cap||t.capacity)+' MWh')+row('Lädt (+) / entlädt (−)',mw(s.add))+segments('mode',[['auto','Automatik'],['peak','Abendspitze'],['hold','Halten']],n.mode||'auto')+'<p>Abendspitze lädt auch nachts aus dem Netz und liefert von 17 bis 22 Uhr. Halten sperrt die Entladung.</p>'
  else body+=row('Erzeugung',mw(s.out)+' / '+mw(t.mw))+row('CO₂-Ausstoß',num(s.out*(s.co2??t.co2))+' t/h')
  body+=row('Alter / Lebensdauer',num(ageOf(n,g))+' / '+t.life+' Jahre')+row('Pacht pro Jahr',money(n.lease))
 }
 const lines=g.lines.filter(l=>l.a===n.id||l.b===n.id)
 if(!lines.length){
  const q=suggest(g,n)
  body+=notice('Kein Netzanschluss',true)
  if(q)body+=btn('suggest:'+n.id,'Vorschlag · '+nameOf(getNode(g,q.b))+' · '+money(q.price),'secondary')
 }
 body+=btn('from:'+n.id,icon('tower')+'Leitung von hier','primary')
 if(city||trafo)body+=btn('upgrade:'+n.id,'Kapazität +'+(city?55:t.mw)+' MW · '+money(upgradeCost(n)),'secondary')
 if(!city){
  if(n.ready<=g.tick)body+=btn('switch:'+n.id,n.enabled?'Abschalten':'Einschalten','secondary')
  if(ageOf(n,g)>t.life*.65&&!lock(g,n.type))body+=btn('renew:'+n.id,'Erneuern · '+money(cost(g,t)*.65),'secondary')
  body+=btn('remove:'+n.id,'Anlage zurückbauen','danger')
 }
 if(lines.length)body+='<h3>Verbindungen</h3>'+lines.map(l=>{
  const end=getNode(g,l.a===n.id?l.b:l.a)
  return option('line:'+l.id,'tower',colors[voltages.indexOf(l.v)],end.name||tech[end.type].name,l.v+' kV · '+num(l.km)+' km',pct(Math.abs(r.edges[l.id].flow)/lineCap(l)))
 }).join('')
 show('node',n.name||t.name,body,true)
}
function inspectLine(l){
 selected=l.id
 show('line','Leitung · '+num(l.v,l.v<1?1:0)+' kV',row('Länge',num(l.km)+' km')+row('Übertragung',mw(Math.abs(r.edges[l.id].flow))+' / '+mw(lineCap(l)))+btn('boost:'+l.id,'Kapazität erhöhen · '+money(upgradeCost(l)),'primary')+btn('remove:'+l.id,'Leitung abbauen','danger'),true)
}
function tap(p){
 if(build){
  if(panel==='confirm')return
  if(p.x<0||p.y<0||p.x>W||p.y>H)return toast('Außerhalb der Spielregion')
  if(build.line){
   const n=hit(g,p,27)
   if(!build.a){
    if(!n)return toast('Tippe auf einen Ort, ein Kraftwerk oder einen Trafo.')
    build.a=n.id;build.v=tech[n.type].ports.at(-1)
   }else if(n){
    build.b=n.id;checkLine();return
   }else{
    if(site(p).reserve)return toast('Wegpunkt im Schutzgebiet')
    build.stops.push(p);build.via=[...build.stops]
   }
   buildToolbar()
  }else{build.point=p;confirmBuild()}
  return
 }
 if(panel){clear();return}
 if(p.x<0||p.y<0||p.x>W||p.y>H)return
 const n=hit(g,p),l=hitLine(g,p)
 if(n)return inspect(n)
 if(l)return inspectLine(l)
 const s=site(p);infoPoint=p
 show('point',s.land,row('Höhe',num(s.h*1400,0)+' m')+row('Windpotenzial',pct(s.wind))+row('Solarpotenzial',pct(s.sun))+row('Bis zum Wasser',num(Math.max(0,s.rd)/20)+' km')+btn('here','Hier bauen','primary'),true)
}
function checkGrid(){
 const check=bottlenecks(g)
 const labels=check.outages.map(o=>{
  const n=getNode(g,o.id)
  const q=g.lines.some(l=>l.a===o.id||l.b===o.id)?null:suggest(g,n)
  return option('find:'+o.id,'city','#ab3b17',n.name,q?'Ohne Anschluss':'Fehlmenge',mw(o.lack))+
    (q?btn('suggest:'+o.id,'Trasse nach '+n.name+' · '+money(q.price),'primary'):'')
 }).join('')
 const fixes=check.fixes.map(({asset,saved,price})=>{
  const label=asset.type?nameOf(asset):nameOf(getNode(g,asset.a))+' – '+nameOf(getNode(g,asset.b))
  return option('fix:'+asset.id,asset.type?'plus':'tower','#335345',label,'Deckt zusätzlich '+mw(saved),money(price))
 }).join('')
 let body=check.short>.01?notice((check.ahead?'Prognose für '+fmtTime(check.clock):'Aktuell')+' · '+mw(check.short)+' fehlen',true)+
  labels+(fixes?'<h3>Wirkung einzelner Ausbauten</h3>'+fixes+'<p>Jeder Vorschlag wurde für diese Stunde einzeln berechnet. Tippe auf einen Ausbau, um ihn zu prüfen.</p>':
  '<p>Eine einzelne Verstärkung reicht hier nicht aus. Prüfe fehlende Anschlüsse, abgeschaltete Kraftwerke und freie Erzeugungsleistung.</p>'):
  notice('Für die nächsten 24 Spielstunden sind alle Orte versorgt.')
 show('checkgrid','Netzprüfung',body+btn('layer:grid','Zur Netzkarte','secondary'))
}
function finance(previous=false){
 const a=previous?g.previous:g.accounts
 const labels={research:'Forschung',sales:'Stromverkauf',grant:'Förderung',fuel:'Brennstoffe',carbon:'CO₂-Preis',fixed:'Betrieb und Pacht',concession:'Konzessionsabgabe',powerTax:'Stromsteuer',eeg:'EEG-Umlage',kwk:'KWK-Umlage',offshore:'Offshore-Umlage',network:'Netzumlage',outage:'Versorgungsausfälle',smart:'Laststeuerung',interest:'Zinsen',repayment:'Tilgung',tax:'Gewinnsteuer'}
 const loans=g.loans.reduce((s,l)=>s+l.left,0)
 show('money','Finanzen',row('Kontostand',money(g.cash))+row('Offene Kredite',money(loans))+
  '<p>4,5 % Zins · 10 Jahre · maximal 750 Mio. € offen</p>'+
  '<div class="row">'+[25,100,250].map(v=>btn('loan:'+v,'+'+v+' Mio.','secondary',loans+v>750?'disabled':'')).join('')+'</div>'+
  (loans?btn('repay','Bis zu 25 Mio. € zurückzahlen','secondary'):'')+
  '<h3>Betriebsergebnis</h3>'+(g.previous?segments('period',[['now','Laufendes Jahr'],['prev','Vorjahr']],previous?'prev':'now'):'')+
  Object.entries(labels).map(([k,l])=>row(l,num(a[k]||0,2)+' Mio. €')).join('')+row('Zahlungsüberschuss',money(sum(a)),'total')+
  '<p>25 % Steuer auf positive Jahresergebnisse vor Tilgung. Bauausgaben und Auftragsprämien gehen direkt aufs Konto. Alle Beträge in heutigen Euro.</p>'+
  '<h3>Brennstoffmarkt</h3>'+row('Gas / Kohle',num(r.c.gas,0)+' / '+num(r.c.coal,0)+' €/MWh')+row('CO₂-Preis',num(r.c.carbon,0)+' €/t'))
}
function policy(){
 const a=r.ad
 const old=g.nodes.filter(n=>n.type!=='city'&&ageOf(n,g)>tech[n.type].life*.65).sort((a,b)=>(tech[a.type].life-ageOf(a,g))-(tech[b.type].life-ageOf(b,g)))
 const list=old.length?'<h3>Erneuerung möglich</h3>'+old.map(n=>option('find:'+n.id,tech[n.type].icon,tech[n.type].color,tech[n.type].name,ageOf(n,g)>=tech[n.type].life?'Außer Betrieb':'Noch '+num(tech[n.type].life-ageOf(n,g))+' Jahre',icon('right'))).join(''):''
 show('policy','Energiewandel',list+row('Erneuerbare',pct(r.share))+row('CO₂-Ausstoß',num(r.pollution,0)+' t/h')+
 '<h3>Politischer Kurs</h3>'+segments('policy',[['cheap','Sozial'],['normal','Neutral'],['green','Klima']],g.policy)+
 '<p>'+({normal:'115 €/MWh Verkaufspreis. Die Umstellung läuft im normalen Tempo.',green:'25 % schnellerer Umstieg der Haushalte und 50 % höherer CO₂-Preis.',cheap:'94 €/MWh Verkaufspreis. Haushalte stellen 20 % langsamer um.'})[g.policy]+'</p>'+
 '<h3>Private Haushalte</h3>'+row('Dach-PV',pct(a.pv))+row('Wärmepumpen',pct(a.hp))+row('Elektroautos',pct(a.ev))+row('Heimspeicher',pct(a.bat))+row('Rückspeisende E-Autos',pct(a.v2g))+
 btn('smart',year(g)<2025?'Intelligentes Laden ab 2025':g.smart?'Intelligentes Laden abschalten':'Laden in die Nacht verlegen · 2 Mio./Jahr','secondary',year(g)<2025?'disabled':'')+
 '<h3>Entwicklung</h3>'+events.map(([y,t,d])=>'<p><b>'+(y<=year(g)?'✓ ':'')+y+' · '+t+'</b><br>'+d+'</p>').join(''))
}
function menu(){
 show('menu','GRID 2050',notice('Tippe oben rechts auf „Fehlmenge“ oder „Versorgt“, um Engpässe und passende Ausbauten zu prüfen. Die Zeit pausiert bei offenen Menüs und beim Bauen. Dein Spielstand wird auf diesem Gerät automatisch gespeichert.')+
 btn('mission','Aufträge anzeigen','primary')+
 '<h3>Das Netz steuern</h3><p>Ziehe die Karte und zoome mit zwei Fingern. Tippe auf Orte, Leitungen oder Anlagen für Details und Ausbau. Ein Spieltag steht für einen Monat. Wähle 1× zum Starten oder 120× für den Zeitraffer. Nach einem Auftrag oder Forschungsabschluss hält die Uhr automatisch an.</p>'+
 '<h3>Leitungen verlegen</h3><p>Tippe auf Netz → Leitung. Wähle Start, optional freie Wegpunkte und Ziel. Die Planung schlägt Spannung und Trasse vor. Kreuzungen verbinden sich nicht. Für Spannungswechsel brauchst du einen Trafo.</p>'+
 '<h3>Versorgung</h3><p>Jede Stadt hat einen Ortsnetztrafo. Zu wenig Strom kostet 180 €/MWh. Speicher laden mit überschüssigem Sonnen-, Wind- und Wasserstrom und entladen vor teuren Kraftwerken. Prüfe alte Anlagen und erneuere sie rechtzeitig.</p>'+
 '<h3>Karte</h3><p>Im Gelände siehst du Strommasten und Ortsleitungen. Die Netzkarte zeigt Spannungen in Farbe und den Stromfluss. Rote Ränder warnen vor Engpässen. Tippe links oben auf die Kartenebene für weitere Ansichten.</p>'+
 btn('resetview','Karte zentrieren','secondary')+btn('restart','Neue Partie','danger'))
}
function mission(){
 const t=projects[g.goal]
 show('mission',t?t[0]:'Transformation geschafft',
 t?'<p>'+t[2]+'</p>'+row('Prämie',money(t[1]))+(g.goal>=3?row('Fortschritt',g.streak+' / 24 Std.'):'')+
 btn('startgoal',g.goal===0?'Trasse anzeigen':g.goal===1?'Zum Labor':g.goal===2?'Speicher planen':g.goal===3?'Engpässe prüfen':'Netz prüfen','primary')+
 '<h3>Aufträge</h3>'+projects.map(([name],i)=>row(name,i<g.goal?'✓':i===g.goal?'Aktiv':'–')).join(''):
 '<p>Deine Region ist versorgt. Du kannst im freien Spiel weitermachen.</p>')
}
function spend(price,go){
 if(g.cash<price)return toast('Budget zu niedrig')
 g.cash-=price;go();update()
}
let here=false
function action(value){
 const [a,v]=value.split(':'),id=Number(v),n=getNode(g,id),l=g.lines.find(l=>l.id===id)
 if(['plants','storage','grid','lab','money','policy','menu','calendar','layers','mission'].includes(a)&&v===undefined){
  if(panel===a){clear();return}
  clear();here=false
 }
 switch(a){
 case 'close':case 'cancel':clear();break
 case 'speed':clear();time(id);break
 case 'zoom':zoom(id);redraw();break
 case 'resetview':clear();reset();redraw();break
 case 'layers':show('layers','Kartenansicht',Object.entries(layers).map(([k,[title,i,desc]])=>option('layer:'+k,i,k===layer?'#096451':'#416166',title,desc,k===layer?icon('check'):'')).join(''));break
 case 'layer':clear();changeLayer(v);break
 case 'menu':menu();break
 case 'mission':mission();break
 case 'startgoal':{
  clear()
  if(g.goal===0){
   const city=getNode(g,2),q=suggest(g,city)
   if(!q){inspect(city);break}
   wireTool(getNode(g,q.b));build.b=city.id;checkLine()
  }else if(g.goal===1)lab()
  else if(g.goal===2){
   const store=g.nodes.find(n=>tech[n.type].capacity)
   if(store){focus(store,true);inspect(store)}
   else {selectTech('pump');build.point={x:460,y:450};build.peak=true;confirmBuild()}
  }else if(g.goal===3)checkGrid();else changeLayer('grid')
  break
 }
 case 'lab':lab();break
 case 'study':study(v);break
 case 'research':{
  const err=research(g,v)
  if(err)return toast(err)
  clear();update();time(speed||1);toast(studies[v].name+' gestartet · '+studies[v].months+' Monate');break
 }
 case 'catalog':buildList(v);break
 case 'plants':case 'storage':case 'grid':buildList(a);break
 case 'here':here=true;buildList('plants');break
 case 'select':selectTech(v);if(here&&build){build.point=infoPoint;confirmBuild();here=false}break
 case 'wire':wireTool();break
 case 'from':wireTool(n);break
 case 'suggest':{
  const q=suggest(g,n);if(q){restoreView();wireTool(n);build.b=q.b;checkLine()}break
 }
 case 'voltage':if(build?.b)checkLine(id);break
 case 'undo':if(build.stops.length)build.stops.pop();else build.a=build.v=null;build.via=[...build.stops];buildToolbar();break
 case 'back':restoreView();build.b=null;build.point=null;build.route=null;build.via=build.stops?[...build.stops]:[];buildToolbar();break
 case 'tenure':buy=v==='buy';confirmBuild();break
 case 'place':case 'connected':{
  const route=build.route
  const result=place(g,build.type,build.point,buy)
  if(typeof result==='string')return toast(result)
  if(build.peak&&result.type==='pump')result.mode='peak'
  if(a==='connected'){
   const error=wire(g,result.id,route.b,route.v,route.via)
   clear();update();time(speed||1);toast(error||nameOf(result)+' mit Anschluss im Bau · '+tech[result.type].months+' Monate');break
  }
  clear();update();wireTool(result);toast('Bau gestartet. Ziel für die Leitung antippen.');break
 }
 case 'finish':{
  const error=wire(g,build.a,build.b,build.v,build.via)
  if(error)return toast(error)
  clear();update();if(!g.goal&&r.stats[2].lack<.01)time(1);toast('Leitung in Betrieb');break
 }
 case 'find':frameRoute([n],388);inspect(n);break
 case 'line':inspectLine(l);break
 case 'mode':{const store=getNode(g,selected);store.mode=v;update();inspect(store);break}
 case 'switch':n.enabled=!n.enabled;update();inspect(n);break
 case 'upgrade':spend(upgradeCost(n),()=>{n.level++;clear()});break
 case 'renew':if(lock(g,n.type))return study(n.type);spend(cost(g,tech[n.type])*.65,()=>{n.born=g.tick;n.enabled=true;n.soc=0;clear()});break
 case 'boost':spend(upgradeCost(l),()=>{l.level++;clear()});break
 case 'remove':show('remove','Rückbau bestätigen',notice(n?'Alle angeschlossenen Leitungen werden mit entfernt. Das Grundstück wird freigegeben.':'Die Verbindung entfällt sofort.',true)+btn('delete:'+id,'Jetzt abbauen','danger')+btn('close','Abbrechen','secondary'));break
 case 'delete':g.nodes=g.nodes.filter(n=>n.id!==id||n.type==='city');g.lines=g.lines.filter(l=>![l.a,l.b,l.id].includes(id));clear();update();break
 case 'checkgrid':clear();checkGrid();break
 case 'fix':{
  const asset=n||l,price=upgradeCost(asset),capacity=n?(n.type==='city'?55:tech[n.type].mw):lineCap(l)/l.level
  const label=n?nameOf(n):nameOf(getNode(g,l.a))+' – '+nameOf(getNode(g,l.b))
  selected=id
  frameRoute(n?[n]:[getNode(g,l.a),...l.via,getNode(g,l.b)],270)
  show('fix','Ausbau prüfen','<p><b>'+label+'</b></p>'+row('Kapazität',capacity*asset.level+' → '+capacity*(asset.level+1)+' MW')+
    (price>g.cash?notice('Budget zu niedrig',true):btn('applyfix:'+id,'Verstärken · '+money(price),'primary'))+btn('checkgrid','Zurück zur Netzprüfung','secondary'),true)
  break
 }
 case 'applyfix':{
  const asset=n||l
  spend(upgradeCost(asset),()=>{asset.level++;clear()})
  checkGrid();break
 }
 case 'money':finance();break
 case 'period':finance(v==='prev');break
 case 'loan':if(loan(g,id)){update();finance();toast(money(id)+' Kredit aufgenommen')}break
 case 'repay':{
  let left=Math.min(25,g.cash)
  if(left<=0)return toast('Kein Guthaben')
  for(const item of g.loans){const part=Math.min(item.left,left);left-=part;item.left-=part;g.cash-=part}
  g.loans=g.loans.filter(l=>l.left>.0001);update();finance();break
 }
 case 'calendar':show('calendar',fmtTime(r.c),row('Jahreszeit',['Winter','Frühling','Sommer','Herbst'][Math.floor(((r.c.m+1)%12)/3)])+row('Wind',pct(r.c.wind))+row('Sonneneinstrahlung',pct(r.c.sun))+
  '<p>Ein Tag entspricht einem Monat. 1× simuliert eine Stunde pro Sekunde. Alle Orte reagieren auf Tag, Nacht und Jahreszeiten.</p>'+btn('speed:1','Weiter mit 1×','primary'));break
 case 'policy':if(v){g.policy=v;update()}policy();break
 case 'smart':g.smart=!g.smart;update();policy();break
 case 'restart':show('restart','Neue Partie?',notice('Der aktuelle Spielstand wird ersetzt.',true)+btn('new','1983 neu starten','danger')+btn('close','Abbrechen','secondary'));break
 case 'new':g=fresh();reset();changeLayer('terrain');clear();time(0);update();break
 }
}
document.addEventListener('click',e=>{const b=e.target.closest('button[data-act]');if(b&&!b.disabled)action(b.dataset.act)})
document.addEventListener('keydown',e=>{if(e.key==='Escape')clear();if(e.code==='Space'&&e.target===document.body){e.preventDefault();clear();time(speed?0:1)}})
addEventListener('pagehide',save)
document.addEventListener('visibilitychange',()=>{last=performance.now();save()})
$('menu').innerHTML=icon('menu',22)
$('zoom').innerHTML=btn('zoom:1.28',icon('plus',22),'','aria-label="Vergrößern"')+btn('zoom:0.78125',icon('minus',22),'','aria-label="Verkleinern"')+btn('resetview',icon('locate',20),'','aria-label="Zentrieren"')
controls(tap,redraw);initMap();changeLayer('terrain');sync();hud();time(0);$('boot').hidden=true
requestAnimationFrame(frame)
