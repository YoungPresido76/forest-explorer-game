// Beasts of field and farm, and the travellers' campfire.
import * as THREE from "three";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import { collides, riverDist } from "./world.js";
import { groundAt } from "./nature.js";
import { windowGlow } from "./village.js";

export const CAMP={x:-17,z:16},PADDOCK={x:-72,z:52};
// size: height in metres to the top of the head. shy: how close you may come before it bolts.
const KINDS={stag:{size:2.6,walk:1,run:6,shy:9},deer:{size:1.9,walk:1,run:6.5,shy:8},fox:{size:.9,walk:1.2,run:5.5,shy:7},
 cow:{size:1.9,walk:.6,run:1.6,shy:0},horse:{size:2.4,walk:1,run:3,shy:0},dog:{size:.95,walk:1.3,run:5,shy:0,pet:true}};
// [kind, x, z, how far it wanders]
const HERD=[["stag",-34,-70,14],["deer",-30,-66,12],["deer",-39,-74,12],["deer",22,96,14],["stag",-24,90,12],["fox",-6,-34,16],["fox",40,62,14],
 ["cow",-74,50,3.5],["cow",-70,55,3.5],["horse",-75,55,3],["horse",-69,49,3],["dog",-44,45,9]];

export function createWild(scene){
 const beasts=[];
 // ---- the camp fire ----
 const fire=new THREE.Group(),base=groundAt(CAMP.x,CAMP.z);fire.position.set(CAMP.x,base,CAMP.z);scene.add(fire);
 const rock=new THREE.MeshLambertMaterial({color:0x6d706b}),log=new THREE.MeshLambertMaterial({color:0x4a3222});
 for(let i=0;i<9;i++){const a=i/9*6.283,s=new THREE.Mesh(new THREE.DodecahedronGeometry(.17),rock);s.position.set(Math.cos(a)*.62,.08,Math.sin(a)*.62);fire.add(s);}
 for(let i=0;i<3;i++){const l=new THREE.Mesh(new THREE.CylinderGeometry(.08,.1,.9,7),log);l.rotation.set(0,i*2.09,1.35);l.position.y=.14;fire.add(l);}
 const flames=[0xff7a1e,0xffa52a,0xffd45a].map((color,i)=>{const f=new THREE.Mesh(new THREE.ConeGeometry(.3-i*.08,.8-i*.14,7),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.85,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));f.position.y=.42-i*.04;fire.add(f);return f;});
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
   if(collides(x,z)||riverDist(x,z)<4.6)continue;b.x=x;b.z=z;
   b.root.rotation.y+=Math.atan2(Math.sin(a-b.root.rotation.y),Math.cos(a-b.root.rotation.y))*Math.min(1,dt*7);return true;}
  return false;
 }
 return {
  async load(loadModel){
   const ids=Object.keys(KINDS),models=Object.fromEntries(await Promise.all(ids.map(async id=>[id,await loadModel(id)])));
   for(const [id,x,z,range] of HERD){
    const kind=KINDS[id],gltf=models[id];if(!gltf)continue;const root=clone(gltf.scene);
    root.scale.setScalar(kind.size/new THREE.Box3().setFromObject(gltf.scene).getSize(new THREE.Vector3()).y);
    root.traverse(o=>{if(o.isMesh)o.frustumCulled=false;});
    const mixer=new THREE.AnimationMixer(root),actions={};for(const c of gltf.animations)actions[c.name.split("|").pop()]=mixer.clipAction(c);
    scene.add(root);const b={id,kind,root,mixer,actions,x,z,home:{x,z},range,clock:Math.random()*4,mood:"Idle"};
    root.position.set(x,groundAt(x,z),z);root.rotation.y=Math.random()*6.283;beasts.push(b);
   }
  },
  update(dt,player,time){
   const night=windowGlow.opacity/.82;
   flames.forEach((f,i)=>{f.scale.set(1+.12*Math.sin(time*11+i*2),.9+.22*Math.sin(time*8+i*3),1);f.rotation.y=time*(1.5+i);});
   light.intensity=Math.hypot(player.x-CAMP.x,player.z-CAMP.z)<40?2+9*night+Math.sin(time*13):0;
   for(const b of beasts){
    const dx=player.x-b.x,dz=player.z-b.z,d=Math.hypot(dx,dz);
    b.root.visible=d<55;if(!b.root.visible)continue;
    b.clock-=dt;let anim=b.mood;
    if(b.kind.shy&&d<b.kind.shy){b.mood="flee";b.clock=1.6;}
    if(b.mood==="flee"){anim="Gallop";step(b,Math.atan2(-dx,-dz),b.kind.run,dt);if(b.clock<=0){b.home={x:b.x,z:b.z};decide(b);}}
    // The village dog takes to you, and trots along while you are near its patch.
    else if(b.kind.pet&&d<12&&Math.hypot(player.x-b.home.x,player.z-b.home.z)<30){
     if(d>2.2){const fast=d>5;anim=fast?"Gallop":"Walk";if(!step(b,Math.atan2(dx,dz),fast?b.kind.run:b.kind.walk*1.6,dt))anim="Idle";}
     else{anim="Idle_2";b.root.rotation.y+=Math.atan2(Math.sin(Math.atan2(dx,dz)-b.root.rotation.y),Math.cos(Math.atan2(dx,dz)-b.root.rotation.y))*Math.min(1,dt*6);}
    }else if(b.mood==="walk"){
     const gx=b.goal.x-b.x,gz=b.goal.z-b.z;anim="Walk";
     if(Math.hypot(gx,gz)<.5||b.clock<=0||!step(b,Math.atan2(gx,gz),b.kind.walk,dt))decide(b);
    }else if(b.clock<=0)decide(b);
    play(b,anim==="walk"?"Walk":anim);
    b.root.position.set(b.x,groundAt(b.x,b.z),b.z);b.mixer.update(dt);
   }
  }
 };
}
