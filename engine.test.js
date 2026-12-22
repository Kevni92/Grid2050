import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,wire,connection,tick,solve,year,loan,place,quote,tech,lineCap,makeNode,adoption,clock,active} from './engine.js'
import {routeError,towns,site} from './world.js'
const run=(g,n)=>{for(let i=0;i<n;i++)tick(g)}
test('Lindenfeld mission and the 20 kV connection',()=>{
 const g=fresh()
 assert.equal(year(g),1983)
 assert.ok(solve(g).stats[2].lack>27)
 const q=connection(g,11,2,20)
 assert.equal(wire(g,11,2,20),undefined)
 assert.equal(solve(g).short,0)
 assert.equal(g.cash,230-q.price)
 assert.ok(wire(g,2,11,20))
 assert.equal(g.cash,230-q.price)
 tick(g);assert.equal(g.goal,1)
})
test('Land and voltage rules also apply between waypoints',()=>{
 const g=fresh();g.cash=1000
 assert.ok(quote(g,'nuke',towns[0]).error)
 assert.ok(quote(g,'nuke',{x:480,y:770}).error)
 assert.ok(quote(g,'wind',{x:361,y:567}).error)
 assert.ok(quote(g,'battery',{x:840,y:300}).error)
 assert.ok(wire(g,9,1,110))
 assert.ok(wire(g,9,1,20))
 assert.ok(routeError([{x:905,y:405},{x:1085,y:405}],110))
 assert.equal(routeError([{x:905,y:405},{x:1085,y:405}],20),'')
 assert.ok(routeError([{x:280,y:567},{x:460,y:567}],20))
 assert.equal(site({x:361,y:567}).reserve,true)
})
test('Lease, purchase and construction delay',()=>{
 const a=fresh(),b=fresh(),p={x:850,y:270}
 const n=place(a,'wind',p,false),k=place(b,'wind',p,true)
 assert.ok(n.lease>0);assert.equal(k.lease,0);assert.ok(b.cash<a.cash)
 assert.ok(!active(n,a));run(a,6*24);assert.ok(active(n,a))
 assert.equal(solve(a).stats[n.id].out,0)
 assert.equal(wire(a,n.id,11,20),undefined)
 assert.ok(solve(a).stats[n.id].out>0)
})
test('No power transfers through a disabled transformer',()=>{
 const g=fresh()
 wire(g,11,2,20)
 g.nodes.find(n=>n.id===11).enabled=false
 assert.ok(solve(g).stats[2].lack>0)
})
test('Storage respects losses, charge limit and dispatch mode',()=>{
 const g=fresh();g.nodes=[];g.lines=[]
 const src=makeNode(g,'water',500,600),store=makeNode(g,'battery',550,600),load=makeNode(g,'city',700,740,{base:25})
 g.nodes.push(src,store,load);wire(g,src.id,store.id,20)
 const output=solve(g).stats[src.id].out
 tick(g);assert.ok(Math.abs(store.soc-output*.91)<1e-6&&store.soc>0)
 run(g,9);assert.ok(store.soc<=160)
 src.enabled=false;wire(g,store.id,load.id,20)
 store.mode='hold';assert.equal(solve(g).stats[store.id].out,0)
 store.mode='auto';assert.ok(solve(g).stats[store.id].out>0)
 run(g,10);assert.ok(store.soc>=0)
})
test('Calendar, taxes, energy policy, loans and serialization',()=>{
 const g=fresh()
 assert.ok(loan(g,100));assert.ok(!loan(g,700));assert.equal(g.cash,330)
 run(g,2880)
 assert.equal(g.loans.length,0);assert.ok(g.previous.tax<0)
 assert.deepEqual(solve(JSON.parse(JSON.stringify(g))).accounts,solve(g).accounts)
 assert.equal(clock(g).day,true);g.tick+=12;assert.equal(clock(g).day,false)
 g.tick=288*(2038-1983);g.smart=true;assert.ok(adoption(g).v2g>0)
 assert.equal(solve(g).accounts.eeg,0)
})
test('Long run through 2050, finite balances and cable limits',()=>{
 const g=fresh();wire(g,11,2,20)
 for(let i=0;i<68*288;i++){
  tick(g)
  if(i%24===0){
   const result=solve(g)
   assert.ok(Number.isFinite(g.cash))
   assert.ok(result.supply>=0&&result.supply<=1.00001)
   for(const l of g.lines)assert.ok(Math.abs(result.edges[l.id].flow)<=lineCap(l)+1e-6)
  }
 }
 assert.equal(year(g),2051)
})
test('The first four missions are reachable with construction and storage scheduling',()=>{
 const g=fresh()
 wire(g,11,2,20);tick(g)
 const wind=place(g,'wind',{x:850,y:270},false)
 wire(g,wind.id,11,20);run(g,288)
 assert.equal(g.goal,2)
 const store=place(g,'pump',{x:460,y:450},false)
 assert.equal(wire(g,store.id,9,110),undefined)
 store.mode='peak'
 run(g,900)
 assert.ok(g.goal>=4)
 assert.ok(g.cash>0)
})
