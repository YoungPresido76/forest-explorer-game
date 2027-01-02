// Pulsing arrows on the ground that lead toward the current goal.
import * as THREE from "three";
import { riverDist } from "./world.js";
import { BRIDGES, groundAt } from "./nature.js";

export function createWaylight(scene){
 // A hollow chevron, point forward.
 const art=document.createElement("canvas");art.width=art.height=128;
 const c=art.getContext("2d"),shape=[[64,8],[120,100],[108,104],[64,50],[18,116],[10,112]];
 c.beginPath();shape.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();
 c.lineJoin=c.lineCap="round";c.strokeStyle="#ff4d4d";c.shadowColor="#ff4d4d";c.shadowBlur=10;c.lineWidth=8;c.stroke();c.shadowBlur=0;c.stroke();
 const map=new THREE.CanvasTexture(art),plane=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),arrows=[],N=6,GAP=2.4;
 for(let i=0;i<N;i++){const m=new THREE.Mesh(plane,new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false,fog:false}));m.visible=false;m.renderOrder=3;scene.add(m);arrows.push(m);}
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
  arrows.forEach((m,i)=>{
   const s=3+i*GAP;
   m.visible=!!to&&s<len;if(!m.visible)return;
   const x=player.x+dx/len*s,z=player.z+dz/len*s;
   // They stay put and pulse in turn, running toward the goal.
   const beat=Math.pow(.5+.5*Math.sin(clock*5-i*1.1),2);
   m.position.set(x,groundAt(x,z)+.22,z);m.rotation.y=Math.atan2(-dx,-dz);
   m.material.opacity=(.3+.7*beat)*Math.min(1,(N-i)/2);m.scale.setScalar(.8+.3*beat);
  });
 };
}
