// The crosshair: what it rests on is what the action button uses.
import * as THREE from "three";
const v=new THREE.Vector3();
export function createAim({camera,list,use}){
 const cross=document.createElement("div");cross.id="cross";
 const pick=document.createElement("button");pick.id="pick";pick.hidden=true;
 document.querySelector("#hud").append(cross,pick);
 let far=null;
 // Something further off that you are looking at: tap its name to set the trail.
 function nearest(player){
  let best=null,gap=60;
  for(const t of list()){
   const d=Math.hypot(t.x-player.x,t.z-player.z);if(d<3||d>25)continue;
   v.set(t.x,t.y,t.z).project(camera);if(v.z>1)continue;
   const g=Math.hypot((v.x+1)/2*innerWidth-innerWidth/2,(1-v.y)/2*innerHeight-innerHeight*.45);
   if(g<gap){gap=g;best={...t,far:d};}
  }
  return best;
 }
 pick.addEventListener("click",()=>far&&use(far));
 return {
  update(player,action){
   const aimed=action?.name?action:null;far=aimed?null:nearest(player);
   cross.classList.toggle("on",!!(aimed||far));
   const text=aimed?`${aimed.label} · ${aimed.name}`:far?`${far.name} · ${Math.round(far.far)} paces`:"";
   pick.hidden=!text;if(text&&pick.textContent!==text)pick.textContent=text;
  }
 };
}
