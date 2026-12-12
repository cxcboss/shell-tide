'use strict';
(() => {
const {W,H,TAU,shells,flow,clock,bead,nearby,mix,clamp}=TideCore;
const themes=[
 {deep:'#1b5a58',middle:'#27736c',light:'#438c7d',pond:'#4e9986',shallow:'#78a992',sand:'#babd86',dry:'#edcf95',face:'#548578',side:'#305f59',rim:'#70988a',floor:'#286d66',bed:'#1d534f',bright:'#ebd490',kelp:'#699778',coral:'#b77f63'},
 {deep:'#143946',middle:'#205769',light:'#2d707b',pond:'#337f84',shallow:'#568a91',sand:'#7e8a88',dry:'#c8b69b',face:'#516a75',side:'#274b5a',rim:'#728d96',floor:'#254e67',bed:'#12343c',bright:'#a6e1bc',kelp:'#498f81',coral:'#a877a2'},
 {deep:'#3d5950',middle:'#4d785d',light:'#66906e',pond:'#77a073',shallow:'#97a86d',sand:'#baa871',dry:'#efca8c',face:'#7b856a',side:'#576954',rim:'#a7a586',floor:'#516e57',bed:'#3a5147',bright:'#f9d077',kelp:'#7c9b63',coral:'#bc8d59'}
];
function rand(seed){let a=seed;return()=>{a=(Math.imul(a,1664525)+1013904223)>>>0;return a/4294967296}}
function solid(g,fn,c){g.beginPath();fn();g.fillStyle=c;g.fill();}
function line(g,fn,c,w=1){g.beginPath();fn();g.strokeStyle=c;g.lineWidth=w;g.lineCap='round';g.lineJoin='round';g.stroke();}
function ell(g,x,y,rx,ry,c,r=0){solid(g,()=>g.ellipse(x,y,rx,ry,r,0,TAU),c);}
function poly(g,points,c){solid(g,()=>{for(let i=0;i<points.length;i++) i?g.lineTo(...points[i]):g.moveTo(...points[i]);g.closePath()},c);}
function shore(g,yL,xMid,yMid,yR,c){
 solid(g,()=>{g.moveTo(0,yL);g.bezierCurveTo(63,yL-43,108,yL+74,xMid,yMid);g.bezierCurveTo(xMid+76,yMid-45,340,yR-46,400,yR);g.lineTo(400,680);g.lineTo(0,680);g.closePath()},c);
}
function weed(g,x,y,s,r,c){
 g.save();g.translate(x,y);g.rotate(r);g.scale(s,s);
 for(let j=0;j<5;j++){const xx=(j-2)*9,yy=-17-Math.abs(j-2)*3+(j%2)*9;
 solid(g,()=>{g.moveTo(0,1);g.bezierCurveTo(xx*.12,-12,xx*.2,yy-9,xx,yy-11);g.bezierCurveTo(xx*.41,yy+1,xx*.63,yy+5,0,1)},c);}
 g.restore();
}
function pebb(g,x,y,w,h,k,c){ell(g,x,y+3,w,h,k);ell(g,x-1,y,w,h,c);line(g,()=>g.arc(x,y,Math.max(1,w*.58),3.6,4.72),'#f5e5b44a',.8)}
function rock(g,o,t){
 const rnd=rand(o.i*923),pts=[]; const {x,y,rx,ry}=o;
 for(let j=0;j<14;j++){const a=j*TAU/14,k=.89+rnd()*.13;pts.push([Math.cos(a)*rx*k,Math.sin(a)*ry*k]);}
 g.save();g.translate(x,y);
 const p=(s=1,off=0)=>pts.map(([a,b])=>[a*s,b*s+off]);
 poly(g,p(1.105,8),'#dae7b429');poly(g,p(1.003,7),t.side);poly(g,p(.987,3),t.side);poly(g,p(.94,-4),t.face);
 poly(g,[[rx*.9,-ry*.13],[rx*.58,-ry*.69],[rx*.18,-ry*.78],[-rx*.35,-ry*.32],[-rx*.10,-ry*.1],[rx*.42,-ry*.12]],t.rim);
 poly(g,[[-rx*.72,ry*.44],[-rx*.35,ry*.66],[-rx*.19,ry*.91],[rx*.25,ry*.68],[rx*.56,ry*.33],[rx*.22,ry*.30]],'#263f3839');
 line(g,()=>{g.moveTo(-rx*.61,-ry*.47);g.lineTo(-rx*.15,-ry*.40);g.lineTo(rx*.18,-ry*.64);g.lineTo(rx*.49,-ry*.59)},'#e7e6b45f',1.8);
 line(g,()=>{g.moveTo(-rx*.55,ry*.24);g.lineTo(-rx*.31,ry*.30);g.lineTo(rx*.12,ry*.19);g.lineTo(rx*.24,ry*.26);g.lineTo(rx*.47,ry*.19)},'#294f4b80',1.6);
 for(let j=0;j<84;j++){let px=(rnd()-.5)*rx*1.9,py=(rnd()-.5)*ry*1.9;if(Math.hypot(px/rx,py/ry)<.8)ell(g,px,py,.35+rnd()*1.15,.25+rnd()*.70,j%2?'#f1e4ad30':'#1e554638',rnd()*TAU);}
 for(let j=0;j<4;j++){const px=rx*(-.64+rnd()*.90),py=ry*(-.68+rnd()*.99);ell(g,px,py,1+rnd()*4,1+rnd()*2,t.kelp,-.24);}
 g.restore();
}
function spiral(g,x,y,k,angle=0,scale=1){
 const pal=shells[k],path=()=>{g.moveTo(12,1);g.bezierCurveTo(15,10,6,16,-4,15);g.bezierCurveTo(-16,15,-22,6,-20,-5);g.bezierCurveTo(-19,-16,-4,-20,6,-14);g.bezierCurveTo(11,-11,15,-5,12,1);g.closePath()};
 g.save();g.translate(x,y);g.rotate(angle);g.scale(scale*(k==='clay'?1.1:k==='reed'?.91:1),scale*(k==='clay'?.89:k==='reed'?1.05:1));
 ell(g,-1,7,19,13,'#112f316f');g.translate(0,2.5);solid(g,path,pal.shade);g.translate(0,-3.5);solid(g,path,pal.hue);
 line(g,path,pal.shade,1.85);
 for(const tt of [0,.79,1.58,2.37]){
   line(g,()=>{g.moveTo(-13*Math.cos(tt),-11*Math.sin(tt)-3);g.quadraticCurveTo(-7*Math.cos(tt),-8*Math.sin(tt)-5,-4*Math.cos(tt),-3*Math.sin(tt)-4)},'#f6f2cc87',1);
 }
 line(g,()=>{g.moveTo(-10,-11);g.bezierCurveTo(1,-19,12,-8,8,2);g.bezierCurveTo(5,10,-8,9,-10,2);g.bezierCurveTo(-11,-5,-2,-10,3,-5);g.bezierCurveTo(7,1,0,5,-3,0)},pal.shade,2.3);
 line(g,()=>{g.moveTo(-13,-10);g.bezierCurveTo(-6,-15,2,-15,5,-12)},pal.spec,2.1);
 ell(g,-15,-6,1.3,.9,pal.spec,-.3);g.restore();
}
function arrow(g,x,y,vx,vy,len,c,wide=1.2){
 const n=Math.hypot(vx,vy);if(n<.001)return;const a=vx/n,b=vy/n,px=-b,py=a;
 line(g,()=>{g.moveTo(x-a*len*.58,y-b*len*.58);g.quadraticCurveTo(x+px*2,y+py*2,x+a*len*.40,y+b*len*.40);
   g.moveTo(x+a*len*.05+px*4,y+b*len*.05+py*4);g.lineTo(x+a*len*.44,y+b*len*.44);g.lineTo(x+a*len*.05-px*4,y+b*len*.05-py*4);},c,wide);
}
const diamond=(g,x,y,r,c)=>poly(g,[[x,y-r],[x+r*.31,y-r*.22],[x+r*.77,y],[x+r*.28,y+r*.22],[x,y+r],[x-r*.28,y+r*.2],[x-r*.77,y],[x-r*.3,y-r*.22]],c);
function star(g,x,y,k,r,t){
 g.save();g.translate(x,y);g.rotate(r);g.scale(k,k);
 const pts=[];for(let i=0;i<10;i++){const a=i*Math.PI/5,q=i%2?6:14;pts.push([q*Math.cos(a),q*Math.sin(a)]);}
 g.translate(1.8,3);poly(g,pts,'#122f3055');g.translate(-1.8,-3);poly(g,pts,t.coral);
 for(let j=0;j<5;j++){const a=j*TAU/5;ell(g,6*Math.cos(a),6*Math.sin(a),1,1,'#ffefc492');}ell(g,0,0,2.2,2,'#fce4bc84');g.restore();
}
function garden(g,l){
 const p=l.gate,t=themes[l.theme],r=rand(1701+l.theme*101+l.variant*51);
 const coast=(side)=>{
  g.save();g.translate(side?400:0,0);g.scale(side?-1:1,1);
  for(let j=0;j<4;j++){
   const x=20-j*16,y=220+j*70;
   solid(g,()=>{g.moveTo(x-35,-240);g.bezierCurveTo(x+48,40,x-49,88,x,180);g.bezierCurveTo(x+21,y,x-40,297,x-11,410);g.bezierCurveTo(x+9,482,x+2,558,x+34,682);g.bezierCurveTo(x+46,757,x+254,780,x+410,811);g.lineTo(-1300,900);g.lineTo(-1300,-300);g.closePath()},[t.light,t.shallow,t.sand,t.dry][j]);
  }
  for(let j=0;j<205;j++){
   const x=12-r()*160,y=-100+r()*920;
   if(j%15===0)weed(g,x,y,.34+r()*.85,r()-.5,j%3?t.kelp:t.coral);
   else if(j%19===0)star(g,x,y,.6+r()*.55,r()*TAU,t);
   else pebb(g,x,y,.8+r()*4,.4+r()*1.9,'#24534932',j%6?'#d4dbaf78':t.rim);
  }
  for(let j=0;j<5;j++){let x=-74-r()*74,y=75+j*127+r()*39;rock(g,rockData(x,y,25+r()*23,21+r()*25,26+j),t);weed(g,x+12,y+16,1.2,r(),t.kelp);}
  g.restore();
 };
 g.fillStyle=t.deep;g.fillRect(-1300,-1300,3000,3300);
 // Deliberately draw a continuous coast well outside both short edges, never stretch one scanline.
 for(let j=0;j<3;j++){
   const y=10+j*60;
   solid(g,()=>{g.moveTo(-750,y+3);g.bezierCurveTo(-100,y-70,87,y+43,201,y);g.bezierCurveTo(349,y-43,365,y+22,700,y+1);g.lineTo(700,1500);g.lineTo(-750,1500);g.closePath()},[t.middle,t.light,t.pond][j]);
 }
 for(let j=0;j<4;j++){
   const y=554+j*52;
   solid(g,()=>{g.moveTo(-1000,y);g.bezierCurveTo(-32,y-77,90,y+57,230,y);g.bezierCurveTo(285,y-27,338,y-6,730,y-37);g.lineTo(730,1500);g.lineTo(-1000,1500);g.closePath()},[t.light,t.shallow,t.sand,t.dry][j]);
 }
 coast(false);coast(true);
 for(let j=0;j<1640;j++){
  const x=r()*W,y=r()*800-60,ww=.37+r()*1.24,hh=.27+r()*.64;
  ell(g,x,y,ww,hh,j%2?'#102a2817':'#fff6e524',r()*TAU);
 }
 for(let j=0;j<61;j++){let x=r()*W,y=626+r()*126;pebb(g,x,y,.6+r()*4,.7+r()*1.7,'#4364545c',j%4?t.shallow:t.rim)}
 for(let j=0;j<27;j++){const x=r()*W,y=15+r()*567,w=6+r()*35;
   line(g,()=>{g.moveTo(x-w,y);g.quadraticCurveTo(x,y-7,x+w,y-1)},j%3?'#d9f7ce2e':'#e8f7d740',.72+r()*.6);
 }
 for(let j=0;j<12;j++){const x=r()*400,y=142+r()*427;weed(g,x,y,.32+r()*.52,(r()-.5)*1.1,'#13585238');}
 for(const [x,y,sz] of [[34,553,.8],[108,634,.85],[357,64,.52],[309,664,1.15]])star(g,x,y,sz,r()*TAU,t);
 for(const c of l.channels){
   const nw=c.w*1.31;
   line(g,()=>{g.moveTo(c.x,c.y);g.lineTo(c.ex,c.ey)},'#0c46532b',nw);
   for(const side of [-1,1]){
    const a=side*nw*.47;
    line(g,()=>{g.moveTo(c.x-c.uy*a,c.y+c.ux*a);g.quadraticCurveTo((c.x+c.ex)/2-c.uy*a*1.24,(c.y+c.ey)/2+c.ux*a*1.24,c.ex-c.uy*a,c.ey+c.ux*a)},'#cef2d538',1.3);
   }
 }
 if(l.orbit){
  const a=l.orbit;line(g,()=>g.ellipse(a.x,a.y,a.rx,a.ry,0,0,TAU),'#143b4030',65);
  for(const off of [-32,32])line(g,()=>g.ellipse(a.x,a.y,a.rx+off,a.ry+off,0,0,TAU),'#ebf6c13e',1.5);
 }
 for(const o of l.rocks) {
   rock(g,o,t);
   if(o.rx>26&&o.ry>35){
      const x=o.x-o.rx*.44,y=o.y-o.ry*.37;
      weed(g,x,y,.69,-.45,t.kelp);pebb(g,x+1,y,6,3.4,t.side,t.rim);
      if(o.i%2)star(g,o.x+o.rx*.44,o.y+o.ry*.36,.66,.34,t);
   }
 }
 // The cave casts a shadow into the same water as the rocks, even on a rotated board.
 ell(g,p.x,p.y+3,40,27,'#15212742');
}
function rockData(x,y,rx,ry,i){return {x,y,rx,ry,i};}
function background(l,f){
 const b=document.createElement('canvas');b.width=f.px;b.height=f.py;
 const g=b.getContext('2d',{alpha:false});g.setTransform(...f.matrix);garden(g,l);
 return b;
}
function pearl(g,x,y,r){
 ell(g,x,y+r*.35,r*1.12,r*.95,'#2a555c91');
 ell(g,x,y,r,r,'#f4b759');ell(g,x-r*.06,y-r*.15,r*.91,r*.86,'#ffeb9d');
 ell(g,x-r*.19,y-r*.28,r*.67,r*.59,'#fff4c6');ell(g,x-r*.29,y-r*.36,r*.35,r*.39,'#fffff4');
}
function scallop(g,x,y,p,active){
 g.save();g.translate(x,y);
 ell(g,0,9,21,8,'#17363863');
 for(let j=-3;j<=3;j++){
  const a=j*.38,x=Math.sin(a)*13,y=-Math.cos(a)*14+6;
  ell(g,x,y+1,6.5,11,'#9c5744',a);ell(g,x,y-1,5.5,10,active?'#ffb469':'#d59061',a);ell(g,x-.2,y-2,3.7,8,active?'#ffd199':'#ebad74',a);
 }
 ell(g,0,5,17.6,8.8,'#a54c45');ell(g,0,3.2,16.8,7.1,'#e97b52');
 if(active){
    const y=-5-p*3;
    pearl(g,0,y,10.3);
    line(g,()=>g.ellipse(0,1,25+p*2,23+p*1.6,0,.49,2.6),'#fff2bcbb',1.7);
    line(g,()=>g.ellipse(0,1,22+p*2,22+p*2,0,3.52,5.99),'#fff2bcac',1.35);
    diamond(g,17,-21,4+p*3,'#fff6c7');diamond(g,-17,-14,2+(1-p)*2,'#fff6c7');
 }
 for(let j=-2;j<=2;j++)ell(g,j*5.5,10-Math.abs(j)*.88,4.3,3.2,'#ffd190');
 g.restore();
}
function cave(g,s,t,p,land){
 const open=s.count>=2;
 g.save();g.translate(s.l.gate.x,s.l.gate.y);if(land)g.rotate(Math.PI/2);
 const edge=open?'#fed778':t.rim;
 ell(g,0,4,39,23,t.side);ell(g,0,-1,35,20,'#112e35');
 for(let k=0;k<8;k++){
   const a=3.02+k*3.40/7;
   const x=34*Math.cos(a),y=3+25*Math.sin(a);
   pebb(g,x,y,k%2?9.2:10,k%3?8.4:7.3,t.side,k%3?edge:t.sand);
 }
 weed(g,-34,7,.68,-.44,t.kelp);weed(g,38,7,.75,.38,t.kelp);
 if(open){
    line(g,()=>g.ellipse(0,7,31+p*6,15+p*5,0,0,Math.PI),'#fff09ed6',1.9);
    line(g,()=>g.ellipse(0,7,33+p*12,18+p*9,0,0,Math.PI),'#fff6c28c',1.35);
    for(const side of [-1,1])diamond(g,side*(18+p*4),-5-3*p,2.5+3*p,'#ffe9a5');
 }
 // Tiny roof and chimney are the home sigil.
 line(g,()=>{g.moveTo(-8,-.7);g.lineTo(0,-8);g.lineTo(8,-.7);g.moveTo(-5,-1);g.lineTo(-5,5);g.lineTo(5,5);g.lineTo(5,-1)},open?'#fff4af':'#efd49c',2.8);
 for(const side of [-1,1]){
    const x=side*9;
    ell(g,x,20,8.4,8.4,'#15383a');
    line(g,()=>g.arc(x,20,6,0,TAU),s.count>(side<0?0:1)?'#fff09a':'#f2cf84',1.75);
    if(s.count>(side<0?0:1))pearl(g,x,20,5.4);
 }
 if(s.count===3){diamond(g,0,-22,11,'#d07d3f');diamond(g,0,-23,8,'#ffef94');}
 g.restore();
}
function vector(g,x,y,vx,vy,length,strength){
 const n=Math.hypot(vx,vy)||1;
 g.save();g.translate(x,y);g.rotate(Math.atan2(vy/n,vx/n));
 const u=length*.45;
 g.globalAlpha=.50+strength*.46;
 for(const a of [-4,3]){line(g,()=>{g.moveTo(a-2,-u);g.lineTo(a+3,0);g.lineTo(a-2,u)},'#164b4e7d',4);line(g,()=>{g.moveTo(a-2,-u);g.lineTo(a+3,0);g.lineTo(a-2,u)},'#e8f6c9',2.35);}
 g.restore();
}
function water(g,s,t,d,tc){
 const low=d.low,phase=d.phase;
 const k=low?0:Math.cos(s.l.shift*TAU)-Math.cos((s.time/s.l.period+s.l.shift)*TAU);
 const strength=Math.abs(tc.p);
 const count=low?18:34,r=rand(s.i*139+17);
 for(let j=0;j<count;j++){
   const x=36+r()*327,y=83+r()*512,len=6+r()*10;
   if(s.l.rocks.some(o=>Math.hypot((x-o.x)/(o.rx+11),(y-o.y)/(o.ry+11))<1))continue;
   const f=flow(s.l,tc.p,x,y);
   if(Math.hypot(f.x,f.y)>20){
     const dx=f.x*.11,dy=f.y*.11,jump=((phase*.78+j*.74)%1)-.5;
     line(g,()=>{g.moveTo(x+dx*jump,y+dy*jump);g.lineTo(x+dx*(1+jump),y+dy*(1+jump))},'#e6f2cc80',1.5);
   }else{
     const xx=x+Math.sin(j+phase*.8)*4;
     line(g,()=>{g.moveTo(xx,y);g.quadraticCurveTo(xx+len*.42,y-1.9,xx+len,y)},'#d4f6d43a',1.1);
   }
 }
 const used=[];
 for(const c of s.l.channels){
   const dir=Math.sign(c.speed)*tc.sign,n=Math.max(2,Math.round(c.length/58));
   for(let j=0;j<n;j++){
     const q=(j+.5)/n,m=(k*5+Math.sin(phase*2+j)*1.5)*Math.sign(c.speed);
     const x=mix(c.x,c.ex,q)+c.ux*m,y=mix(c.y,c.ey,q)+c.uy*m;
     if(used.some(z=>Math.hypot(x-z.x,y-z.y)<31))continue;
     used.push({x,y});vector(g,x,y,c.ux*dir,c.uy*dir,13+strength*2,strength);
   }
 }
 if(s.l.orbit){
    const o=s.l.orbit,dir=Math.sign(o.speed)*tc.sign;
    for(let j=0;j<17;j++){
      const a=(j+.4)*TAU/17+k*.08*Math.sign(o.speed),x=o.x+o.rx*Math.cos(a),y=o.y+o.ry*Math.sin(a);
      if(!s.l.rocks.some(b=>Math.hypot((x-b.x)/(b.rx+11),(y-b.y)/(b.ry+11))<1))vector(g,x,y,-o.rx*Math.sin(a)*dir,o.ry*Math.cos(a)*dir,14,strength);
    }
 }
}
function crab(g,s,d){
 const n=s.status==='ready'?1:s.pose,phase=s.time*28,nod=Math.sin(phase)*n,ready=s.status==='ready';
 g.save();g.translate(s.x,s.y);g.rotate(s.look+Math.PI/2);
 const squeeze=s.dash>0?.07:0;
 g.scale(1.07-squeeze,1.07+squeeze);
 ell(g,1,7,24,20,'#143e3c60');
 if(s.charge===1&&s.status!=='ready'){
  const strength=s.primed?.98:.69;
  for(const side of [-1,1]){
    line(g,()=>g.arc(0,0,29,side*1.07+(side<0?Math.PI:0),side*1.07+(side<0?Math.PI:0)+1.33),'#63f6d3',2);
    diamond(g,side*25,-16,4*strength,'#e5ffe3');
  }
 }
 if(n>.06){
  g.save();g.globalAlpha=n;
  for(const side of [-1,1])for(let j=0;j<3;j++){
    const by=-4+5.4*j,delta=Math.sin(phase+j*1.74)*3*n;
    const path=()=>{g.moveTo(side*12,by);g.lineTo(side*(20-j*.8),by-1.4+delta);g.lineTo(side*(22-j*.6),by+4+delta);};
    line(g,path,'#713435',5.2);line(g,path,j===0?'#ff9062':'#e56e47',3.3);
  }
  const lift=ready?Math.sin(d.phase*3.4)*1.4:nod*.82;
  g.translate(0,7*(1-n)+lift);
  ell(g,0,-8,16.3,12.6,'#813638');ell(g,0,-10,15.3,11.4,'#db503f');ell(g,-.4,-13,14.5,8,'#fa8153');
  for(const side of [-1,1]){
    g.save();g.translate(18*side,-14+(ready?side*lift:side*nod));
    g.scale(side,1);g.rotate(-.26+n*.08);
    const claw=()=>{g.moveTo(-4,5);g.bezierCurveTo(-9,1,-7,-7,-2,-8);g.lineTo(1,-3);g.lineTo(5,-8);g.bezierCurveTo(10,-4,8,8,-2,7);g.closePath()};
    solid(g,claw,'#ff6842');line(g,claw,'#913e35',1.4);ell(g,-3,-2,1.5,2.5,'#ffbd77',.5);g.restore();
    line(g,()=>{g.moveTo(6*side,-14);g.lineTo(7*side,-22)},'#963836',4.6);
    ell(g,6.8*side,-20,5.7,6.1,'#883a35');ell(g,6.8*side,-20.5,5.1,5.4,'#fff4db');
    ell(g,6.2*side,-20.7,3.25,3.95,'#162f36');ell(g,6.2*side-.9,-22,1.18,1.35,'#ffffdf');
  }
  line(g,()=>g.arc(0,-13,3,.28,Math.PI-.28),'#763a2c',1.75);g.restore();
 }
 spiral(g,4,8*n,s.k,-.24+Math.sin(phase)*.06*n,1+(1-n)*.2);
 if(n<.5){
   g.save();g.globalAlpha=1-2*n;
   for(const side of [-1,1]){
      ell(g,side*6,-18,4.6,4.5,'#ff7854');ell(g,side*6,-18,3.1,3.2,'#19343a');ell(g,side*6-1,-19,1,1,'#fff5d4');
   }
   line(g,()=>g.ellipse(0,4,26,24,0,.32,2.8),'#ffe9a2a8',1.7);g.restore();
 }
 g.restore();
}
function frame(g,b,s,d){
 g.resetTransform();g.drawImage(b,0,0);g.setTransform(...d.f.matrix);
 const t=themes[s.i],p=.5+.5*Math.sin(d.phase*3),land=d.f.land,tc=clock(s.l,s.time);
 water(g,s,t,d,tc);
 if(d.ink){
   const {x,y,ex,ey,force}=d.ink;
   g.save();g.resetTransform();g.scale(d.f.dpr,d.f.dpr);
   const r=d.f.radius;
   g.globalAlpha=.75;ell(g,x,y,r,r,'#163f467d');
   line(g,()=>g.ellipse(x,y,r,r,0,0,TAU),'#fff3c8',1.8);
   if(force>.06){
    line(g,()=>{g.moveTo(x,y);g.lineTo(ex,ey)},'#fff7d5',2.3);
    ell(g,ex,ey,11,11,'#fff2c7');
   }else{
    for(let i=0;i<4;i++){const a=i*TAU/4;arrow(g,x+Math.cos(a)*r*.66,y+Math.sin(a)*r*.66,Math.cos(a),Math.sin(a),10,'#fff3ca',1.45);}
    ell(g,x,y,9,9,'#f9e4b790');
   }
   g.restore();
 }
 for(let j=0;j<3;j++){
   const source=s.l.pearls[j];
   if(s.pearl[j])continue;
   if(source.dx||source.dy)for(let i=-4;i<=4;i++)ell(g,source.x+source.dx*i/4,source.y+source.dy*i/4,1.9,1.9,'#ffe7a1a8');
   const a=bead(s.l,source,s.time);
   g.save();g.translate(a.x,a.y);if(land)g.rotate(Math.PI/2);scallop(g,0,0,p,true);g.restore();
 }
 for(let i=0;i<s.gifts.length;i++){
   const v=s.gifts[i],close=nearby(s)===i,fg=v.k==='reed'?'#d2ffdd':v.k==='clay'?'#ffe3ff':'#ffe1a0';
   g.save();g.translate(v.x,v.y);if(land)g.rotate(Math.PI/2);
   if(Math.hypot(s.x-v.x,s.y-v.y)<30)g.globalAlpha=.43;
   line(g,()=>g.ellipse(0,1,23+p*1.4,21+p,0,0,TAU),close?'#fff1a5':fg+'ac',close?3:1.6);
   spiral(g,2,-1,v.k,-.16,.79);
   for(let j=0;j<(v.k==='clay'?2:1);j++){
    const y=v.k==='reed'?28-j*5:24+j*5;
    const u=v.k==='reed'?-1:1;
    line(g,()=>{g.moveTo(-6,y);g.lineTo(0,y+4*u);g.lineTo(6,y)},fg,2);
   }
   g.restore();
 }
 cave(g,s,t,p,land);
 if(s.count>=2){
    const dx=s.l.gate.x-s.x,dy=s.l.gate.y-s.y,n=Math.hypot(dx,dy)||1;
    if(n>99){
       const r=45+p*3;
       arrow(g,s.x+dx*r/n,s.y+dy*r/n,dx,dy,15,'#31634f',5);
       arrow(g,s.x+dx*r/n,s.y+dy*r/n,dx,dy,15,'#ffed91',2.6);
    }
 }
 if(!d.low)for(const a of d.fx){
   g.globalAlpha=clamp(a.ttl*2,0,1);
   if(a.wave)line(g,()=>g.ellipse(a.x,a.y,a.r,a.r*.69,0,0,TAU),a.c,2);
   else if(a.glint)diamond(g,a.x,a.y,a.r,a.c);
   else ell(g,a.x,a.y,a.r,a.r*.66,a.c);
 }
 g.globalAlpha=1;
 if(s.chain.length){
   let x=s.x,y=s.y;
   for(const b of s.chain){
      line(g,()=>{g.moveTo(x,y);g.lineTo(b.x,b.y)},'#ffe19d96',1.6);x=b.x;y=b.y;
   }
   for(let j=s.chain.length-1;j>=0;j--){const b=s.chain[j];pearl(g,b.x,b.y,7+Math.max(0,.3-b.age)*20);}
 }
 if(s.status==='ready'){
   const a=s.look,r=43+3*p;
   for(let j=0;j<2;j++){
     const n=r+j*7;arrow(g,s.x-Math.cos(a)*n,s.y-Math.sin(a)*n,Math.cos(a),Math.sin(a),8,'#fff2b2',1.8);
   }
 }
 crab(g,s,d);

}
globalThis.TidePaint={background,frame,pearl,spiral,scallop};
})();
