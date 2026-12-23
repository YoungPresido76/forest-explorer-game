// A trail of drifting lights that leads toward the current goal.
import * as THREE from "three";
import { riverDist } from "./world.js";
import { BRIDGES, groundAt } from "./nature.js";

export function createWaylight(scene){
 const glow=document.createElement("canvas");glow.width=glow.height=64;
 const c=glow.getContext("2d"),g=c.createRadialGradient(32,32,0,32,32,32);
 g.addColorStop(0,"rgba(255,255,255,1)");g.addColorStop(.25,"rgba(160,255,224,.85)");g.addColorStop(1,"rgba(127,240,210,0)");
 c.fillStyle=g;c.fillRect(0,0,64,64);
 const map=new THREE.CanvasTexture(glow),motes=[],N=16,GAP=2.1;
 for(let i=0;i<N;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));s.visible=false;scene.add(s);motes.push(s);}
 let clock=0;

 // If a river lies between, lead to the best bridge first.
 function via(x,z,goal){
  const dx=goal.x-x,dz=goal.z-z,d=Math.hypot(dx,dz);let wet=false;
  for(let s=2;s<d;s+=2)if(riverDist(x+dx/d*s,z+dz/d*s)<2.5){wet=true;break;}
  if(!wet)return goal;
  let best=goal,score=Infinity;
  for(const b of BRIDGES){const near=Math.hypot(b.x-x,b.z-z);if(near<4)continue;const n=near+Math.hypot(goal.x-b.x,goal.z-b.z);if(n<score){score=n;best=b;}}
  // Head for the near end of that bridge, then straight across it.
  if(best===goal||Math.hypot(best.x-x,best.z-z)<13)return best===goal?goal:{x:best.x+best.ux*9*Math.sign((goal.x-best.x)*best.ux+(goal.z-best.z)*best.uz),z:best.z+best.uz*9*Math.sign((goal.x-best.x)*best.ux+(goal.z-best.z)*best.uz)};
  return best;
 }

 return function update(dt,player,goal,on){
  clock+=dt;
  const far=goal&&on?Math.hypot(goal.x-player.x,goal.z-player.z):0;
  const to=far>6?via(player.x,player.z,goal):null;
  const dx=to?to.x-player.x:0,dz=to?to.z-player.z:0,len=Math.hypot(dx,dz)||1;
  motes.forEach((m,i)=>{
   const s=4+((i*GAP+clock*3)%(N*GAP));
   m.visible=!!to&&s<len;if(!m.visible)return;
   const sway=Math.sin(s*.8-clock*2)*.35,x=player.x+dx/len*s-dz/len*sway,z=player.z+dz/len*s+dx/len*sway;
   m.position.set(x,groundAt(x,z)+.3+Math.sin(clock*3+i)*.12,z);
   const fade=Math.min(1,(s-4)/2,(N*GAP+4-s)/9);
   m.material.opacity=fade*.9;m.scale.setScalar(.35+fade*.3);
  });
 };
}
