'use strict';
(() => {
const W=400,H=680,R=14,TAU=2*Math.PI;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const mix=(a,b,r)=>a+(b-a)*r;
const smooth=(a,b,t)=>{const r=clamp((t-a)/(b-a),0,1);return r*r*(3-2*r)};
const shells={
 sand:{name:'沙壳',speed:111,drift:.62,power:119,hue:'#ffb151',shade:'#ac5130',spec:'#fff2b1'},
 reed:{name:'轻壳',speed:122,drift:1,power:159,hue:'#6aebce',shade:'#197b77',spec:'#d1f9df'},
 clay:{name:'重壳',speed:96,drift:.17,power:111,hue:'#dc9ccd',shade:'#804c82',spec:'#ffe0d5'}
};
const levels=[{name:'双帆湾',number:'01'},{name:'夜灯弯',number:'02'},{name:'落星环',number:'03'}];
const point=(x,y)=>({x,y});
const rock=(x,y,rx,ry,i)=>({x,y,rx,ry,i});
const clam=(x,y,dx=0,dy=0,offset=0)=>({x,y,dx,dy,offset});
const shell=(x,y,k)=>({x,y,k});
function stream(x,y,ex,ey,w,speed){
 const dx=ex-x,dy=ey-y,length=Math.hypot(dx,dy);
 return {x,y,ex,ey,w,speed,length,ux:dx/length,uy:dy/length};
}
function course(i,variant=false){
 const l={...levels[i],theme:i,variant,limit:(variant?[21,24,23]:[36,40,38])[i],
          period:(variant?[6.7,6,7.3]:[8.8,8.6,9.6])[i],shift:variant?.32:.043,channels:[]};
 if(i===0&&!variant)return Object.assign(l,{
   start:point(200,600),gate:point(200,81),
   gifts:[shell(96,543,'reed'),shell(304,543,'clay')],
   pearls:[clam(75,424),clam(319,397),clam(192,216)],
   rocks:[rock(200,389,59,92,3),rock(76,193,31,42,7),rock(314,226,27,49,2),rock(30,347,13,32,4),rock(364,484,17,39,11)],
   channels:[stream(102,495,102,260,47,111),stream(307,480,307,284,46,-107)]
 });
 if(i===0)return Object.assign(l,{
   start:point(318,583),gate:point(68,87),
   gifts:[shell(217,586,'clay'),shell(333,496,'reed')],
   pearls:[clam(72,455),clam(327,283,0,43,.12),clam(176,153,34,9,.43)],
   rocks:[rock(179,355,101,49,12),rock(111,560,33,48,6),rock(223,240,29,34,8),rock(74,201,26,38,9),rock(349,128,33,48,14)],
   channels:[stream(280,468,106,468,51,141),stream(330,395,331,189,46,-130),stream(54,379,53,246,34,136)]
 });
 if(i===1&&!variant)return Object.assign(l,{
   start:point(69,595),gate:point(330,580),
   gifts:[shell(49,487,'clay'),shell(125,529,'reed')],
   pearls:[clam(67,309),clam(213,72,42,0,.27),clam(323,401,9,39,.12)],
   rocks:[rock(202,518,62,164,4),rock(205,210,59,86,16),rock(58,185,24,36,17),rock(347,252,23,31,8),rock(316,118,18,28,11)],
   channels:[stream(89,325,306,325,39,-152),stream(103,84,293,84,42,123),stream(296,183,296,465,45,77)]
 });
 if(i===1)return Object.assign(l,{
   start:point(329,80),gate:point(73,84),
   gifts:[shell(255,130,'clay'),shell(342,193,'reed')],
   pearls:[clam(320,349,16,33,.45),clam(175,598,89,5,.13),clam(70,240,10,43,.31)],
   rocks:[rock(190,150,44,175,9),rock(205,474,80,79,12),rock(351,485,19,44,14),rock(45,393,13,45,17),rock(33,152,15,19,21)],
   channels:[stream(302,358,95,358,46,165),stream(330,599,87,599,49,-155),stream(294,214,294,311,44,93)]
 });
 if(!variant)return Object.assign(l,{
   start:point(201,70),gate:point(200,332),
   gifts:[shell(110,99,'reed'),shell(293,101,'clay')],
   pearls:[clam(57,280,0,41,.29),clam(341,331,6,51,.70),clam(202,576,52,0,.07)],
   rocks:[rock(203,210,74,37,10),rock(122,416,33,72,13),rock(279,420,33,69,5),rock(361,167,21,31,15),rock(30,481,16,44,8),rock(325,597,30,22,9)],
   orbit:{x:200,y:341,rx:143,ry:228,speed:144}
 });
 return Object.assign(l,{
    start:point(58,326),gate:point(201,353),
    gifts:[shell(80,226,'clay'),shell(57,420,'reed')],
    pearls:[clam(164,106,72,0,.19),clam(337,339,0,76,.29),clam(179,577,78,1,.67)],
    rocks:[rock(116,317,29,65,15),rock(266,236,50,34,7),rock(227,465,64,28,17),rock(97,468,17,27,1),rock(37,160,31,32,16),rock(357,491,17,38,4)],
    orbit:{x:200,y:341,rx:143,ry:228,speed:-164}
 });
}
// A single tidal clock controls all streams; paired streams run in opposite directions.
function clock(l,t){
 const cycle=2*(t/l.period+l.shift);
 const half=cycle-Math.floor(cycle);
 return {p:Math.sin(Math.PI*cycle),sign:Math.floor(cycle)%2?-1:1,left:(1-half)*l.period*.5,part:1-half};
}
function flow(l,p,x,y){
 if(l.orbit){
   const o=l.orbit,dx=(x-o.x)/o.rx,dy=(y-o.y)/o.ry,len=Math.hypot(dx,dy);
   const amount=(1-smooth(.14,.42,Math.abs(len-1)))*o.speed*p;
   const vx=-dy*o.rx,vy=dx*o.ry,n=Math.max(1,Math.hypot(vx,vy));
   return {x:vx/n*amount,y:vy/n*amount};
 }
 let vx=0,vy=0;
 for(const c of l.channels){
    const dx=x-c.x,dy=y-c.y,t=dx*c.ux+dy*c.uy,s=Math.abs(-dx*c.uy+dy*c.ux);
    const w=(1-smooth(c.w*.56,c.w*1.12,s))*smooth(-26,23,t)*(1-smooth(c.length-23,c.length+26,t));
    vx+=c.ux*w*c.speed*p;vy+=c.uy*w*c.speed*p;
 }
 return {x:vx,y:vy};
}
function bead(l,b,t){
 const k=Math.sin(TAU*(t/l.period+b.offset));
 return {x:b.x+b.dx*k,y:b.y+b.dy*k};
}
function make(i=0,variant=false){
 const l=course(i,variant);
 return {i,l,time:0,status:'ready',x:l.start.x,y:l.start.y,vx:0,vy:0,held:false,pose:0,look:Math.atan2(l.gate.y-l.start.y,l.gate.x-l.start.x),
         k:'sand',gifts:l.gifts.map(o=>({...o})),lock:-1,pearl:[false,false,false],count:0,chain:[],events:[],
         charge:0,primed:false,dash:0,boosts:0,swaps:0,surf:false,splash:0,gateHit:false,alert:0,order:[]};
}
function emit(s,kind,extra){s.events.push({x:s.x,y:s.y,kind,...extra})}
function nearby(s){
 return s.gifts.findIndex((b,j)=>j!==s.lock&&s.k!==b.k&&Math.hypot(s.x-b.x,s.y-b.y)<36);
}
// Keep the shell on the rock boundary; remove only normal velocity, never teleport either end of a route.
function resolve(s){
 for(let pass=0;pass<3;pass++){
   s.x=clamp(s.x,26,374);s.y=clamp(s.y,42,637);
   for(const o of s.l.rocks){
     const dx=s.x-o.x,dy=s.y-o.y,a=o.rx+R,b=o.ry+R;
     const depth=Math.hypot(dx/a,dy/b);if(depth>=1)continue;
     const gx=dx/(a*a),gy=dy/(b*b),n=Math.max(.0001,Math.hypot(gx,gy));
     const nx=gx/n,ny=gy/n,delta=(1-depth)*depth/n;
     s.x+=nx*delta;s.y+=ny*delta;
     if(s.x<26||s.x>374){
       s.x=clamp(s.x,26,374);
       s.y=o.y+Math.sign(dy||1)*b*Math.sqrt(Math.max(0,1-((s.x-o.x)/a)**2));
     }
     if(s.y<42||s.y>637){
       s.y=clamp(s.y,42,637);
       s.x=o.x+Math.sign(dx||1)*a*Math.sqrt(Math.max(0,1-((s.y-o.y)/b)**2));
     }
     const impact=Math.min(0,s.vx*nx+s.vy*ny);
     s.vx-=nx*impact;s.vy-=ny*impact;
     if(impact< -67&&s.splash<=0){s.splash=.6;emit(s,'rock',{x:s.x-nx*16,y:s.y-ny*16});}
   }
 }
}
function updateChain(s,d){
 let x=s.x,y=s.y;
 for(let j=0;j<s.chain.length;j++){
  const b=s.chain[j],dx=x-b.x,dy=y-b.y,n=Math.hypot(dx,dy),rest=j===0?34:16;
  const behind=s.look+Math.PI,feel=s.held?.33:.6;
  if(n>rest){
    const delta=(n-rest)*(1-Math.exp(-d*17));
    b.x+=dx*delta/n;b.y+=dy*delta/n;
  }
  if(!s.held||n<rest*.9){
    const a=behind+Math.sin(s.time*3.2-j*.81)*feel;
    const k=1-Math.exp(-d*10);
    b.x=mix(b.x,x+Math.cos(a)*rest,k);
    b.y=mix(b.y,y+Math.sin(a)*rest,k);
  }
  b.age+=d;x=b.x;y=b.y;
 }
}
function step(s,d,input){
 const a=input.force,on=a>.06;
 if(s.status==='ready'&&on){s.status='play';emit(s,'go');}
 if(s.status!=='play')return;
 const was=s.held;s.held=on;s.time+=d;s.pose=mix(s.pose,on?1:0,1-Math.exp(-d*18));
 if(on&&!was)emit(s,'step');
 if(!on&&was){
   emit(s,'tuck');s.vx=s.vy=0;s.dash=0;
   const i=nearby(s);
   if(i>=0){
    const b=s.gifts[i],prev=s.k;s.k=b.k;b.k=prev;s.lock=i;s.swaps++;emit(s,'swap',{k:s.k});
   }
   if(s.charge>=1){s.primed=true;emit(s,'brace');}
 }
 const shell=shells[s.k],p=clock(s.l,s.time).p,f=flow(s.l,p,s.x,s.y);
 s.splash=Math.max(0,s.splash-d);
 if(on){
    if(s.primed&&a>.65){
       s.dash=.47;s.charge=0;s.primed=false;s.boosts++;emit(s,'burst');
    }
    const q=a*(.82+.18*a),boost=s.dash>0?shell.power*smooth(0,.32,s.dash):0;
    const speed=shell.speed*q+boost,gain=shell.drift*smooth(.06,.66,a)*(s.dash>0?.38:1);
    const k=1-Math.exp(-d*(boost?29:18));
    s.vx=mix(s.vx,input.x*speed+f.x*gain,k);s.vy=mix(s.vy,input.y*speed+f.y*gain,k);
    s.x+=s.vx*d;s.y+=s.vy*d;
    const heading=Math.atan2(input.y,input.x);
    const turn=Math.atan2(Math.sin(heading-s.look),Math.cos(heading-s.look));
    s.look+=turn*(1-Math.exp(-d*17));resolve(s);
    const aid=input.x*f.x+input.y*f.y,scud=aid>42&&a>.62&&Math.hypot(s.vx,s.vy)>100&&s.dash===0;
    if(scud&&!s.surf)emit(s,'surf');s.surf=scud;
    if(scud&&s.charge<1){
      s.charge=Math.min(1,s.charge+d*(.36+aid*.0055));
      if(s.charge===1)emit(s,'charge');
    }
    s.dash=Math.max(0,s.dash-d);
    if(s.lock>=0){const b=s.gifts[s.lock];if(Math.hypot(s.x-b.x,s.y-b.y)>49)s.lock=-1;}
 }else s.surf=false;
 for(let j=0;j<3;j++){
   if(s.pearl[j])continue;
   const b=bead(s.l,s.l.pearls[j],s.time);
   if(Math.hypot(s.x-b.x,s.y-b.y)<32){
      s.pearl[j]=true;s.count++;s.order.push(j);s.chain.push({...b,age:0});s.charge=1;
      if(!on)s.primed=true;
      emit(s,'pearl',{n:s.count-1,...b});
      if(s.count===2)emit(s,'open',s.l.gate);
      if(s.count===3)emit(s,'crown');
   }
 }
 updateChain(s,d);
 const gate=s.l.gate,inside=Math.hypot(s.x-gate.x,(s.y-gate.y)*1.1)<39;
 if(inside&&s.count>=2){s.status='won';emit(s,'win',{full:s.count===3});return}
 if(inside&&!s.gateHit)emit(s,'need');s.gateHit=inside;
 const left=Math.max(0,s.l.limit-s.time);
 if(left<=7&&s.alert!==Math.ceil(left)){s.alert=Math.ceil(left);if(s.alert>0)emit(s,'tick',{n:s.alert});}
 if(left<=0){s.status='lost';s.time=s.l.limit;emit(s,'end');}
}
globalThis.TideCore={W,H,R,TAU,levels,shells,course,clock,flow,bead,make,step,nearby,mix,smooth,clamp};
})();
