// A day in Bramblewick: villagers work, trade, gossip, drink at the inn and sleep.
import * as THREE from "three";
import { groundAt } from "./nature.js";
import { hitsWall } from "./world.js";
import { findPath } from "./paths.js";
import { SEATS, BEDS } from "./village.js";
import { reach } from "./firstperson.js";
import { draw, BARKS, CHATS } from "./lines.js";

const ROAD=42; // the lane that crosses the village
const turn=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const HALF=Math.PI/2;
const INN=[-45,31];
// Travellers keep to the paths by day and rest in the Players' Keep after dark.
// Now and then, and once rain has passed, they sit out by the camp fire instead.
const KEEP=[-29,28.6],CAMP_ODDS=.2;
const tour=(stops,seat,fire,drinks)=>({free:true,stops,
 home:{seat,drinks,door:KEEP,via:[[-29,30],[-29,27]]},
 camp:{seat:fire,drinks,via:[[-12,22]]}});
// at: where to stand. face: which way (radians). act: animation. seat: a named place to sit.
// door: the building it is in. via: corners to go round on the way. secs: how long.
const DAY={
 "Elder Maren":{
  stops:[{seat:"bench",secs:22},{at:[-45,50],face:Math.PI,act:"Idle",secs:12},{at:[-41.4,44],face:HALF,act:"Interact",secs:8}],
  home:{door:[-45,53],seat:"maren",bed:"maren",house:"ELDER'S HOUSE"}},
 "Borin the Smith":{
  stops:[{at:[-56.5,44],face:HALF,act:"1H_Melee_Attack_Chop",secs:20},{at:[-55,40.3],face:-HALF,act:"Interact",secs:9},{at:[-50.6,44],face:0,act:"Idle",secs:10}],
  evening:{door:INN,seat:"innBorin",drinks:true},
  home:{door:[-57,41],seat:"borin"}},
 "Ilsa the Innkeeper":{
  stops:[{at:[-42.8,32],face:0,act:"Idle",secs:10},{at:[-46.8,39.6],face:-2.2,act:"Interact",secs:16},{door:INN,via:[[-45,29.5],[-42,25.5],[-42,22.6]],at:[-45,22.6],face:0,act:"Interact",secs:12},{at:[-42,35.3],face:.9,act:"PickUp",secs:6}],
  evening:{door:INN,via:[[-45,29.5],[-42,25.5],[-42,22.6]],at:[-45,22.6],face:0,act:"Interact"},
  home:{door:INN,seat:"ilsa"}},
 "Tam":{
  stops:[{at:[-48.4,44],face:-HALF,act:"Idle",secs:9},{at:[-38.8,44],face:-HALF,act:"Interact",secs:10},{at:[-38.6,37],face:.6,act:"PickUp",secs:8},{at:[-45.8,38],face:0,act:"Cheer",secs:5}],
  evening:{door:INN,seat:"innTam",drinks:true},
  home:{door:[-32,43],seat:"tam",bed:"tam",house:"WEAVER'S COTTAGE"}},
 "Sylwen":tour([{at:[-38.8,46.4],face:-2.4,act:"Idle",secs:18},{at:[-28,33],face:.7,act:"Interact",secs:8},{at:[-12,22],face:2.2,act:"Idle",secs:10},{at:[-28,33],face:-.8,act:"PickUp",secs:6}],"keep1","camp1"),
 "Ghol":tour([{at:[-28,33],face:0,act:"PickUp",secs:10},{at:[-45,40],face:0,act:"Idle",secs:8},{at:[-53,42],face:-HALF,act:"Interact",secs:14},{at:[-45,40],face:HALF,act:"FoldArms",secs:8}],"keep2","camp2",true),
 "Arel":tour([{at:[1,12],face:.5,act:"Idle",secs:8},{at:[-2,0],face:3,act:"Idle",secs:5},{at:[1,-10],face:2,act:"PickUp",secs:6},{at:[-6,-35],face:3.14,act:"Idle",secs:12},{at:[1,-10],face:0,act:"Idle",secs:4},{at:[-2,0],face:0,act:"Idle",secs:4}],"keep3","camp3",true),
 "Nessa":tour([{at:[-64.4,52],face:-HALF,act:"Harvest",secs:14},{at:[-72,43.8],face:0,act:"Water",secs:12},{at:[-64.4,49],face:-HALF,act:"Idle",secs:9}],"keep4","camp4"),
 "Cobb":tour([{at:[-8,-8],face:2.3,act:"Idle",secs:16},{at:[-3.5,-6],face:1.2,act:"Interact",secs:9},{at:[-.6,-4],face:1.6,act:"PickUp",secs:7}],"keep5","camp5",true)
};
export const isNight=hour=>hour>.755||hour<.27;
const phaseAt=hour=>hour>=.69&&hour<.84?"evening":isNight(hour)?"night":"day";

// A short line floating over someone's head.
export function say(p,text,secs=2.8){
 if(!p.bubble){const c=document.createElement("canvas");c.width=512;c.height=96;const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map,transparent:true,depthTest:false,fog:false,toneMapped:false}));s.renderOrder=12;p.root.add(s);p.bubble={c,map,s};}
 const {c,map,s}=p.bubble,g=c.getContext("2d"),k=p.root.scale.y||1;
 g.clearRect(0,0,512,96);g.font="600 34px system-ui,sans-serif";g.textAlign="center";g.textBaseline="middle";
 const w=Math.min(500,g.measureText(text).width+40);g.fillStyle="rgba(20,16,12,.82)";g.beginPath();g.roundRect(256-w/2,18,w,60,14);g.fill();
 g.fillStyle="#f6ead2";g.fillText(text,256,49,480);map.needsUpdate=true;
 s.scale.set(2.4/k,.45/k,1);s.position.y=(p.lie>.5?1:2.35)/k;s.visible=true;p.bubbleT=secs;
}

export function createRoutines(){
 const bone=new THREE.Vector3(),mouth=new THREE.Vector3();
 let chat=null,lull=4;
 let byFire=false,rained=false,lastPhase;
 // Decided as evening falls, and again if the weather turns after dark.
 function choosePlace(people,phase,wet){
  const was=byFire,fell=phase!==lastPhase&&(lastPhase==="day"||lastPhase===undefined);
  if(wet){rained=true;byFire=false;}
  else if(phase!=="day"&&(fell&&(rained||Math.random()<CAMP_ODDS)||!fell&&rained)){byFire=true;rained=false;}
  if(phase==="day")byFire=false;
  lastPhase=phase;
  // Those already settled for the night get up and move.
  if(was!==byFire&&phase!=="day")for(const p of people)if(DAY[p.name]?.free&&p.phase===phase)plan(p);
 }
 const mugGeo=new THREE.CylinderGeometry(.06,.052,.14,10),mugMat=new THREE.MeshLambertMaterial({color:0x7a5230}),handleGeo=new THREE.TorusGeometry(.042,.011,6,12,Math.PI),foamMat=new THREE.MeshLambertMaterial({color:0xf0e4c4}),foamGeo=new THREE.CylinderGeometry(.052,.052,.012,10);
 const palm=new THREE.Vector3(),elbow=new THREE.Vector3(),rest=new THREE.Vector3();
 const newMug=()=>{const m=new THREE.Mesh(mugGeo,mugMat),h=new THREE.Mesh(handleGeo,mugMat),f=new THREE.Mesh(foamGeo,foamMat);h.position.x=.06;h.rotation.z=-HALF;f.position.y=.07;m.add(h,f);return m;};
 function play(p,name){
  if(p.playing===name||!p.actions[name])return;
  const next=p.actions[name];next.reset().fadeIn(.25).play();p.actions[p.playing]?.fadeOut(.25);p.playing=name;
 }
 // The spot you stand on just before sitting down.
 // Beside furniture there is not always room in front, so try behind and to the sides.
 const before=key=>{const s=SEATS[key];for(const [turnBy,d] of[[0,.55],[Math.PI,.6],[HALF,.65],[-HALF,.65],[Math.PI,.9]]){const p=[s.x+Math.sin(s.face+turnBy)*d,s.z+Math.cos(s.face+turnBy)*d];if(!hitsWall(...p))return p;}return [s.x,s.z];};
 const spot=g=>g.seat?before(g.seat):g.at;
 const same=(a,b)=>a&&b&&a[0]===b[0]&&a[1]===b[1];
 // Out of one door, along the lane (so nobody walks through stalls or walls) and in at the next.
 function route(p,goal){
  const at=spot(goal),out=p.inside,into=goal.door;
  if(DAY[p.name].free)return [...(p.from?.via?[...p.from.via].reverse():[]),...(goal.via||[]),at];
  if(out&&same(out,into))return [...(goal.via||[]),at];
  const path=[],from=out||[p.x,p.z];
  if(out){if(p.from?.via)path.push(...[...p.from.via].reverse());path.push(out);}
  const to=into||at;path.push([from[0],ROAD],[to[0],ROAD],to);
  if(into)path.push(...(goal.via||[]),at);
  return path;
 }
 function plan(p){
  const d=DAY[p.name];let goal;
  if(p.phase==="day"||(p.phase==="evening"&&!d.evening)){p.step??=0;goal=d.stops[p.step%d.stops.length];p.wait=goal.secs;}
  else goal=d.free?(byFire?d.camp:d.home):p.phase==="evening"?d.evening:d.home;
  p.from=p.goal;p.goal=goal;
  // Every leg of the walk goes round whatever is in the way.
  let last=[p.x,p.z];p.route=route(p,goal).flatMap(next=>{const leg=findPath(last,next);last=next;return leg;});
 }
 function jump(p){const [x,z]=spot(p.goal);p.x=x;p.z=z;p.route=[];p.inside=p.goal.door||null;p.sit=p.goal.seat?1:0;p.root.rotation.y=p.goal.seat?SEATS[p.goal.seat].face:p.goal.face;}
 // Step somewhere if no wall or furniture is there.
 function nudge(p,dx,dz){const x=p.x+dx,z=p.z+dz;if(hitsWall(x,z))return false;p.x=x;p.z=z;return true;}
 const bark=(p,kind,secs)=>{if(!p.quiet){say(p,draw(p.name+kind,BARKS[kind]));p.quiet=secs;}};
 // Complaints are the exception: mostly people just move or turn away, and never all at once.
 let hush=0;
 const grumble=(p,kind,chance)=>{if(hush<=0&&Math.random()<chance){p.quiet=0;bark(p,kind,3);hush=12;}};

 // Neighbours who find themselves side by side stop to gossip.
 function gossip(people,dt,player){
  if(chat){
   const {a,b}=chat;
   if(Math.hypot(a.x-b.x,a.z-b.z)>5||a.asleep||b.asleep){chat=null;return;}
   if((chat.t-=dt)<=0){if(chat.i>=chat.lines.length){chat=null;lull=14;return;}const who=chat.i%2?b:a;say(who,chat.lines[chat.i],2.4);chat.talking=who;chat.i++;chat.t=2.6;}
   return;
  }
  if((lull-=dt)>0)return;
  for(const a of people)for(const b of people){
   if(a===b||!DAY[a.name]||!DAY[b.name]||a.asleep||b.asleep||Math.hypot(a.x-b.x,a.z-b.z)>3.6||Math.hypot(player.x-a.x,player.z-a.z)>18)continue;
   chat={a,b,lines:draw("chats",CHATS),i:0,t:0};return;
  }
  lull=2;
 }

// Neighbours in the far villages work by day and stand by their doors after dark.
 function simple(p,dt,phase,far,toYou,speaking){
  const [tx,tz]=phase==="night"?p.home:[p.x0,p.z0],dx=tx-p.x,dz=tz-p.z,len=Math.hypot(dx,dz);
  let face=p.root.rotation.y,act="Idle";
  if(far>45){p.x=tx;p.z=tz;}
  else if(!speaking&&len>.2){const step=Math.min(len,1.35*dt);p.x+=dx/len*step;p.z+=dz/len*step;face=Math.atan2(dx,dz);act="Walking_A";}
  if(speaking||far<3){face=toYou;if(speaking&&p.actions.Talk)act="Talk";}
  play(p,act);p.root.visible=far<60;p.body.x=p.x;p.body.z=p.z;
  p.root.position.set(p.x,groundAt(p.x,p.z),p.z);p.root.rotation.y+=turn(p.root.rotation.y,face)*Math.min(1,dt*7);
  if(p.root.visible)p.mixer.update(dt);
  if(p.bubbleT>0&&(p.bubbleT-=dt)<=0)p.bubble.s.visible=false;
 }

 return function update(people,dt,{hour,player,speaker,swinging,locked,wet}){
  const phase=phaseAt(hour);
  choosePlace(people,phase,wet);
  gossip(people,dt,player);hush-=dt;
  for(const p of people){
   const d=DAY[p.name],far=Math.hypot(player.x-p.x,player.z-p.z),toYou=Math.atan2(player.x-p.x,player.z-p.z);
   if(!d){simple(p,dt,phaseAt(hour),far,toYou,speaker===p);continue;}
   // Undo last frame's arm pose before the animation runs.
   if(p.held0){for(const [o,q] of p.held0)o.quaternion.copy(q);p.held0=null;}
   if(p.phase!==phase){const first=p.phase===undefined;p.phase=phase;p.sit??=0;plan(p);
    // On arrival in the world, or when the player is far off, simply be there.
    if(first||far>45)jump(p);}
   p.annoy=Math.max(0,(p.annoy||0)-dt/14);p.quiet=Math.max(0,(p.quiet||0)-dt);
   const there=!p.route.length;
   // Late at night those with beds sleep in them, unless someone urgent is expected.
   const bed=there&&p.phase==="night"&&d.home.bed&&(hour>.86||hour<.23)&&locked.includes(d.home.house)&&speaker!==p?BEDS[d.home.bed]:null;
   p.asleep=p.sleeping=!!bed;
   const seat=p.goal.seat&&there&&!bed?SEATS[p.goal.seat]:null;
   let moving=false,face=seat?seat.face:p.goal.face??p.root.rotation.y,act=seat?"Sit_Chair_Idle":p.goal.act||"Idle";
   const partner=chat&&(chat.a===p?chat.b:chat.b===p?chat.a:null);
   if(speaker===p){act=seat?"Sit_Chair_Idle":p.actions.Talk?"Talk":"Idle";if(!seat)face=toYou;if(p.bubble)p.bubble.s.visible=false;p.bubbleT=0;}
   else if(bed){p.quiet||=0;if(far<3)bark(p,"sleep",6);}
   else if(p.route.length){
    act="Walking_A";
    // Get up before setting off.
    if(p.sit<.05){
     const [tx,tz]=p.route[0],dx=tx-p.x,dz=tz-p.z,len=Math.hypot(dx,dz)||1,step=Math.min(len,1.35*dt),ux=dx/len,uz=dz/len;
     face=Math.atan2(dx,dz);
     const ahead=(player.x-p.x)*ux+(player.z-p.z)*uz;
     if(far<1.35&&ahead>0){
      if(!p.held){p.held=.001;p.annoy+=1;p.side=(ux*(player.z-p.z)-uz*(player.x-p.x))>0?-1:1;p.turnsAway=Math.random()<.4;grumble(p,p.annoy>1.6?"cross":"excuse",.3);}
      p.held+=dt;
      if(p.held<(p.turnsAway?.7:.15)){act="Idle";if(p.turnsAway)face=toYou+Math.PI*.6*p.side;}
      else{
       // Walk around; try the other side if this one is walled in.
       moving=nudge(p,-uz*p.side*dt*1.3,ux*p.side*dt*1.3);if(!moving){p.side=-p.side;act="Idle";face=toYou;}else face=Math.atan2(-uz*p.side+ux*.5,ux*p.side+uz*.5);
       if(p.held>3&&!p.complained){p.complained=true;grumble(p,"cross",.5);}
      }
     }else{
      p.held=0;p.complained=false;moving=true;p.x+=ux*step;p.z+=uz*step;
      // Give each other room on the lane.
      for(const o of people){if(o===p)continue;const ox=o.x-p.x,oz=o.z-p.z,g=Math.hypot(ox,oz);if(g<1.3&&ox*ux+oz*uz>0){const s=(ux*oz-uz*ox)>0?-1:1;nudge(p,-uz*s*dt*1.1,ux*s*dt*1.1);}}
      if(Math.hypot(tx-p.x,tz-p.z)<.25){p.route.shift();if(!p.route.length)p.inside=p.goal.door||null;}
     }
    }
   }else{
    p.held=0;
    if(p.goal.secs&&!partner){p.wait-=dt;if(p.wait<=0){p.step++;plan(p);}}
    if(partner&&!seat){face=Math.atan2(partner.x-p.x,partner.z-p.z);act=chat.talking===p&&p.actions.Talk?"Talk":"Idle";}
    if(!seat){
     if(far<.95){
      if(!p.bumped){p.bumped=true;p.annoy+=1;p.turnsAway=Math.random()<.5;grumble(p,p.annoy>2?"cross":"bump",.35);}
      if(nudge(p,-(player.x-p.x)/(far||1)*dt*1.6,-(player.z-p.z)/(far||1)*dt*1.6)){act="Walking_A";face=p.turnsAway?toYou+Math.PI:toYou;moving=true;}
     }else{p.bumped=false;
      if(far<2.6&&!partner){p.near=(p.near||0)+dt;
       // A glance of greeting, then back to work; linger too long and they say so.
       if(p.near<2.5&&p.annoy<1){face=toYou;act="Idle";}
       if(p.near>7){grumble(p,"linger",.3);p.turnsAway=true;p.shy=5;p.near=2.5;}
       if(p.shy>0){p.shy-=dt;face=toYou+Math.PI;}
      }else p.near=0;
     }
    }
   }
   if(swinging&&far<3.5&&!bed)bark(p,"blade",8);
   // Nobody stands inside anybody else.
   if(!seat&&!bed)for(const o of people){if(o===p)continue;const ax=p.x-o.x,az=p.z-o.z,g=Math.hypot(ax,az);if(g<.8){const k=(.8-g)*Math.min(1,dt*6);nudge(p,g>.01?ax/g*k:k,g>.01?az/g*k:0);}}
   p.sit=Math.max(0,Math.min(1,p.sit+(seat?dt*2.5:-dt*2.5)));
   if(seat)p.lastSeat=seat;
   p.lie=bed?1:0;
   play(p,bed?"Idle":p.sit>0&&seat?"Sit_Chair_Idle":act);
   p.root.visible=far<60;
   p.root.position.set(p.x,groundAt(p.x,p.z)+(p.inside&&there?.1:0),p.z);
   p.root.rotation.order="YXZ";
   if(bed){
    // Flat on their back, head to the pillow.
    const tall=1.8*p.root.scale.y;
    p.root.rotation.set(-HALF,Math.atan2(-bed.hx,-bed.hz),0);
    p.root.position.set(bed.x-bed.hx*tall*.48,bed.y+.13,bed.z-bed.hz*tall*.48);
   }else{p.root.rotation.x=0;p.root.rotation.y+=turn(p.root.rotation.y,face)*Math.min(1,dt*7);}
   if(p.root.visible)p.mixer.update(bed?dt*.4:dt);
   // Settle the hips onto the seat, whatever the sitter's height.
   const s=p.lastSeat;
   if(p.sit>0&&s&&!bed){
    p.pelvis??=p.root.getObjectByName("pelvis");
    if(p.pelvis){p.root.updateMatrixWorld(true);p.pelvis.getWorldPosition(bone).sub(p.root.position);
     p.root.position.lerp(bone.set(s.x-bone.x,s.y+.13-bone.y,s.z-bone.z),p.sit);}
   }
   // Those drinking at the inn raise their mugs now and then.
   const drinking=seat&&p.goal.drinks&&p.sit>.9&&p.root.visible&&speaker!==p;
   if(drinking){
    p.arm??=["upperarm_r","lowerarm_r","hand_r"].map(n=>p.root.getObjectByName(n));
    p.sipIn=(p.sipIn??2+Math.random()*4)-dt;
    if(p.sipIn<-1.8){p.sipIn=4+Math.random()*6;if(Math.random()<.4)bark(p,"drink",4);}
    const up=p.sipIn<0?Math.sin(Math.PI*Math.min(1,-p.sipIn/1.8)):0;
    p.held0=p.arm.filter(Boolean).map(o=>[o,o.quaternion.clone()]);
    p.root.updateMatrixWorld(true);
    const head=p.root.getObjectByName("Head");
    if(head&&up>0){head.getWorldPosition(mouth);mouth.x+=Math.sin(seat.face)*.22;mouth.z+=Math.cos(seat.face)*.22;mouth.y-=.04;reach(p.arm,mouth,up);}
    if(!p.mug){p.mug=newMug();p.root.parent.add(p.mug);}
    if(p.arm[2]){
     p.root.updateMatrixWorld(true);p.arm[2].getWorldPosition(palm);p.arm[1]?.getWorldPosition(elbow);
     // A little past the wrist, where the fingers close.
     palm.add(elbow.subVectors(palm,elbow).setLength(.085));
     p.mug.rotation.set(0,seat.face+Math.PI,0);
     if(p.goal.door){ // at a table the mug stands there until it is lifted
      rest.set(seat.x+Math.sin(seat.face)*.62+Math.cos(seat.face)*-.18,groundAt(seat.x,seat.z)+.1+.81+.07,seat.z+Math.cos(seat.face)*.62-Math.sin(seat.face)*-.18);
      p.mug.position.lerpVectors(rest,palm,Math.min(1,up*2.5));
     }else p.mug.position.copy(palm);
     p.mug.rotation.x=up>.7?-(up-.7)*1.6:0;
    }
   }
   if(p.mug)p.mug.visible=!!drinking;
   p.body.x=p.root.position.x;p.body.z=p.root.position.z;
   if(p.bubbleT>0&&(p.bubbleT-=dt)<=0)p.bubble.s.visible=false;
  }
 };
}
