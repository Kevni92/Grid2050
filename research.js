// These are dates of eligibility in the campaign, not historical invention dates.
export const studies={}
function study(id,name,icon,year,price,months,requires,benefit){
 studies[id]={id,name,icon,year,price,months,requires,benefit}
}
study('gasHeat','Abwärmenutzung','flame',1983,8,6,null,'Alle Gaskraftwerke verbrauchen 15 % weniger Brennstoff und stoßen 15 % weniger CO₂ aus.')
study('mast','Windmessprogramm','wind',1983,6,9,null,'Erfasst die Windverhältnisse für die Serienentwicklung von Windparks ab 1991.')
study('cell','Solarzellen im Feldtest','sun',1983,9,12,null,'Testet Module für Solarparks ab 2000.')
study('wind','Windpark','wind',1991,18,18,'mast','Schaltet Windparks mit je 42 MW frei. Gute Standorte findest du auf der Windkarte.')
study('bio','Biogasanlage','leaf',1991,10,9,null,'Schaltet regelbare Erzeuger mit 26 MW frei.')
study('solar','Solarpark','sun',2000,22,12,'cell','Schaltet Solarparks mit je 48 MW frei.')
study('battery','Batteriepark','battery',2005,24,18,null,'Schaltet Netzbatterien mit 160 MWh frei.')
study('home','Quartierspeicher','battery',2014,12,9,'battery','Schaltet lokale Speicher mit 35 MWh am 0,4-kV-Netz frei.')
study('h2','Wasserstoff','flask',2025,44,24,null,'Schaltet Langzeitspeicher mit 2.160 MWh frei.')

export function lock(g,id){
 const s=studies[id]
 if(!s)return ''
 if(g.tick<(s.year-1983)*288)return 'Ab '+s.year
 if(g.done.includes(id))return ''
 if(g.lab?.id===id)return 'Läuft'
 if(s.requires&&!g.done.includes(s.requires))return 'Zuerst '+studies[s.requires].name
 return 'Forschung nötig'
}
export function researchError(g,id){
 const s=studies[id]
 if(!s||g.done.includes(id))return 'Projekt abgeschlossen oder unbekannt'
 if(g.lab)return 'Das Labor ist belegt.'
 const status=lock(g,id)
 if(status!=='Forschung nötig')return status
 return g.cash<s.price?'Budget zu niedrig':''
}
export function research(g,id){
 const error=researchError(g,id)
 if(error)return error
 const s=studies[id]
 g.cash-=s.price
 g.accounts.research=(g.accounts.research||0)-s.price
 g.lab={id,end:g.tick+24*s.months}
}
export function advanceResearch(g){
 if(!g.lab||g.tick<g.lab.end)return ''
 const id=g.lab.id
 g.done.push(id)
 g.lab=null
 return 'Erforscht · '+studies[id].name
}
