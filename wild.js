// Beasts of field and farm, and the travellers' campfire.
import * as THREE from "three";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import { collides, riverDist } from "./world.js";
import { groundAt } from "./nature.js";
import { findPath } from "./paths.js";
import { windowGlow, CAMP } from "./village.js";
import { LAKE } from "./realm.js";
import { addBox } from "./world.js";
export { CAMP };

export const PADDOCK={x:-72,z:52};
// size: height in metres to the top of the head. shy: how close you may come before it bolts.
const KINDS={stag:{size:2.6,walk:1,run:6,shy:9},deer:{size:1.9,walk:1,run:6.5,shy:8},fox:{size:.9,walk:1.2,run:5.5,shy:7},
 cow:{size:1.9,walk:.6,run:1.6,shy:0},horse:{size:2.4,walk:1,run:3,shy:0},dog:{size:.95,walk:1.3,run:5,shy:0}};
// [kind, x, z, how far it wanders]
const HERD=[["stag",-34,-70,14],["deer",-30,-66,12],["deer",-39,-74,12],["deer",22,96,14],["stag",-24,90,12],["fox",-6,-34,16],["fox",40,62,14],
 ["cow",-74,50,3.5],["cow",-70,55,3.5],["horse",-75,55,3],["horse",-69,49,3],["dog",-44,45,9],["deer",-56,112,9],["deer",4,126,10],["deer",-30,-30,10],["deer",-46,-6,9]];
// Where each log lies: [from x, z, to x, z]
const LOGS=[[-18.95,15.2,-18.95,16.8],[-18,14.15,-15.3,14.3],[-15.1,16.75,-17.15,18.15]];

const GAME=["stag","deer"],HUNGRY=["cow","horse","dog"],FOOD=["Carrot","Loaf of Bread"];
export function createWild(scene,roams=()=>true){
 const beasts=[],hearts=[];
 const heartMap=(()=>{const c=document.createElement("canvas");c.width=c.height=64;const g=c.getContext("2d");g.font="48px serif";g.textAlign="center";g.textBaseline="middle";g.fillStyle="#ff6b7d";g.fillText("\u2665",32,34);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;})();
 // ---- fallen logs round the fire ----
 {const bark=new THREE.MeshLambertMaterial({color:0x54402c}),cut=new THREE.MeshLambertMaterial({color:0xb08a58});
  for(const [ax,az,bx,bz] of LAKE?[]:LOGS){const len=Math.hypot(bx-ax,bz-az),m=new THREE.Mesh(new THREE.CylinderGeometry(.22,.24,len,9),[bark,cut,cut]);
   const x=(ax+bx)/2,z=(az+bz)/2;m.position.set(x,groundAt(x,z)+.21,z);m.rotation.order="YXZ";m.rotation.set(Math.PI/2,Math.atan2(bx-ax,bz-az),0);scene.add(m);
   for(let i=0;i<=4;i++){const px=ax+(bx-ax)*i/4,pz=az+(bz-az)*i/4;addBox(px-.12,pz-.12,px+.12,pz+.12,true);}}}
 // ---- the camp fire ----
 const fire=new THREE.Group(),base=groundAt(CAMP.x,CAMP.z);fire.position.set(CAMP.x,base,CAMP.z);if(!LAKE)scene.add(fire);
 const rock=new THREE.MeshLambertMaterial({color:0x6d706b}),log=new THREE.MeshLambertMaterial({color:0x4a3222});
 for(let i=0;i<9;i++){const a=i/9*6.283,s=new THREE.Mesh(new THREE.DodecahedronGeometry(.17),rock);s.position.set(Math.cos(a)*.62,.08,Math.sin(a)*.62);fire.add(s);}
 for(let i=0;i<3;i++){const l=new THREE.Mesh(new THREE.CylinderGeometry(.08,.1,.9,7),log);l.rotation.set(0,i*2.09,1.35);l.position.y=.14;fire.add(l);}
 const flames=[0xff7a1e,0xffa52a,0xffd45a].map((color,i)=>{const f=new THREE.Mesh(new THREE.ConeGeometry(.3-i*.08,.8-i*.14,7),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.85,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));f.position.y=.42-i*.04;fire.add(f);return f;});
 // A little smoke while the ashes are still warm.
 const smoke=[0,1,2,3].map(()=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({color:0x9a9a9a,transparent:true,opacity:0,depthWrite:false}));fire.add(s);return s;});
 const light=new THREE.PointLight(0xff9440,0,14,1.3);light.position.y=1;fire.add(light);

 function play(b,name){if(b.playing===name||!b.actions[name])return;b.actions[b.playing]?.fadeOut(.25);b.actions[name].reset().fadeIn(.25).play();b.playing=name;}
 function decide(b){
  const r=Math.random();
  if(r<.45){const a=Math.random()*6.283,d=Math.random()*b.range;b.goal={x:b.home.x+Math.cos(a)*d,z:b.home.z+Math.sin(a)*d};b.mood="walk";b.clock=12;}
  else{b.mood=r<.75&&b.actions.Eating?"Eating":r<.88?"Idle_2":"Idle";b.clock=4+Math.random()*7;}
 }
 // Move if the way is clear of trees, walls and water.
 function step(b,heading,speed,dt){
  for(const off of[0,.7,-.7,1.5,-1.5]){const a=heading+off,x=b.x+Math.sin(a)*speed*dt,z=b.z+Math.cos(a)*speed*dt;
   if(collides(x,z)&&!collides(b.x,b.z)||riverDist(x,z)<4.6||GAME.includes(b.id)&&!roams(b.x,b.z,x,z))continue;b.x=x;b.z=z;
   b.root.rotation.y+=Math.atan2(Math.sin(a-b.root.rotation.y),Math.cos(a-b.root.rotation.y))*Math.min(1,dt*7);return true;}
  return false;
 }
 return {
  async load(loadModel){
   const ids=Object.keys(KINDS),models=Object.fromEntries(await Promise.all(ids.map(async id=>[id,await loadModel(id)])));
   for(const [id,x,z,range] of LAKE?[]:HERD){
    const kind=KINDS[id],gltf=models[id];if(!gltf)continue;const root=clone(gltf.scene);
    root.scale.setScalar(kind.size/new THREE.Box3().setFromObject(gltf.scene).getSize(new THREE.Vector3()).y);
    root.traverse(o=>{if(o.isMesh)o.frustumCulled=false;});
    const mixer=new THREE.AnimationMixer(root),actions={};for(const c of gltf.animations)actions[c.name.split("|").pop()]=mixer.clipAction(c);
    scene.add(root);const b={id,kind,root,mixer,actions,x,z,home:{x,z},range,clock:Math.random()*4,mood:"Idle"};
    root.position.set(x,groundAt(x,z),z);root.rotation.y=Math.random()*6.283;beasts.push(b);
   }
  },
 // Deer for the hunting task.
  prey(x,z,reach=Infinity,only=()=>true){let best=null,gap=reach;for(const b of beasts){if(!GAME.includes(b.id)||b.dead>0||!only(b))continue;const g=Math.hypot(x-b.x,z-b.z);if(g<gap){gap=g;best=b;}}return best;},
  get deer(){return beasts.filter(b=>GAME.includes(b.id)&&!(b.dead>0)&&b.root.visible);},
  // True when the blow brings it down. One is enough if it never saw you coming.
  strike(b){
   b.hp=(b.hp??2)-(b.mood==="flee"?1:2);
   if(b.hp>0){b.mood="flee";b.clock=3;return false;}
   b.dead=45;const a=b.actions.Death;b.mixer.stopAllAction();b.playing=null;
   if(a){a.reset();a.setLoop(THREE.LoopOnce);a.clampWhenFinished=true;a.play();}else b.root.rotation.z=1.45;
   return true;
  },
  // True when a step would walk into an animal.
  blocks(x,z,fromX,fromZ){return beasts.some(b=>{if(b.dead>0)return false;const r=b.kind.size*(b.id==="dog"?.65:.42)+.25,d=Math.hypot(x-b.x,z-b.z);return d<r&&d<Math.hypot(fromX-b.x,fromZ-b.z);});},
  // Beasts close enough to feed.
  feedable(x,z,items,run){
   return beasts.filter(b=>HUNGRY.includes(b.id)&&!(b.fed>0)&&!(b.full>0)&&Math.hypot(x-b.x,z-b.z)<2.8).map(beast=>({kind:"open",label:"Feed",name:beast.id[0].toUpperCase()+beast.id.slice(1),x:beast.x,y:beast.root.position.y+beast.kind.size+.3,z:beast.z,
    run:()=>{const food=FOOD.find(i=>items.includes(i));if(!food)return run(null,beast.id);
     beast.fed=beast.id==="dog"?2.5:6;beast.full=180;if(beast.id==="dog")beast.follow=35;beast.mood="Eating";beast.clock=6;
     const s=new THREE.Sprite(new THREE.SpriteMaterial({map:heartMap,transparent:true,depthWrite:false,fog:false}));s.scale.setScalar(.5);s.position.set(beast.x,beast.root.position.y+beast.kind.size,beast.z);scene.add(s);hearts.push({s,life:3});
     run(food,beast.id);}}));
  },
  update(dt,player,time,{hour,sneaking}={}){
   const night=windowGlow.opacity/.82;
   // Lit for the evening, raked out in the morning.
   const lit=hour>.68||hour<.29;
   for(let i=hearts.length-1;i>=0;i--){const h=hearts[i];h.s.position.y+=dt*.4;if((h.life-=dt)<=0){scene.remove(h.s);h.s.material.dispose();hearts.splice(i,1);}}
   flames.forEach(f=>f.visible=lit);
   smoke.forEach((s,i)=>{const k=(time*.25+i*.25)%1;s.position.set(Math.sin(k*6+i)*.12,.2+k*1.6,0);s.scale.setScalar(.15+k*.4);s.material.opacity=!lit&&hour<.42?.3*(1-k):0;});
   flames.forEach((f,i)=>{f.scale.set(1+.12*Math.sin(time*11+i*2),.9+.22*Math.sin(time*8+i*3),1);f.rotation.y=time*(1.5+i);});
   light.intensity=lit&&Math.hypot(player.x-CAMP.x,player.z-CAMP.z)<40?2+9*night+Math.sin(time*13):0;
   for(const b of beasts){
    const dx=player.x-b.x,dz=player.z-b.z,d=Math.hypot(dx,dz);
    b.root.visible=d<55;
    if(b.dead>0){b.dead-=dt;
     if(b.dead<=0&&d>25){b.dead=0;b.hp=2;b.x=b.home.x;b.z=b.home.z;b.mixer.stopAllAction();b.playing=null;b.mood="Idle";b.clock=2;b.root.rotation.z=0;}
     else{b.dead=Math.max(b.dead,.01);if(b.root.visible)b.mixer.update(dt);continue;}}
    if(!b.root.visible)continue;
    b.clock-=dt;let anim=b.mood;b.fed=Math.max(0,(b.fed||0)-dt);b.full=Math.max(0,(b.full||0)-dt);
    const face=()=>{const a=Math.atan2(dx,dz);b.root.rotation.y+=Math.atan2(Math.sin(a-b.root.rotation.y),Math.cos(a-b.root.rotation.y))*Math.min(1,dt*6);};
    if(b.kind.shy&&d<(sneaking?2.2:b.kind.shy)){b.mood="flee";b.clock=1.6;}
    if(b.mood==="flee"){anim="Gallop";step(b,Math.atan2(-dx,-dz),b.kind.run,dt);if(b.clock<=0){b.home={x:b.x,z:b.z};decide(b);}}
    else if(b.fed>0){anim=b.actions.Eating?"Eating":"Idle";face();}
    else if(b.follow>0){
     b.follow-=dt;
     if(d>2){anim=d>5?"Gallop":"Walk";
      // Find a way round fences and walls rather than pushing at them.
      if((b.think=(b.think||0)-dt)<=0){b.think=.7;b.way=findPath([b.x,b.z],[player.x,player.z],collides);}
      while(b.way.length>1&&Math.hypot(b.way[0][0]-b.x,b.way[0][1]-b.z)<.4)b.way.shift();
      step(b,Math.atan2(b.way[0][0]-b.x,b.way[0][1]-b.z),d>5?b.kind.run:b.kind.walk*1.8,dt);}else{anim="Idle";face();b.think=0;}
     // Then off on its own business again.
     if(b.follow<=0||d>30){b.follow=0;b.home={x:b.x,z:b.z};decide(b);}}
    else if(b.mood==="walk"){
     const gx=b.goal.x-b.x,gz=b.goal.z-b.z;anim="Walk";
     if(Math.hypot(gx,gz)<.5||b.clock<=0||!step(b,Math.atan2(gx,gz),b.kind.walk,dt))decide(b);
    }else if(b.clock<=0)decide(b);
    play(b,anim==="walk"?"Walk":anim);
    b.root.position.set(b.x,groundAt(b.x,b.z),b.z);b.mixer.update(dt);
   }
  }
 };
}
