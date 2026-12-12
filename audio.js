'use strict';
(() => {
 let ac,master,air,foam,level,quiet=false,buffer,ready=false,last=0;
 const c=()=>ac.currentTime;
 function node(type,frequency){const n=ac.createBiquadFilter();n.type=type;n.frequency.value=frequency;return n}
 function init(){
   try{
    const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;
    if(!ac){
      ac=new Audio();master=ac.createGain();master.gain.value=quiet?0:.46;master.connect(ac.destination);
      const sampleRate=ac.sampleRate;buffer=ac.createBuffer(1,sampleRate*2,sampleRate);
      const a=buffer.getChannelData(0);let prev=0,n=17;
      for(let i=0;i<a.length;i++){n=(Math.imul(n,16807)+13)|0;const z=n/2147483648;prev=prev*.83+z*.17;a[i]=prev*.78+z*.19;}
      const wave=ac.createBufferSource();wave.buffer=buffer;wave.loop=true;
      const high=node('highpass',105);const low=node('lowpass',650);foam=low;air=ac.createGain();air.gain.value=.055;
      wave.connect(high).connect(low).connect(air).connect(master);wave.start();
      level=ac.createGain();level.gain.value=.7;level.connect(master);ready=true;
    }
    if(ac.state==='suspended')ac.resume().catch(()=>{});
   }catch{}
 }
 function gainTo(v){if(!ac||!master)return;const t=c(),a=master.gain; a.cancelScheduledValues(t); a.setValueAtTime(a.value,t); a.linearRampToValueAtTime(v,t+.035)}
 function mute(value){quiet=value;gainTo(value?0:.46)}
 function tide(p,moving){if(!ready||c()-last<.09)return;last=c();const swell=Math.abs(p);air.gain.setTargetAtTime(.05+swell*.085+(moving?.012:0),c(),.16);foam.frequency.setTargetAtTime(490+380*swell,c(),.20)}
 function tapNoise({freq=1200,dur=.16,g=.12,when=0,q=.65}={}){
    if(!ready)return;const t=c()+when,src=ac.createBufferSource(),fil=node('bandpass',freq),v=ac.createGain();fil.Q.value=q;src.buffer=buffer;
    src.connect(fil).connect(v).connect(level);v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(g,t+.008);v.gain.exponentialRampToValueAtTime(.0001,t+dur);src.start(t,(last*1.71)%1.3,dur+.02);
 }
 function note(hz,{type='sine',vol=.18,dur=.24,when=0,fall=0,attack=.012}={}){
    if(!ready)return;const t=c()+when,v=ac.createGain(),n=ac.createOscillator();n.type=type;n.frequency.setValueAtTime(hz,t);
    if(fall)n.frequency.exponentialRampToValueAtTime(fall,t+dur);
    v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(vol,t+attack);v.gain.exponentialRampToValueAtTime(.0001,t+dur);
    n.connect(v).connect(level);n.start(t);n.stop(t+dur+.025);
 }
 const scale=[293.66,369.99,440,587.33];
 function event(k,details={}){
   if(k==='go'||k==='step'){tapNoise({freq:1550,dur:.10,g:.12});if(k==='go')note(294,{vol:.065,dur:.14});}
   if(k==='tuck'){tapNoise({freq:1460,dur:.09,g:.12});note(288,{type:'triangle',vol:.075,dur:.09,fall:171});}
   if(k==='brace'){tapNoise({freq:440,dur:.17,g:.15});note(118,{vol:.092,dur:.23,fall:76});}
   if(k==='tick'){
      note(details.n<4?440:330,{type:'triangle',vol:.084,dur:.13,fall:262});
      tapNoise({freq:1800,dur:.12,g:.07});
   }
   if(k==='rock'){tapNoise({freq:920,dur:.13,g:.14});note(103,{type:'triangle',vol:.07,dur:.14,fall:68});}
   if(k==='open'){note(659,{type:'triangle',vol:.136,dur:.43,when:.09});note(880,{vol:.12,dur:.53,when:.21});}
   if(k==='crown'){for(let i=0;i<3;i++)note([587.33,739.99,1174.66][i],{vol:.134,dur:.5,when:.09+i*.09});}
   if(k==='need'){note(247,{vol:.094,dur:.19,fall:220});}
   if(k==='charge'){note(587.33,{vol:.082,dur:.26,fall:880});}
   if(k==='burst'){
      tapNoise({freq:1170,dur:.45,g:.31});tapNoise({freq:2500,dur:.28,g:.24,when:.09});
      note(196,{type:'triangle',vol:.112,dur:.28,fall:493.88,attack:.04});
   }
   if(k==='swap'){tapNoise({freq:1930,dur:.18,g:.22});note(349,{type:'triangle',vol:.12,dur:.28});note(523,{vol:.12,dur:.30,when:.065});}
   if(k==='pearl'){note(scale[details.n]??440,{type:'triangle',vol:.15,dur:.32});note((scale[details.n]??440)*2,{vol:.07,when:.03,dur:.29});}
   if(k==='surf'){tapNoise({freq:1240,dur:.48,g:.28,when:.026});note(131,{vol:.085,dur:.4,fall:98});}
   if(k==='end'){tapNoise({freq:540,dur:.42,g:.32});note(185,{type:'triangle',vol:.17,dur:.32,fall:77});}
   if(k==='win'){if(details.full)note(1174.66,{vol:.13,dur:.78,when:.43});for(let i=0;i<4;i++)note(scale[i],{type:'triangle',vol:i===3?.21:.15,dur:.53,when:i*.10});tapNoise({freq:1950,dur:.73,g:.10,when:.24});}
   if(k==='ui')note(391,{vol:.075,dur:.11});
 }
 function pause(p){gainTo(p||quiet?0:.46)}
 globalThis.TideAudio={init,mute,tide,event,pause};
})();
