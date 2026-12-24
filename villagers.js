// A day in Hollowmere: villagers work, sit, make way, and grumble when you won't.
import * as THREE from "three";
import { groundAt } from "./nature.js";
import { hitsWall } from "./world.js";
import { SEATS } from "./village.js";

const ROAD=42; // the lane that crosses the village
const turn=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const HALF=Math.PI/2;
// at: where to stand. face: which way (radians). act: animation. seat: a named place to sit. secs: how long.
const DAY={
 "Elder Maren":{
  stops:[{seat:"bench",secs:22},{at:[-45,50],face:Math.PI,act:"Idle",secs:12},{at:[-41.4,44],face:HALF,act:"Interact",secs:8}],
  home:{door:[-45,53],seat:"maren"}},
 "Borin the Smith":{
  stops:[{at:[-56.5,44],face:HALF,act:"1H_Melee_Attack_Chop",secs:20},{at:[-55,40.3],face:-HALF,act:"Interact",secs:9},{at:[-50.6,44],face:0,act:"Idle",secs:10}],
  home:{door:[-57,41],seat:"borin"}},
 "Ilsa the Innkeeper":{
  stops:[{at:[-42.8,32],face:0,act:"Idle",secs:10},{at:[-46.8,39.6],face:-2.2,act:"Interact",secs:16},{at:[-42,35.3],face:.9,act:"PickUp",secs:6}],
  home:{door:[-45,31],seat:"ilsa"}},
 "Tam":{
  stops:[{at:[-48.4,44],face:-HALF,act:"Idle",secs:9},{at:[-38.8,44],face:-HALF,act:"Interact",secs:10},{at:[-38.6,37],face:.6,act:"PickUp",secs:8},{at:[-45.8,38],face:0,act:"Cheer",secs:5}],
  home:{door:[-32,43],seat:"tam"}}
};
export const isNight=hour=>hour>.755||hour<.27;

const SAY={
 excuse:["Excuse me.","Pardon, coming through.","Mind if I pass?","By your leave, traveller."],
 cross:["Move, will you!","Are you made of stone?","I haven't got all day!","Out of my road!"],
 bump:["Hey! Watch yourself.","Oi, careful!","That was my foot.","Easy there!"],
 linger:["Did you need something?","You're standing rather close.","Staring is rude, you know.","If you want to talk, talk."]
};
function pick(p,kind){const list=SAY[kind];let i=Math.floor(Math.random()*list.length);if(i===p.lastSaid)i=(i+1)%list.length;p.lastSaid=i;return list[i];}

// A short line floating over someone's head.
export function say(p,text,secs=2.8){
 if(!p.bubble){const c=document.createElement("canvas");c.width=512;c.height=96;const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map,transparent:true,depthTest:false,fog:false,toneMapped:false}));s.renderOrder=12;p.root.add(s);p.bubble={c,map,s};}
 const {c,map,s}=p.bubble,g=c.getContext("2d"),k=p.root.scale.y||1;
 g.clearRect(0,0,512,96);g.font="600 34px system-ui,sans-serif";g.textAlign="center";g.textBaseline="middle";
 const w=Math.min(500,g.measureText(text).width+40);g.fillStyle="rgba(20,16,12,.82)";g.beginPath();g.roundRect(256-w/2,18,w,60,14);g.fill();
 g.fillStyle="#f6ead2";g.fillText(text,256,49,480);map.needsUpdate=true;
 s.scale.set(2.4/k,.45/k,1);s.position.y=2.35/k;s.visible=true;p.bubbleT=secs;
}

export function createRoutines(){
 const bone=new THREE.Vector3();
 function play(p,name){
  if(p.playing===name||!p.actions[name])return;
  const next=p.actions[name];next.reset().fadeIn(.25).play();p.actions[p.playing]?.fadeOut(.25);p.playing=name;
 }
 // Keep to the lane between places so nobody walks through stalls or walls.
 const laneRoute=(from,to)=>[[from[0],ROAD],[to[0],ROAD],to];
 // The spot you stand on just before sitting down.
 const before=key=>{const s=SEATS[key];return [s.x+Math.sin(s.face)*.55,s.z+Math.cos(s.face)*.55];};
 function plan(p,night){
  const d=DAY[p.name];
  if(night){p.goal={seat:d.home.seat};p.route=p.indoors?[]:[...laneRoute([p.x,p.z],d.home.door),before(d.home.seat)];}
  else{p.step??=0;const stop=d.stops[p.step%d.stops.length],at=stop.seat?before(stop.seat):stop.at;p.goal=stop;p.wait=stop.secs;
   p.route=p.indoors?[d.home.door,...laneRoute(d.home.door,at)]:laneRoute([p.x,p.z],at);}
 }
 function jump(p){const [x,z]=p.goal.seat?before(p.goal.seat):p.goal.at;p.x=x;p.z=z;p.route=[];p.sit=p.goal.seat?1:0;p.root.rotation.y=p.goal.seat?SEATS[p.goal.seat].face:p.goal.face;}
 // Step somewhere if no wall or furniture is there.
 function nudge(p,dx,dz){const x=p.x+dx,z=p.z+dz;if(hitsWall(x,z))return false;p.x=x;p.z=z;return true;}

 return function update(people,dt,{hour,player,speaker}){
  const night=isNight(hour);
  for(const p of people){
   const d=DAY[p.name],far=Math.hypot(player.x-p.x,player.z-p.z),toYou=Math.atan2(player.x-p.x,player.z-p.z);
   if(p.night!==night){const first=p.night===undefined;p.night=night;p.sit??=0;plan(p,night);
    // On arrival in the world, or when the player is far off, simply be there.
    if(first||far>45){jump(p);p.indoors=night;}
    else if(!night)p.indoors=false;}
   p.annoy=Math.max(0,(p.annoy||0)-dt/14);p.quiet=Math.max(0,(p.quiet||0)-dt);
   const seat=p.goal.seat&&!p.route.length?SEATS[p.goal.seat]:null;
   let moving=false,face=seat?seat.face:p.goal.face??p.root.rotation.y,act=seat?"Sit_Chair_Idle":p.goal.act;
   const speak=(kind,secs)=>{if(!p.quiet){say(p,pick(p,kind));p.quiet=secs;}};
   if(speaker===p){act=seat?"Sit_Chair_Idle":p.actions.Talk?"Talk":"Idle";if(!seat)face=toYou;if(p.bubble)p.bubble.s.visible=false;p.bubbleT=0;}
   else if(p.route.length){
    act="Walking_A";
    // Get up before setting off.
    if(p.sit<.05){
     const [tx,tz]=p.route[0],dx=tx-p.x,dz=tz-p.z,len=Math.hypot(dx,dz)||1,step=Math.min(len,1.35*dt),ux=dx/len,uz=dz/len;
     face=Math.atan2(dx,dz);
     const ahead=(player.x-p.x)*ux+(player.z-p.z)*uz;
     if(far<1.35&&ahead>0){
      if(!p.held){p.held=.001;p.annoy+=1;p.side=(ux*(player.z-p.z)-uz*(player.x-p.x))>0?-1:1;p.quiet=0;speak(p.annoy>1.6?"cross":"excuse",2.5);}
      p.held+=dt;
      if(p.held<.9){act=p.annoy>1.6&&p.actions.FoldArms?"FoldArms":"Idle";face=toYou;}
      else{
       // Walk around; try the other side if this one is walled in.
       moving=nudge(p,-uz*p.side*dt*1.3,ux*p.side*dt*1.3);if(!moving){p.side=-p.side;act="Idle";face=toYou;}else face=Math.atan2(-uz*p.side+ux*.5,ux*p.side+uz*.5);
       if(p.held>2.6){speak("cross",3);p.annoy=2.5;}
      }
     }else{
      p.held=0;moving=true;p.x+=ux*step;p.z+=uz*step;
      // Give each other room on the lane.
      for(const o of people){if(o===p)continue;const ox=o.x-p.x,oz=o.z-p.z,g=Math.hypot(ox,oz);if(g<1.3&&ox*ux+oz*uz>0){const s=(ux*oz-uz*ox)>0?-1:1;nudge(p,-uz*s*dt*1.1,ux*s*dt*1.1);}}
      if(Math.hypot(tx-p.x,tz-p.z)<.25){p.route.shift();if(!p.route.length)p.indoors=night;}
     }
    }
   }else{
    p.held=0;
    if(!night){p.wait-=dt;if(p.wait<=0){p.step++;plan(p,false);}}
    if(!seat){
     if(far<.95){
      if(!p.bumped){p.bumped=true;p.annoy+=1;p.quiet=0;speak(p.annoy>2?"cross":"bump",3);}
      if(nudge(p,-(player.x-p.x)/(far||1)*dt*1.6,-(player.z-p.z)/(far||1)*dt*1.6)){act="Walking_A";face=toYou;moving=true;}
     }else{p.bumped=false;
      if(far<2.6){p.near=(p.near||0)+dt;
       // A glance of greeting, then back to work; linger too long and they say so.
       if(p.near<2.5&&p.annoy<1){face=toYou;act="Idle";}
       if(p.near>6){speak("linger",9);p.near=2.5;}
      }else p.near=0;
     }
    }
   }
   // Nobody stands inside anybody else.
   if(!seat)for(const o of people){if(o===p)continue;const ax=p.x-o.x,az=p.z-o.z,g=Math.hypot(ax,az);if(g<.8){const k=(.8-g)*Math.min(1,dt*6);nudge(p,g>.01?ax/g*k:k,g>.01?az/g*k:0);}}
   p.sit=Math.max(0,Math.min(1,p.sit+(seat?dt*2.5:-dt*2.5)));
   if(seat)p.lastSeat=seat;
   play(p,p.sit>0&&seat?"Sit_Chair_Idle":act);
   p.root.visible=far<60;
   const y=groundAt(p.x,p.z)+(p.indoors&&!p.route.length?.1:0);
   p.root.position.set(p.x,y,p.z);
   p.root.rotation.y+=turn(p.root.rotation.y,face)*Math.min(1,dt*7);
   if(p.root.visible)p.mixer.update(dt);
   // Settle the hips onto the seat, whatever the sitter's height.
   const s=p.lastSeat;
   if(p.sit>0&&s){
    p.pelvis??=p.root.getObjectByName("pelvis");
    if(p.pelvis){p.root.updateMatrixWorld(true);p.pelvis.getWorldPosition(bone).sub(p.root.position);
     p.root.position.lerp(bone.set(s.x-bone.x,s.y+.13-bone.y,s.z-bone.z),p.sit);}
   }
   p.body.x=p.root.position.x;p.body.z=p.root.position.z;
   if(p.bubbleT>0&&(p.bubbleT-=dt)<=0)p.bubble.s.visible=false;
  }
 };
}
