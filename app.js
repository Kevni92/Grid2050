import {tech,events,projects,year,cost,connection,wire,place,quote,active,ageOf,transformer,lineCap,getNode,solve,loan,sum,tick,fresh} from './engine.js'
import {W,H,voltages,colors,site,routeError,lineQuote} from './world.js'
import {icon} from './icons.js'
import {initMap,draw,controls,focus,reset,zoom,hit,hitLine} from './map.js'
const $=id=>document.getElementById(id)
const num=(n,d=1)=>n.toLocaleString('de-DE',{minimumFractionDigits:d,maximumFractionDigits:d})
const money=n=>num(n)+' Mio. €',mw=n=>num(n)+' MW',pct=n=>num(n*100,0)+' %'
const key='grid2050-v1'
let game
try{game=JSON.parse(localStorage.getItem(key))}catch{}
if(!game?.nodes)game=fresh()
let g=game,r=solve(g),speed=0,layer='terrain',panel='',selected=null,build=null,buy=false,toastTimer,dirty=true,last=0,acc=0,painted=0,infoPoint,pausedByTool=false
const layers={
 terrain:['Gelände','hill','Relief, Flüsse und Orte'],grid:['Stromnetz','tower','Leitungen und Auslastung'],wind:['Wind','wind','Windpotenzial an Land'],solar:['Sonne','sun','Jährliches Solarpotenzial'],demand:['Verbrauch','demand','Bedarf der Orte'],prod:['Erzeugung','bolt','Einspeisung in MW'],supply:['Versorgung','city','Regionale Engpässe'],land:['Flächen','leaf','Nutzung und Schutzgebiete'],height:['Höhen','hill','Geländehöhe'],air:['Luft','cloud','CO₂ und Belastungszonen'],noise:['Lärm','alert','Abstand zu Wohngebieten']
}
const nav=[['plants','factory','Kraftwerke'],['storage','battery','Speicher'],['grid','tower','Netz'],['money','wallet','Finanzen'],['policy','chart','Wandel']]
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
 $('speed').innerHTML=[0,1,5,30,120].map(v=>btn('speed:'+v,v?v+'×':icon('pause',16),v===speed?'active':'','aria-label="'+(v?v+'-fache Geschwindigkeit':'Pause')+'"')).join('')
}
function hud(){
 const metric=(a,i,l,v,cl='')=>btn(a,icon(i,23)+'<div><span>'+l+'</span><b>'+v+'</b></div>','metric '+cl)
 $('metrics').innerHTML=metric('money','wallet','Budget',num(g.cash,g.cash>999?0:1)+' Mio. €',g.cash<0?'warn':'')+
 metric('layer:prod','bolt','Erzeugung',num(r.generation,0)+' MW')+metric('layer:demand','demand','Bedarf',num(r.demand,0)+' MW')+
 metric('layer:supply',r.short>.01?'alert':'check','Versorgung',pct(r.supply),r.short>.01?'warn':'')
 $('date').innerHTML=icon(r.c.day?'sun':'moon',20)+fmtTime(r.c)
 const task=projects[g.goal]
 $('task').innerHTML=btn('mission',icon('target',20)+(task?task[0]+' <span>+'+task[1]+' Mio.</span>':'Ziel 2050 erreicht')+icon('right',16))
}
function frame(now){
 const delta=Math.min(300,now-last);last=now
 if(speed&&!pausedByTool&&!document.hidden){
  acc+=delta*speed/1000
  if(acc>=1){
   while(acc>=1){
    acc--
    const msg=tick(g)
    if(msg)toast(msg)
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
 $('panel').hidden=!open;$('dock').hidden=!!build||['node','line','point','confirm'].includes(panel)
 $('task').hidden=open||!!build
 $('tool').hidden=!build||open
 $('zoom').hidden=open&&innerWidth<690
 $('scale').hidden=!!build||open
 $('dock').innerHTML=nav.map(([a,i,title])=>btn(a,icon(i,24)+title,a===panel?'chosen':'')).join('')
 pausedByTool=!!build||open
 $('speed').style.opacity=pausedByTool?'.55':'1'
 dirty=true
}
function show(id,title,html,detail=false){
 panel=id;const el=$('panel')
 el.classList.toggle('detail',detail)
 el.innerHTML='<div class="head">'+title+btn('close',icon('close'),'close','aria-label="Schließen"')+'</div><div class="content">'+html+'</div>'
 sync()
}
function clear(){
 panel='';selected=null;build=null;here=false;sync()
}
function buildToolbar(){
 panel='';selected=null;const b=build
 let body=''
 if(b.line){
  let msg=b.a?'Ziel oder Zwischenpunkt wählen':'Startanschluss wählen'
  if(b.a){
   const start=getNode(g,b.a)
   const q=lineQuote([start,...b.via],b.v)
   msg=(start.name||tech[start.type].name)+' → '+(b.via.length?num(q.km)+' km':'Ziel antippen')
  }
  body='<strong>'+msg+'</strong>'+btn('undo',icon('undo'),'close','aria-label="Zurück"')+segments('voltage',voltages.map(v=>[v,num(v,v<1?1:0)+' kV']),b.v)
 }else body='<strong>'+tech[b.type].name+' · Standort wählen</strong>'
 $('tool').innerHTML=body+btn('cancel',icon('close'),'close','aria-label="Abbrechen"');sync()
}
function selectTech(id){
 build={type:id};buildToolbar()
}
function buildList(id){
 const list=Object.values(tech).filter(t=>t.id!=='city'&&(id==='grid'?transformer(t):id==='storage'?t.capacity:!t.capacity&&!transformer(t)))
 const header=id==='grid'?option('wire','tower','#176651','Leitung bauen','Start, Wegpunkte und Ziel wählen',icon('right'))+'<h3>Spannung umwandeln</h3>':''
 const cards=list.map(t=>{
  const locked=t.year>year(g)
  const desc=(transformer(t)?t.ports.join(' ↔ ')+' kV · '+t.mw+' MW':t.mw+' MW · '+t.ports[0]+' kV'+(t.capacity?' · '+t.capacity+' MWh':''))+' · '+t.months+' Mon.'
  return option('select:'+t.id,t.icon,t.color,t.name,desc,locked?'ab '+t.year:num(cost(g,t),0)+' Mio.',locked)
 }).join('')
 show(id,nav.find(n=>n[0]===id)[2],header+cards+'<p>'+(id==='grid'?'Jeder Ort besitzt einen 20-kV-Anschluss und ein 0,4-kV-Netz. Leitungen an ihren Endpunkten verbinden.':'Zuzüglich Grundstück. Der Bau startet erst nach Bestätigung.')+'</p>')
}
function confirmBuild(){
 const t=tech[build.type],q=quote(g,t.id,build.point,buy),s=q.loc
 show('confirm',t.name,
  row('Grundstück',s.land+' · '+num(s.h*1400,0)+' m')+
  row('Leistung / Anschluss',t.mw+' MW · '+t.ports.join('/')+' kV')+
  (t.capacity?row('Speicher',t.capacity+' MWh'):'')+
  (['wind','solar'].includes(t.id)?row('Potenzial',pct(t.id==='wind'?s.wind:s.sun)):'')+
  row('Abstand / CO₂',num(t.noise/20)+' km · '+num(t.co2,2)+' t/MWh')+
  row('Bauzeit / Lebensdauer',t.months+' Mon. · '+t.life+' Jahre')+
  segments('tenure',[['lease','Pachten'],['buy','Kaufen']],buy?'buy':'lease')+
  row('Jährliche Pacht',money(q.rent))+row('Investition',money(q.price),'total')+
  (q.error?notice(q.error,true):btn('place','Bauen für '+money(q.price),'primary'))+
  btn('back','Anderen Standort wählen','secondary'),true)
}
function wireTool(v=20,n=null){
 build={line:true,a:n?.id,v,via:[]};buildToolbar()
}
function checkLine(){
 const b=build,l=connection(g,b.a,b.b,b.v,b.via)
 if(l.error){toast(l.error);b.b=null;return}
 show('confirm','Leitung bauen',row('Spannung',num(l.v,l.v<1?1:0)+' kV')+row('Übertragung',mw(lineCap(l)))+row('Länge',num(l.km)+' km')+row('Kosten',money(l.price),'total')+
 (l.price>g.cash?notice('Budget zu niedrig',true):btn('finish','Leitung errichten','primary'))+btn('back','Route ändern','secondary'),true)
}
function inspect(n){
 selected=n.id
 const t=tech[n.type],s=r.stats[n.id],city=n.type==='city',trafo=transformer(t)
 let body=row('Anschlüsse',t.ports.join(' / ')+' kV')
 if(city){
  body+=row('Industrieanteil',pct(n.industry||0))+row('Verbrauch',mw(s.demand))+row('Dach-PV',mw(s.roof))+row('Lokaler Speicher',num(n.soc)+' / '+num(s.cap)+' MWh')+
   row('Ortsnetz',55*n.level+' MW')+(s.lack>.01?notice(mw(s.lack)+' fehlen. Prüfe Leitungen, Ortsnetz und Erzeugung.',true):notice('Vollständig versorgt'))
 }else{
  if(n.ready>g.tick)body+=notice('Bau läuft · noch '+Math.ceil((n.ready-g.tick)/24)+' Monate')
  if(ageOf(n,g)>=t.life)body+=notice('Lebensdauer erreicht. Anlage erneuern.',true)
  if(trafo)body+=row('Auslastung',pct(Math.abs(r.edges[n.id]?.flow||0)/(t.mw*n.level)))
  else if(t.capacity)body+=row('Ladung',num(n.soc)+' / '+num(s.cap||t.capacity)+' MWh')+row('Lädt (+) / entlädt (−)',mw(s.add))+segments('mode',[['auto','Automatik'],['peak','Abendspitze'],['hold','Halten']],n.mode||'auto')+'<p>Abendspitze lädt auch nachts aus dem Netz und liefert von 17 bis 22 Uhr. Halten sperrt die Entladung.</p>'
  else body+=row('Erzeugung',mw(s.out)+' / '+mw(t.mw))+row('CO₂-Ausstoß',num(s.out*t.co2)+' t/h')
  body+=row('Alter / Lebensdauer',num(ageOf(n,g))+' / '+t.life+' Jahre')+row('Pacht pro Jahr',money(n.lease))
 }
 const lines=g.lines.filter(l=>l.a===n.id||l.b===n.id)
 if(!lines.length)body+=notice('Kein Netzanschluss',true)
 body+=btn('from:'+n.id,icon('tower')+'Leitung von hier','primary')
 if(city||trafo)body+=btn('upgrade:'+n.id,'Kapazität +'+(city?55:t.mw)+' MW · '+money(city?6:t.price*.65),'secondary')
 if(!city){
  if(n.ready<=g.tick)body+=btn('switch:'+n.id,n.enabled?'Abschalten':'Einschalten','secondary')
  if(ageOf(n,g)>t.life*.65)body+=btn('renew:'+n.id,'Erneuern · '+money(cost(g,t)*.65),'secondary')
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
 show('line','Leitung · '+num(l.v,l.v<1?1:0)+' kV',row('Länge',num(l.km)+' km')+row('Übertragung',mw(Math.abs(r.edges[l.id].flow))+' / '+mw(lineCap(l)))+btn('boost:'+l.id,'Kapazität erhöhen · '+money(l.price*.7),'primary')+btn('remove:'+l.id,'Leitung abbauen','danger'),true)
}
function tap(p){
 if(build){
  if(p.x<0||p.y<0||p.x>W||p.y>H)return toast('Außerhalb der Spielregion')
  if(build.line){
   const n=hit(g,p,27)
   if(!build.a){
    if(!n)return toast('Tippe auf einen Ort, ein Kraftwerk oder einen Trafo.')
    if(!tech[n.type].ports.includes(build.v))return toast('Hier verfügbar: '+tech[n.type].ports.join(' / ')+' kV')
    build.a=n.id
   }else if(n){
    build.b=n.id;checkLine();return
   }else{
    const error=routeError([getNode(g,build.a),...build.via,p],build.v)
    if(error)return toast(error)
    build.via.push(p)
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
function finance(previous=false){
 const a=previous?g.previous:g.accounts
 const labels={sales:'Stromverkauf',grant:'Förderung',fuel:'Brennstoffe',carbon:'CO₂-Preis',fixed:'Betrieb und Pacht',concession:'Konzessionsabgabe',powerTax:'Stromsteuer',eeg:'EEG-Umlage',kwk:'KWK-Umlage',offshore:'Offshore-Umlage',network:'Netzumlage',outage:'Versorgungsausfälle',smart:'Laststeuerung',interest:'Zinsen',repayment:'Tilgung',tax:'Gewinnsteuer'}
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
 show('menu','GRID 2050',notice('Die Zeit pausiert bei offenen Menüs und beim Bauen. Dein Spielstand wird auf diesem Gerät automatisch gespeichert.')+
 btn('mission','Aufträge anzeigen','primary')+
 '<h3>Das Netz steuern</h3><p>Ziehe die Karte und zoome mit zwei Fingern. Tippe auf Orte, Leitungen oder Anlagen für Details und Ausbau. Ein Spieltag steht für einen Monat. Wähle 1× zum Starten oder 120× für den Zeitraffer.</p>'+
 '<h3>Leitungen verlegen</h3><p>Tippe auf Netz → Leitung. Wähle die Spannung, den Startpunkt, optional freie Wegpunkte und das Ziel. Grüne Punkte zeigen passende Anschlüsse. Kreuzungen verbinden sich nicht. Für Spannungswechsel brauchst du einen Trafo.</p>'+
 '<h3>Versorgung</h3><p>Jede Stadt hat einen Ortsnetztrafo. Zu wenig Strom kostet 180 €/MWh. Speicher laden mit überschüssigem Sonnen-, Wind- und Wasserstrom und entladen vor teuren Kraftwerken. Prüfe alte Anlagen und erneuere sie rechtzeitig.</p>'+
 '<h3>Karte</h3><p>Blaue Linien zeigen Mittelspannung, orange Linien Hochspannung. Die Punkte zeigen die Flussrichtung. Rote Ränder warnen vor Engpässen. Tippe links oben auf die Kartenebene für weitere Ansichten.</p>'+
 btn('resetview','Karte zentrieren','secondary')+btn('restart','Neue Partie','danger'))
}
function mission(){
 const t=projects[g.goal]
 show('mission',t?t[0]:'Transformation geschafft',
 t?'<p>'+t[2]+'</p>'+row('Prämie',money(t[1]))+(g.goal>=3?row('Fortschritt',g.streak+' / 24 Std.'):'')+
 btn('startgoal',g.goal===0?'Leitung ab Umspannwerk planen':g.goal===1?'Kraftwerk auswählen':g.goal===2?'Speicher auswählen':'Netz prüfen','primary')+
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
 if(['plants','storage','grid','money','policy','menu','calendar','layers','mission'].includes(a)&&v===undefined){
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
 case 'startgoal':clear();if(g.goal===0){reset();wireTool(20,getNode(g,11));toast('Jetzt Lindenfeld antippen.')}else if(g.goal<=2)buildList(g.goal===1?'plants':'storage');else changeLayer('grid');break
 case 'plants':case 'storage':case 'grid':buildList(a);break
 case 'here':here=true;buildList('plants');break
 case 'select':selectTech(v);if(here){build.point=infoPoint;confirmBuild();here=false}break
 case 'wire':wireTool();break
 case 'from':wireTool(tech[n.type].ports.includes(20)?20:tech[n.type].ports[0],n);break
 case 'voltage':if(build){build.v=id;build.b=null;if(build.a&&!tech[getNode(g,build.a).type].ports.includes(id))build.a=null;build.via=[];buildToolbar()}break
 case 'undo':if(build.via.length)build.via.pop();else build.a=null;buildToolbar();break
 case 'back':build.b=null;build.point=null;buildToolbar();break
 case 'tenure':buy=v==='buy';confirmBuild();break
 case 'place':{
  const result=place(g,build.type,build.point,buy)
  if(typeof result==='string')return toast(result)
  clear();update();wireTool(tech[result.type].ports[0],result);toast('Bau gestartet. Verbinde die Anlage oder schließe das Werkzeug.');break
 }
 case 'finish':{
  const error=wire(g,build.a,build.b,build.v,build.via)
  if(error)return toast(error)
  clear();update();toast(speed?'Leitung in Betrieb':'Angeschlossen · Mit 1× starten');break
 }
 case 'find':focus(n,true);inspect(n);break
 case 'line':inspectLine(l);break
 case 'mode':{const store=getNode(g,selected);store.mode=v;update();inspect(store);break}
 case 'switch':n.enabled=!n.enabled;update();inspect(n);break
 case 'upgrade':spend(n.type==='city'?6:tech[n.type].price*.65,()=>{n.level++;clear()});break
 case 'renew':spend(cost(g,tech[n.type])*.65,()=>{n.born=g.tick;n.enabled=true;n.soc=0;clear()});break
 case 'boost':spend(l.price*.7,()=>{l.level++;clear()});break
 case 'remove':show('remove','Rückbau bestätigen',notice(n?'Alle angeschlossenen Leitungen werden mit entfernt. Das Grundstück wird freigegeben.':'Die Verbindung entfällt sofort.',true)+btn('delete:'+id,'Jetzt abbauen','danger')+btn('close','Abbrechen','secondary'));break
 case 'delete':g.nodes=g.nodes.filter(n=>n.id!==id||n.type==='city');g.lines=g.lines.filter(l=>![l.a,l.b,l.id].includes(id));clear();update();break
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
$('logo').innerHTML=icon('bolt',25);$('menu').innerHTML=icon('menu',22)
$('zoom').innerHTML=btn('zoom:1.28',icon('plus',22),'','aria-label="Vergrößern"')+btn('zoom:0.78125',icon('minus',22),'','aria-label="Verkleinern"')+btn('resetview',icon('locate',20),'','aria-label="Zentrieren"')
controls(tap,redraw);initMap();changeLayer('terrain');sync();hud();time(0);$('boot').hidden=true
requestAnimationFrame(frame)
