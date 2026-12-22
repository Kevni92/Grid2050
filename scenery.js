// Small perspective drawings anchored at the electrical connection.
export function facility(c,type,x,y,scale,time){
 c.save();c.translate(x,y);c.scale(scale,scale)
 const ink='#303b3b',cream='#fff6d8'
 function poly(color,...p){
  c.beginPath()
  for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1])
  c.closePath();c.fillStyle=color;c.fill();c.strokeStyle=ink;c.lineWidth=1;c.stroke()
 }
 function beam(color,width,...p){
  c.beginPath()
  for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1])
  c.lineWidth=width;c.strokeStyle=color;c.stroke()
 }
 function oval(x,y,rx,ry,col){
  c.beginPath();c.ellipse(x,y,rx,ry,0,0,7);c.fillStyle=col;c.fill();c.strokeStyle=ink;c.lineWidth=1;c.stroke()
 }
 function block(x,y,w,h,top,face=cream){
  poly(face,x,y,x+w,y,x+w,y-h,x,y-h)
  poly('#707979',x+w,y,x+w+6,y-4,x+w+6,y-h-4,x+w,y-h)
  poly(top,x,y-h,x+6,y-h-4,x+w+6,y-h-4,x+w,y-h)
  for(let i=x+3;i<x+w-1;i+=4)beam(ink,1.6,i,y-h+3,i,y-h+5)
 }
 function stack(x,y,h){
  poly(cream,x-3,y,x-2,y-h,x+2,y-h,x+3,y)
  for(let k=0;k<3;k++)beam('#d4401e',3.3,x-1.6,y-h+2+k*7,x+1.6,y-h+2+k*7)
  beam(ink,1.4,x-2,y-h,x+2,y-h)
 }
 c.fillStyle='#28342f4a';c.beginPath();c.ellipse(4,6,24,7,-.14,0,7);c.fill()
 poly('#d5cbb0',-22,9,-10,-3,23,-3,13,9)
 if(type==='coal'||type==='gas'||type==='nuke'){
  if(type==='nuke'){
   for(const a of [-8,6]){
    poly(cream,a-8,0,a-5,-13,a-6,-23,a+6,-23,a+5,-13,a+8,0)
    oval(a,-23,6,2,'#78787a')
   }
  }else{
   stack(-7,0,32)
   if(type==='coal')stack(3,-1,26)
   block(2,2,12,16,type==='gas'?'#45adba':'#ca6239')
  }
  block(-17,7,21,10,type==='gas'?'#5086ae':'#b9512b')
  block(5,7,8,7,'#f8cb64')
 }else if(type==='tx'||type==='big'||type==='small'){
  for(const a of [-11,8]){
   beam(ink,2,a-4,4,a-4,-12,a+5,-12,a+5,4)
   for(let i=-4;i<=5;i+=4)beam(cream,1.3,a+i,-11,a+i,-7)
  }
  beam(ink,1.2,-17,-12,16,-12);beam(ink,1,-17,-8,16,-8)
  block(-12,6,10,7,'#efa532','#afbdbe');block(1,6,9,7,'#efa532','#afbdbe')
 }else if(type==='wind'){
  for(const [a,b] of [[10,-17],[-9,-23]]){
   beam(ink,4,a,7,a,b);beam(cream,2.4,a,7,a,b)
   c.save();c.translate(a,b);c.rotate(time/1300)
   for(let i=0;i<3;i++){c.rotate(Math.PI*2/3);poly(cream,-1,0,0,-15,2,-6,1,0)}
   c.restore();oval(0,0,2,2,'#e85426')
  }
 }else if(type==='solar'){
  for(let j=-10;j<=1;j+=10)for(let i=-18;i<12;i+=11){
   poly('#245c95',i,j+6,i+5,j-2,i+15,j-2,i+10,j+6)
   beam('#e4f6ff',.7,i+3,j+2,i+12,j+2)
  }
 }else if(type==='water'||type==='pump'){
  block(-15,4,27,12,'#247fa9')
  for(let i=-12;i<12;i+=7){
   poly('#3face4',i,0,i+4,0,i+1,9,i-4,9);beam(cream,1,i+1,0,i-2,8)
  }
  block(0,-8,10,7,'#bf5534')
 }else if(type==='bio'||type==='h2'){
  for(const a of [-8,7]){
   poly(cream,a-7,5,a-7,-9,a+7,-9,a+7,5)
   oval(a,-9,7,4,type==='bio'?'#5c9542':'#9e7bc9')
  }
 }else{
  block(-11,-1,22,10,'#4e8d92');block(-17,7,22,10,'#6ac3b6')
  beam('#eaae34',2,10,6,15,0,10,0,14,-6)
 }
 c.restore()
}
