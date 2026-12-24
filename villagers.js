// A day in Hollowmere: villagers walk between jobs from morning to dusk, then go home for the night.
import * as THREE from "three";
import { groundAt } from "./nature.js";

const ROAD=42; // the lane that crosses the village
const turn=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const HALF=Math.PI/2;
// at: where to stand. face: which way (radians). act: animation. secs: how long.
const DAY={
 "Elder Maren":{
  stops:[{at:[-42.9,45.5],face:-HALF,act:"Sit_Chair_Idle",secs:22},{at:[-45,50],face:Math.PI,act:"Idle",secs:12},{at:[-41.4,44],face:HALF,act:"Interact",secs:8}],
  home:{door:[-45,53],seat:[-45.2,56.8],face:-HALF,act:"Sit_Chair_Idle"}},
 "Borin the Smith":{
  stops:[{at:[-56.5,44],face:HALF,act:"1H_Melee_Attack_Chop",secs:20},{at:[-55,40.3],face:-HALF,act:"Interact",secs:9},{at:[-50.6,44],face:0,act:"Idle",secs:10}],
  home:{door:[-57,41],seat:[-60.2,42.2],face:HALF,act:"Sit_Floor_Idle"}},
 "Ilsa the Innkeeper":{
  stops:[{at:[-42.8,32],face:0,act:"Idle",secs:10},{at:[-46.8,39.6],face:-2.2,act:"Interact",secs:16},{at:[-42,35.3],face:.9,act:"PickUp",secs:6}],
  home:{door:[-45,31],seat:[-45.6,26.6],face:Math.PI,act:"Sit_Chair_Idle"}},
 "Tam":{
  stops:[{at:[-48.4,44],face:-HALF,act:"Idle",secs:9},{at:[-38.8,44],face:-HALF,act:"Interact",secs:10},{at:[-38.6,37],face:.6,act:"PickUp",secs:8},{at:[-45.8,38],face:0,act:"Cheer",secs:5}],
  home:{door:[-32,43],seat:[-28.2,42.9],face:-HALF,act:"Sit_Chair_Idle"}}
};
export const isNight=hour=>hour>.755||hour<.27;

export function createRoutines(){
 function play(p,name){
  if(p.playing===name||!p.actions[name])return;
  const next=p.actions[name];next.reset().fadeIn(.25).play();p.actions[p.playing]?.fadeOut(.25);p.playing=name;
 }
 // Keep to the lane between places so nobody walks through stalls or walls.
 const laneRoute=(from,to)=>[[from[0],ROAD],[to[0],ROAD],to];
 function plan(p,night){
  const d=DAY[p.name];
  if(night){p.route=p.indoors?[]:[...laneRoute([p.x,p.z],d.home.door),d.home.seat];p.goal=d.home;}
  else{p.step??=0;const stop=d.stops[p.step%d.stops.length];
   p.route=p.indoors?[d.home.door,...laneRoute(d.home.door,stop.at)]:laneRoute([p.x,p.z],stop.at);p.goal=stop;p.wait=stop.secs;}
 }
 function jump(p,[x,z]){p.x=x;p.z=z;p.route=[];p.root.rotation.y=p.goal.face;}

 return function update(people,dt,{hour,player,speaker}){
  const night=isNight(hour);
  for(const p of people){
   const d=DAY[p.name],far=Math.hypot(player.x-p.x,player.z-p.z);
   if(p.night!==night){const first=p.night===undefined;p.night=night;plan(p,night);
    // On arrival in the world, or when the player is far off, simply be there.
    if(first||far>45){jump(p,night?d.home.seat:p.goal.at);p.indoors=night;}
    else if(!night)p.indoors=false;}
   let moving=false,face=p.goal.face,act=p.goal.act;
   if(speaker===p){act=p.actions.Talk?"Talk":"Idle";face=Math.atan2(player.x-p.x,player.z-p.z);}
   else if(p.route.length){
    const [tx,tz]=p.route[0],dx=tx-p.x,dz=tz-p.z,len=Math.hypot(dx,dz),step=1.35*dt;
    face=Math.atan2(dx,dz);
    // Wait politely if the player is standing in the way.
    const blocked=far<1.3&&(player.x-p.x)*dx+(player.z-p.z)*dz>0;
    if(blocked){act="Idle";face=Math.atan2(player.x-p.x,player.z-p.z);}
    else{moving=true;act="Walking_A";if(len<=step){p.x=tx;p.z=tz;p.route.shift();if(!p.route.length)p.indoors=night;}else{p.x+=dx/len*step;p.z+=dz/len*step;}}
   }else{
    if(!night){p.wait-=dt;if(p.wait<=0){p.step++;plan(p,false);}}
    if(far<3.2&&!act.startsWith("Sit")){face=Math.atan2(player.x-p.x,player.z-p.z);act="Idle";}
   }
   p.root.position.set(p.x,groundAt(p.x,p.z)+(p.indoors&&!p.route.length?.1:0),p.z);
   p.root.rotation.y+=turn(p.root.rotation.y,face)*Math.min(1,dt*7);
   p.body.x=p.x;p.body.z=p.z;
   play(p,act);p.root.visible=far<60;if(p.root.visible)p.mixer.update(dt);
  }
 };
}
