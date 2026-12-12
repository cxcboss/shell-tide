'use strict';
(() => {
const legacy='shell-tide-v4',record=legacy+':record:v1:',mute=legacy+':pref:mute',last=legacy+':pref:slot';
const slots=()=>Array(6).fill(null),valid=(t)=>Number.isFinite(t)&&t>0&&t<=40;
const slotOK=i=>Number.isInteger(i)&&i>=0&&i<6;
const lower=(a,b)=>a===null?b:b===null?a:Math.min(a,b);
function read(storage,key){try{return storage.getItem(key)}catch{return undefined}}
function access(){try{return window.localStorage}catch{return null}}
function legacyBook(raw){
 const v={best:slots(),full:slots(),muted:false,slot:0};
 let o;
 try{o=JSON.parse(raw)}catch{return v}
 if(!o)return v;
 v.muted=o.muted===true;if(slotOK(o.slot))v.slot=o.slot;
 for(let i=0;i<6;i++){
   const b=Array.isArray(o.best)?o.best[i]:null,f=o.full?.[i];
   if(!valid(b))continue;
   v.best[i]=b;if(valid(f)&&f>=b)v.full[i]=f;
 }
 return v;
}
function scan(storage){
 if(!storage)return null;
 const disk={b:slots(),f:slots(),entries:[]};
 let keys;
 try{keys=Object.keys(storage)}catch{return null}
 for(const key of keys){
   if(!key.startsWith(record)||key.length>record.length+32)continue;
   const [id,kind,sec,extra]=key.slice(record.length).split(':'),slot=Number(id),time=Number(sec);
   if(extra!==undefined||!slotOK(slot)||String(slot)!==id||(kind!=='b'&&kind!=='f')||!valid(time)||String(time)!==sec||read(storage,key)!=='1')continue;
   disk[kind][slot]=lower(disk[kind][slot],time);disk.entries.push({key,slot,kind,time});
 }
 return disk;
}
function push(storage,disk,slot,kind,time){
 const old=disk[kind][slot];
 if(old===null||time<old){
   const key=record+slot+':'+kind+':'+time;
   try{storage.setItem(key,'1')}catch{return false}
   disk[kind][slot]=time;
 }
 // Immutable score keys may share a time but never overwrite a different time or result type.
 // Only remove worse entries after a better durable key exists. A racing cleanup can
 // remove that witness only when an even better durable key exists, so the minimum survives.
 const floor=disk[kind][slot];
 for(const v of disk.entries){
   if(v.slot===slot&&v.kind===kind&&v.time>floor)try{storage.removeItem(v.key)}catch{}
 }
 return true;
}
function create(){
 const book={best:slots(),full:slots(),muted:false,slot:0};
 const pending={b:slots(),f:slots()};
 let legacyRaw,old=legacyBook(null),localMute=false;
 function merge(slot,kind,time){
   if(time===null)return;
   book.best[slot]=lower(book.best[slot],time);
   if(kind==='f')book.full[slot]=lower(book.full[slot],time);
 }
 function queue(slot,kind,time){
   merge(slot,kind,time);pending[kind][slot]=lower(pending[kind][slot],time);
 }
 function importOld(data){
   for(let slot=0;slot<6;slot++){
     if(data.full[slot]!==null)queue(slot,'f',data.full[slot]);
     if(data.best[slot]!==data.full[slot])queue(slot,'b',data.best[slot]);
   }
 }
 function flush(storage,disk){
   if(!disk)return;
   for(let slot=0;slot<6;slot++){
     for(const kind of ['f','b']){
       const time=pending[kind][slot];
       if(time===null)continue;
       if((kind==='b'&&disk.f[slot]!==null&&disk.f[slot]<=time)||push(storage,disk,slot,kind,time)){
         pending[kind][slot]=null;
       }
     }
   }
 }
 function refresh(event){
   const best=[...book.best],full=[...book.full],muted=book.muted;
   const storage=access();
   if(storage){
     const now=read(storage,legacy);
     if(now!==undefined&&now!==legacyRaw){legacyRaw=now;old=legacyBook(now);importOld(old)}
     // A still-open old tab can replace the legacy object before a newer tab
     // reads it. Storage events carry the actual values from both old writes.
     if(event?.key===legacy&&event.newValue!==null){
       importOld(legacyBook(event.oldValue));importOld(legacyBook(event.newValue));
     }
     const disk=scan(storage);
     if(disk)for(let slot=0;slot<6;slot++){merge(slot,'b',disk.b[slot]);merge(slot,'f',disk.f[slot])}
     flush(storage,disk);
     const m=read(storage,mute),l=read(storage,last);
     if(!localMute&&m!==undefined)book.muted=m==='1'||(m!=='0'&&old.muted);
     if(l!==undefined)book.slot=l!==null&&/^[0-5]$/.test(l)?Number(l):old.slot;
   }
   return {scores:best.some((n,i)=>n!==book.best[i]||full[i]!==book.full[i]),sound:muted!==book.muted};
 }
 function win(slot,time,full){
   const dynamic=refresh(),previous=(full?book.full:book.best)[slot];
   if(!slotOK(slot)||!valid(time))return {...dynamic,previous,saved:false};
   queue(slot,full?'f':'b',time);
   const storage=access(),disk=scan(storage);
   flush(storage,disk);
   const durableBest=disk&&lower(disk.b[slot],disk.f[slot]);
   const saved=durableBest!==null&&durableBest<=book.best[slot]&&(!full||disk.f[slot]!==null&&disk.f[slot]<=book.full[slot]);
   return {...dynamic,scores:true,previous,saved};
 }
 function select(slot){
   book.slot=slot;
   try{access()?.setItem(last,String(slot))}catch{}
 }
 function silenced(value){
   book.muted=value;
   try{
     const storage=access();
     if(!storage){localMute=true;return}
     storage.setItem(mute,value?'1':'0');localMute=false;
   }catch{localMute=true}
 }
 refresh();
 return {book,refresh,win,select,silenced};
}
function listens(e){
 if(e.key!==legacy&&e.key!==mute&&e.key!==last&&!e.key?.startsWith(record))return false;
 return e.storageArea!==null&&e.storageArea===access();
}
globalThis.TideSave={create,listens};
})();

// Game entry: storage and its caller share one deployment asset.
(() => {
const {W,H,TAU,levels,shells,make,clock,step,nearby,clamp}=TideCore;
const $=id=>document.getElementById(id),set=(id,t)=>{if($(id).textContent!==t)$(id).textContent=t};
const stage=document.querySelector('.stage'),canvas=$('pool'),g=canvas.getContext('2d',{alpha:false});
const modal=$('modal'),venues=$('venues'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
const landQuery=matchMedia('(orientation: landscape) and (min-aspect-ratio: 6/5)');
const icons={
 on:'M3 10h4l5-4v12l-5-4H3zM16 9a4 4 0 0 1 0 6M18.5 7a7 7 0 0 1 0 10',
 off:'M3 10h4l5-4v12l-5-4H3zM16 10l5 5m0-5-5 5',
 book:'M4 8c0-2 2-4 4-4 3 0 4 2 4 2s1-2 4-2c2 0 4 2 4 4v12q-4-3-8 0-4-3-8 0zM12 6v14M6.8 9l2 .4M15 10l2-.5'
};
const icon=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icons[k]+'"/></svg>';
const progress=TideSave.create(),book=progress.book;
const unlocked=n=>n>=0&&n<6&&(n>=3?!!book.best[n-3]:n===0||!!book.best[n-1]);
let activeSlot=unlocked(book.slot)?book.slot:0;
const zero={x:0,y:0,force:0};
let s=make(activeSlot%3,activeSlot>=3),f,world,fx=[],phase=0,pointer=null,input=zero,keys=new Set(),mode='',last=performance.now(),acc=0;
let cue='',cueEnd=0,dirty=true,lastHud=-1,previousShell='',finished=false;
function sound(){
 TideAudio.mute(book.muted);if(document.hidden||mode==='atlas')TideAudio.pause(true);$('sound').innerHTML=icon(book.muted?'off':'on');$('sound').setAttribute('aria-label',book.muted?'打开声音':'关闭声音');
}
$('book').innerHTML=icon('book');sound();
function reflect(delta){
 if(delta.sound)sound();
 if(delta.scores&&mode==='atlas')atlasRows();
}
window.addEventListener('storage',e=>{if(TideSave.listens(e))reflect(progress.refresh(e))});
function reset(cancel=false){
 if(pointer){
    const id=pointer.id;pointer=null;
    if(canvas.hasPointerCapture(id))try{canvas.releasePointerCapture(id)}catch{}
 }
 keys.clear();input=zero;
 if(cancel){
   s.held=false;s.dash=s.vx=s.vy=0;s.surf=false;
   if(s.charge>=1)s.primed=true;
 }
}
function resize(){
 const a=stage.getBoundingClientRect(),b=$('field').getBoundingClientRect(),land=landQuery.matches;
 const scale=Math.max(.001,Math.min(b.width/(land?H:W),b.height/(land?W:H)));
 const cx=b.left-a.left+b.width/2,cy=b.top-a.top+b.height/2;
 const dpr=Math.min(2,Math.max(1,devicePixelRatio||1)),k=dpr*scale;
 const matrix=land?[0,-k,k,0,cx*dpr-H*k/2,cy*dpr+W*k/2]:[k,0,0,k,cx*dpr-W*k/2,cy*dpr-H*k/2];
 const px=Math.max(1,Math.round(a.width*dpr)),py=Math.max(1,Math.round(a.height*dpr));
 if(f&&f.px===px&&f.py===py&&f.b.left===a.left&&f.b.top===a.top&&f.land===land&&f.matrix.every((n,j)=>n===matrix[j]))return;
 if(canvas.width!==px)canvas.width=px;
 if(canvas.height!==py)canvas.height=py;
 f={land,dpr,scale,matrix,px:canvas.width,py:canvas.height,b:a,radius:clamp(scale*40,28,45)};
 world=TidePaint.background(s.l,f);reset(true);render();
}
const ro=new ResizeObserver(resize);ro.observe(stage);ro.observe($('field'));resize();
function vector(x,y){
 const n=Math.hypot(x,y),a=clamp((n-3)/(f.radius-3),0,1),vx=x/(n||1),vy=y/(n||1);
 if(pointer){pointer.ox=vx*a*f.radius;pointer.oy=vy*a*f.radius;}
 input=f.land?{x:-vy,y:vx,force:a}:{x:vx,y:vy,force:a};
}
canvas.addEventListener('pointerdown',e=>{
 if(mode||finished||e.button>0)return;
 if(pointer&&pointer.id!==e.pointerId){reset(true);return}
 if(e.pointerType!=='mouse'&&!e.isPrimary)return;
 TideAudio.init();e.preventDefault();canvas.classList.remove('keyboard');canvas.focus({preventScroll:true});
 canvas.setPointerCapture(e.pointerId);
 pointer={x:e.clientX,y:e.clientY,id:e.pointerId,ox:0,oy:0};input=zero;
});
canvas.addEventListener('pointermove',e=>{if(e.pointerId===pointer?.id)vector(e.clientX-pointer.x,e.clientY-pointer.y);});
for(const action of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(action,e=>{if(e.pointerId===pointer?.id)reset(action!=='pointerup');});
function keyboard(){
 const dx=Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft')),dy=Number(keys.has('ArrowDown'))-Number(keys.has('ArrowUp'));
 vector(dx*70,dy*70);
}
document.addEventListener('keydown',e=>{if(e.key==='Tab'||e.key.startsWith('Arrow'))canvas.classList.add('keyboard');},true);
canvas.addEventListener('keydown',e=>{
 if(e.isComposing||!e.key.startsWith('Arrow')||mode||finished)return;
 e.preventDefault();TideAudio.init();keys.add(e.key);keyboard();
});
canvas.addEventListener('keyup',e=>{if(keys.delete(e.key))keyboard()});
canvas.addEventListener('blur',()=>reset(true));
document.addEventListener('visibilitychange',()=>{
 reset(true);if(!document.hidden)reflect(progress.refresh());TideAudio.pause(document.hidden||mode==='atlas');last=performance.now();acc=0;
});
function wearable(){
 if(previousShell===s.k)return;
 previousShell=s.k;
 const ctx=$('shell').getContext('2d');ctx.clearRect(0,0,50,50);
 TidePaint.spiral(ctx,28,24,s.k,-.24,1.19);
 set('shell-name',shells[s.k].name);
}
const title=l=>l.number+' '+l.name+(l.variant?' · 变潮':'');
function hud(){
 const left=Math.max(0,s.l.limit-s.time),tc=clock(s.l,s.time);
 set('level',title(s.l));set('remain',Math.ceil(left)+' 秒');
 $('clock').classList.toggle('low',left<=7);
 $('time-fill').style.transform='scaleX('+left/s.l.limit+')';
 $('energy').style.transform='scaleX('+s.charge+')';
 set('tide',(Math.ceil(tc.left*10)/10).toFixed(1)+' 秒换流');
 $('tide').parentElement.classList.toggle('soon',tc.left<1.3);
 if(dirty){
   for(const [i,n] of [...$('pearls').children].entries())n.classList.toggle('on',i<s.count);
   $('pearls').setAttribute('aria-label',s.count+' 枚潮珠');
   set('task',['集 2 珠回巢','再集 1 珠','回巢 · 可满珠','满珠回巢'][s.count]);wearable();
   dirty=false;
 }
 const target=nearby(s),busy=s.time<cueEnd;
 let a='',b='';
 if(s.status==='ready'){a='拖动掌舵';b='松手定锚';}
 else if(s.status!=='play'){a=s.status==='won'?'已回巢':'退潮了';b=s.count+' 枚潮珠';}
 else if(target>=0&&s.held){a='松手换'+shells[s.gifts[target].k].name;b=s.gifts[target].k==='clay'?'逆流更稳':s.gifts[target].k==='reed'?'顺流更快':'灵活转向';}
 else if(s.dash>0){a='破浪！';b='松手停住';}
 else if(s.primed){a='再拖冲刺';b=busy?cue:'短拖可微调';}
 else if(s.charge>=1){a='松手蓄势';b=busy?cue:'再拖冲刺';}
 else if(!s.held){a=busy?cue:'拖动掌舵';b='顺流蓄力';}
 else{a=busy?cue:s.surf?'借潮滑行':'松手停住';b=s.count<2?'靠近海贝':'跟着金箭头';}
 set('action',a);set('cue',b);
}
function sparks(ev){
 const gold=['crown','open','pearl','win'].includes(ev.kind);
 const sea=['burst','surf','swap','charge'].includes(ev.kind);
 const hits=gold?18:sea?11:5;
 if(!gold&&!sea&&!['rock','tuck','brace','need'].includes(ev.kind))return;
 const color=gold?'#fff2ab':sea?'#bdf9e3':'#ffe7be';
 for(let j=0;j<hits;j++){
  const a=Math.random()*TAU,v=16+Math.random()*(gold?77:43);
  fx.push({x:ev.x,y:ev.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,r:1.4+Math.random()*3.4,c:color,ttl:.32+Math.random()*.42,glint:gold&&j%2===0});
 }
 fx.push({x:ev.x,y:ev.y,vx:0,vy:0,r:15,c:color,ttl:.61,wave:true});
}
function react(ev){
 TideAudio.event(ev.kind,ev);if(!reduced.matches)sparks(ev);dirty=true;
 const messages={swap:'换上'+shells[s.k].name,pearl:'潮珠 +1',charge:'潮力已满',open:'巢门已开',crown:'满珠！',need:'还缺 '+(2-s.count)+' 珠',burst:'破浪冲刺'};
 if(messages[ev.kind]){cue=messages[ev.kind];cueEnd=s.time+1.15;set('live',cue);}
}
function badge(win){
 const ctx=$('badge').getContext('2d');ctx.resetTransform();ctx.clearRect(0,0,360,148);ctx.scale(2,2);
 ctx.fillStyle='#dbb673';ctx.beginPath();ctx.ellipse(90,61,61,6,0,0,TAU);ctx.fill();
 if(!win){TidePaint.spiral(ctx,93,39,s.k,-.37,1.36);return}
 for(let i=0;i<3;i++){
   ctx.save();ctx.translate(42+i*48,i===1?32:42);ctx.scale(.97,.97);TidePaint.scallop(ctx,0,0,.65,i<s.count);ctx.restore();
 }
}
function atlasScroll(){
 const more=modal.open&&mode==='atlas'&&venues.scrollTop+venues.clientHeight<venues.scrollHeight-2;
 modal.classList.toggle('atlas-more',more);
}
venues.addEventListener('scroll',atlasScroll,{passive:true});
new ResizeObserver(atlasScroll).observe(venues);
function show(name){
 mode=name;reset(true);modal.classList.toggle('atlas',mode==='atlas');
 if(!modal.open)modal.showModal();modal.scrollTop=0;venues.scrollTop=0;
 $('primary').focus({preventScroll:true});atlasScroll();set('live',$('result-title').textContent);
}
function close(){
 if(modal.open)modal.close();mode='';reset(true);last=performance.now();acc=0;
 TideAudio.pause(document.hidden);canvas.focus({preventScroll:true});
}
function switchPool(slot){
 reflect(progress.refresh());
 if(!unlocked(slot))return;
 activeSlot=slot;progress.select(slot);s=make(slot%3,slot>=3);world=TidePaint.background(s.l,f);fx=[];phase=0;dirty=true;finished=false;cue='';cueEnd=0;
 close();hud();render();set('live',title(s.l));
}
const stamp=t=>t.toFixed(1)+' 秒';
function result(){
 const win=s.status==='won',perfect=s.count===3,slot=activeSlot;
 if(!finished){
   finished=true;
   if(win){
     const score=Math.round(s.time*100)/100;
     const receipt=progress.win(slot,score,perfect),old=receipt.previous;
     s.medal=!old?(perfect?'首枚满珠章':'首次归巢'):score<old?'刷新纪录':'';
     s.saved=receipt.saved;reflect(receipt);
   }
 }
 $('venues').replaceChildren();badge(win);
 set('kicker',title(s.l));
 set('result-title',win?(perfect?(book.full.every(Boolean)?'六潮满贯':'满珠归巢'):'双珠归巢'):'退潮了');
 set('result-text',win?(s.saved?stamp(s.time)+' · '+(s.medal||((perfect?'满珠最佳 ':'最快 ')+stamp((perfect?book.full:book.best)[slot]))):'成绩仅本次有效'):s.count>=2?'带着珍珠再冲一次':'集齐两珠再回巢');
 $('secondary').hidden=false;
 set('secondary',win?(perfect?'再赛一趟':'挑战满珠'):'潮池图鉴');
 set('primary',win?(slot<2?'下一潮池':'潮池图鉴'):'立刻重试');show('result');
}
function atlasRows(){
 const n=book.full.filter(Boolean).length;
 set('result-text',n===6?'六潮满贯':'满珠 '+n+' / 6');
 levels.forEach((l,i)=>{
   const row=venues.children[i]??document.createElement('div');row.className='row';
   for(let j=0;j<2;j++){
     const slot=i+3*j,existing=row.children[j],b=existing??document.createElement('button');
     if(!existing){
       b.type='button';b.className='button venue';
       b.addEventListener('click',()=>switchPool(slot));row.append(b);
     }
     b.disabled=!unlocked(slot);b.setAttribute('aria-current',String(slot===activeSlot));
     const label=l.name+(j?'变潮':''),name=document.createElement('span'),detail=document.createElement('small');
     name.textContent=j?'变潮':l.number+' '+l.name;
     const best=book.best[slot],rich=book.full[slot];
     b.classList.toggle('perfect',!!rich);
     if(rich){const star=document.createElement('b');star.textContent=' ✦';name.append(star);}
     detail.textContent=b.disabled?(j?'先过原潮':'未开放'):rich?'满珠 '+stamp(rich):best?'双珠 '+stamp(best):'可挑战';
     b.setAttribute('aria-label',label+' '+detail.textContent+(best&&rich?'，最快 '+stamp(best):''));
     b.replaceChildren(name,detail);
     if(rich&&best<rich){
       const fast=document.createElement('small');fast.textContent='最快 '+stamp(best);b.append(fast);
     }
   }
   if(!row.isConnected)venues.append(row);
 });
 atlasScroll();
}
function atlas(){
 reflect(progress.refresh());TideAudio.init();TideAudio.event('ui');TideAudio.pause(true);
 set('kicker','借壳过潮');set('result-title','潮池图鉴');atlasRows();
 $('secondary').hidden=s.status!=='play';set('secondary','从头再来');set('primary',finished?'返回':'继续');show('atlas');
}
function leaveAtlas(){if(finished){TideAudio.pause(false);result();}else close();}
$('sound').addEventListener('click',()=>{progress.silenced(!book.muted);sound();TideAudio.init();if(!book.muted)TideAudio.event('ui');});
$('book').addEventListener('click',atlas);
$('primary').addEventListener('click',()=>{
 if(mode==='atlas')leaveAtlas();
 else if(s.status==='lost')switchPool(activeSlot);
 else if(activeSlot<2)switchPool(activeSlot+1);
 else atlas();
});
$('secondary').addEventListener('click',()=>{if(mode==='atlas'||s.status==='won')switchPool(activeSlot);else atlas();});
modal.addEventListener('cancel',e=>{e.preventDefault();if(mode==='atlas')leaveAtlas();else if(s.status==='lost')switchPool(activeSlot);else atlas();});
function render(){
 let ink;
 if(pointer){
   const x=pointer.x-f.b.left,y=pointer.y-f.b.top;
   ink={x,y,ex:x+pointer.ox,ey:y+pointer.oy,force:input.force};
 }
 TidePaint.frame(g,world,s,{ink,fx,f,low:reduced.matches,phase:reduced.matches?.12:phase});
}
function tick(t){
 const dt=clamp((t-last)*.001,0,.15);last=t;
 if(!document.hidden&&!mode){
   phase+=dt;acc+=dt;
   while(acc>=1/90){acc-=1/90;step(s,1/90,input);}
   for(const e of s.events.splice(0))react(e);
   if(!finished&&(s.status==='won'||s.status==='lost'))result();
   for(const a of fx){a.ttl-=dt;a.x+=a.vx*dt;a.y+=a.vy*dt;if(a.wave)a.r+=dt*43;}
   fx=fx.filter(a=>a.ttl>0);
   if(!reduced.matches&&s.held&&Math.hypot(s.vx,s.vy)>60&&Math.floor(phase*26)!==Math.floor((phase-dt)*26)&&fx.length<80){
      const boost=s.dash>0;
      fx.push({x:s.x-Math.cos(s.look)*20+(Math.random()-.5)*13,y:s.y-Math.sin(s.look)*20+(Math.random()-.5)*13,vx:-s.vx*.21,vy:-s.vy*.21,r:(boost?3:1.3)+Math.random()*2.9,c:boost?'#b1ffe5':'#f2ffe0',ttl:boost?.45:.29});
   }
   TideAudio.tide(clock(s.l,s.time).p,s.held);
   if(t-lastHud>=58||dirty){lastHud=t;hud();}
   render();
 }
 requestAnimationFrame(tick);
}
hud();requestAnimationFrame(tick);
})();
