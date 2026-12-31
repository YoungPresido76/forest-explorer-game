// The crosshair: aim at (or tap) something to see what it is, then use it.
import * as THREE from "three";
const v=new THREE.Vector3();
export function createAim({camera,canvas,list,use}){
 const cross=document.createElement("div");cross.id="cross";
 const pick=document.createElement("button");pick.id="pick";pick.hidden=true;
 document.querySelector("#hud").append(cross,pick);
 let current=null,down=null;
 // The thing drawn closest to a point on screen, within a radius.
 function nearest(sx,sy,radius,player){
  let best=null,gap=radius;
  for(const t of list()){
   const far=Math.hypot(t.x-player.x,t.z-player.z);if(far>25)continue;
   v.set(t.x,t.y,t.z).project(camera);if(v.z>1)continue;
   const g=Math.hypot((v.x+1)/2*innerWidth-sx,(1-v.y)/2*innerHeight-sy);
   if(g<gap){gap=g;best={...t,far};}
  }
  return best;
 }
 let at={x:0,z:0};
 pick.addEventListener("click",()=>current&&use(current));
 canvas.addEventListener("pointerdown",e=>down={x:e.clientX,y:e.clientY,t:performance.now()});
 canvas.addEventListener("pointerup",e=>{
  // A short still touch is a tap; anything else is looking around.
  if(!down||performance.now()-down.t>300||Math.hypot(e.clientX-down.x,e.clientY-down.y)>10)return;
  const hit=nearest(e.clientX,e.clientY,60,at);if(hit)use(hit);
 });
 return {
  update(player){
   at=player;current=nearest(innerWidth/2,innerHeight*.45,75,player);
   cross.classList.toggle("on",!!current);pick.hidden=!current;
   if(current){const text=`${current.name} · ${Math.round(current.far)} paces`;if(pick.textContent!==text)pick.textContent=text;}
  }
 };
}
