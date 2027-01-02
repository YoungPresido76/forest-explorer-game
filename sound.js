// What you hear: recorded ambience where there is some, and a little made in the browser (rain, crickets, small effects).
// Ambience by FlipLedgerCraft, see audio/CREDITS.txt.
import { riverDist, zoneAt } from "./world.js";
const smooth=(a,b,v)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t);};
const LOOPS=["wind","stream","campfire","cabin"];
const CALLS={bird:["bird_call_01_warbler","bird_call_02_feebee","bird_call_03_trill","bird_call_04_dove"],owl:["owl_hoot_01"],
 frog:["frog_croak_01_bullfrog","frog_croak_02_green","frog_croak_03_ribbit","frog_peep_01"],drip:["water_drip_01","water_drip_02_cave"],log:["fire_log_settle_01"],thunder:["thunder_01_distant","thunder_02_close"]};
const FIRES=[[-47.6,39],[-12,22],[80,24]];
export function createSound(){
 let ctx,master,noise,rain,crickets,on=false,nextCall=4,nextLog=8,heard=0,wanted=true;
 const loops={},clips={};
 try{wanted=localStorage.getItem("forest-sound")!=="off";}catch{}
 const fetchClip=name=>clips[name]??=fetch(`./audio/${name}.mp3`).then(r=>r.arrayBuffer()).then(b=>new Promise((ok,no)=>ctx.decodeAudioData(b,ok,no))).catch(()=>null);
 function start(){
  ctx=new (window.AudioContext||window.webkitAudioContext)();
  master=ctx.createGain();master.connect(ctx.destination);
  noise=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  const s=ctx.createBufferSource(),f=ctx.createBiquadFilter();rain=ctx.createGain();s.buffer=noise;s.loop=true;f.type="highpass";f.frequency.value=1800;rain.gain.value=0;s.connect(f).connect(rain).connect(master);s.start();
  const tone=ctx.createOscillator(),chop=ctx.createOscillator(),depth=ctx.createGain(),pulse=ctx.createGain();tone.frequency.value=4300;chop.type="square";chop.frequency.value=17;depth.gain.value=.5;pulse.gain.value=.5;
  crickets=ctx.createGain();crickets.gain.value=0;chop.connect(depth).connect(pulse.gain);tone.connect(pulse).connect(crickets).connect(master);tone.start();chop.start();
  for(const name of LOOPS){const g=ctx.createGain();g.gain.value=0;g.connect(master);loops[name]=g;
   fetchClip(name).then(buffer=>{if(!buffer)return;const src=ctx.createBufferSource();src.buffer=buffer;src.loop=true;
    // Skip the padding an MP3 carries, so the loop has no gap.
    if(buffer.duration>60.01){src.loopStart=.025;src.loopEnd=60.025;}src.connect(g);src.start(0,Math.random()*50);});}
 }
 async function play(kind,level){const list=CALLS[kind],buffer=await fetchClip(list[Math.floor(Math.random()*list.length)]);if(!buffer||!on)return;
  const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=buffer;g.gain.value=level;s.connect(g).connect(master);s.start();}
 // Small effects for your own actions.
 function burst(freq,length,level,type="lowpass"){const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain(),t=ctx.currentTime;s.buffer=noise;f.type=type;f.frequency.value=freq;
  g.gain.setValueAtTime(level,t);g.gain.exponentialRampToValueAtTime(.001,t+length);s.connect(f).connect(g).connect(master);s.start(t,Math.random()*3);s.stop(t+length);}
 const power=v=>{on=v;if(v&&!ctx)start();if(ctx)v?ctx.resume():ctx.suspend();};
 // Phones only allow sound after a touch.
 const wake=()=>{if(wanted&&!on)power(true);};
 addEventListener("pointerdown",wake);addEventListener("keydown",wake);
 document.addEventListener("visibilitychange",()=>{if(ctx)document.visibilityState==="visible"&&on?ctx.resume():ctx.suspend();});
 return {
  get wanted(){return wanted;},
  toggle(){wanted=!wanted;try{localStorage.setItem("forest-sound",wanted?"on":"off");}catch{}power(wanted);return wanted;},
  effect(name){if(!on)return;
   if(name==="chop")burst(700,.14,.5);else if(name==="mine"){burst(3200,.09,.35,"bandpass");burst(500,.12,.3);}
   else if(name==="water")burst(1500,.45,.3,"bandpass");else if(name==="step")burst(420,.07,.09);else if(name==="wade")burst(1200,.18,.14,"bandpass");else burst(2200,.12,.14,"bandpass");},
  update(position,dt,weather,night,indoors){if(!on)return;const now=ctx.currentTime,wall=indoors?.25:1,set=(g,v)=>g.gain.setTargetAtTime(v,now,.5);
   const fire=Math.min(...FIRES.map(([x,z])=>Math.hypot(position.x-x,position.z-z))),zone=zoneAt(position.x,position.z).id;
   set(loops.wind,wall*(.15+.55*weather.wind));
   set(loops.stream,wall*.8*(1-smooth(5,24,riverDist(position.x,position.z))));
   set(loops.campfire,indoors?0:.9*(1-smooth(2,14,fire)));
   set(loops.cabin,indoors?.8:0);
   set(rain,weather.rain*(indoors?.06:.2));
   crickets.gain.setTargetAtTime(night*(1-weather.rain)*wall*.012*(Math.sin(now*1.9)>-.3?1:0),now,.15);
   if((nextCall-=dt)<0){nextCall=5+Math.random()*9;if(weather.rain<.3&&!indoors){if(zone==="marsh")play(Math.random()<.75?"frog":"drip",.5);else if(night>.6)play("owl",.4);else if(night<.3)play("bird",.35);}}
   if((nextLog-=dt)<0){nextLog=12+Math.random()*20;if(fire<8&&!indoors)play("log",.5);}
   if(weather.thunder!==heard){heard=weather.thunder;play("thunder",.8);}}
 };
}
