// Crystal Lake: its water, the five landmarks and the things you work on there.
import * as THREE from "three";
import { heightAt, addObstacle, addBox, WATER } from "./world.js";
import { WATERS } from "./realm.js";

const mat=(color,extra={})=>new THREE.MeshLambertMaterial({color,flatShading:true,...extra});
// Where each task is worked, in region order.
const NODES={
 arch:[[-39,20],[-43,8],[-36,28]],
 hall:[[-12,-78],[-30,-84],[-8,-92],[-33,-68],[-22,-95]],
 court:[[62,-52],[78,-52],[70,-66]],
};
export function createLake(scene){
 const add=(geo,m,x,y,z,to=scene)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);to.add(o);return o;};
 const water=add(new THREE.CircleGeometry(WATERS.r+2,48),mat(0x2f8fb8,{transparent:true,opacity:.88,emissive:0x0d3a52}),WATERS.x,WATER+.05,WATERS.z);water.rotation.x=-Math.PI/2;
 const stone=mat(0x6f6a66),dark=mat(0x26222e),ember=mat(0xff7a2a,{emissive:0xc04400}),crystal=mat(0x8fe8ff,{emissive:0x1d6f8c});
 const block=(x,z,w,h,d,m,solid=true)=>{const y=heightAt(x,z);add(new THREE.BoxGeometry(w,h,d),m,x,y+h/2,z);if(solid)addBox(x-w/2,z-d/2,x+w/2,z+d/2);};
 // Ember Arch
 block(-72,44,2,7,2,stone);block(-62,44,2,7,2,stone);add(new THREE.BoxGeometry(13,1.4,2.2),stone,-67,heightAt(-67,44)+7.4,44);add(new THREE.OctahedronGeometry(.8),ember,-67,heightAt(-67,44)+9,44);
 // Cinder Hall
 for(let i=0;i<5;i++)for(const x of[-28,-12])block(x,-70-i*5,1.3,5,1.3,stone);
 // Obsidian Court
 for(let i=0;i<8;i++){const a=i/8*6.283,x=70+Math.cos(a)*14,z=-56+Math.sin(a)*14;block(x,z,1.6,4+i%3,1,dark);}
 // The Ashen Keep
 for(const [x,z,w,d] of [[70,48,22,1.5],[59,58,1.5,20],[81,58,1.5,20],[63,68,9,1.5],[77,68,9,1.5]])block(x,z,w,3.5,d,stone);
 for(const [x,z] of [[59,48],[81,48],[59,68],[81,68]])block(x,z,3.5,7,3.5,dark);
 // Pyroclast Vault
 block(0,104,14,8,4,dark);add(new THREE.BoxGeometry(4,5,.4),ember,0,heightAt(0,101.8)+2.5,101.8);
 // Crystals round the shore
 for(let i=0;i<46;i++){const a=i*2.4,r=WATERS.r+3+i%7,x=Math.cos(a)*r,z=Math.sin(a)*r,c=add(new THREE.OctahedronGeometry(.35+(i%3)*.2),crystal,x,heightAt(x,z)+.3,z);c.scale.y=2;}

 const nodes={};
 for(const [task,spots] of Object.entries(NODES))nodes[task]=spots.map(([x,z],id)=>{
  const y=heightAt(x,z),root=new THREE.Group();root.position.set(x,y,z);scene.add(root);
  let glow=null;
  if(task==="arch"){const ring=add(new THREE.TorusGeometry(.9,.07,6,24),crystal,0,WATER-y+.15,0,root);ring.rotation.x=Math.PI/2;glow=ring;}
  if(task==="hall"){glow=add(new THREE.OctahedronGeometry(.7),crystal,0,.9,0,root);glow.scale.y=1.6;addObstacle(x,z,.6);}
  if(task==="court"){add(new THREE.CylinderGeometry(.5,.3,1.1,8),dark,0,.55,0,root);glow=add(new THREE.ConeGeometry(.35,.9,7),ember,0,1.55,0,root);glow.visible=false;addObstacle(x,z,.6);}
  return {id,x,y,z,glow,hits:0};
 });
 return {
  standing:(task,done)=>(nodes[task]||[]).filter(n=>!done.includes(n.id)),
  next(task,x,z,done){return this.standing(task,done).sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z))[0]||null;},
  // Crystals vanish once mined; braziers stay lit once lit.
  update(time,done){
   for(const n of nodes.hall){const gone=done("hall").includes(n.id);n.glow.visible=!gone;n.glow.rotation.y=time;}
   for(const n of nodes.court)n.glow.visible=done("court").includes(n.id);
   for(const n of nodes.arch){n.glow.visible=!done("arch").includes(n.id);n.glow.scale.setScalar(1+.15*Math.sin(time*3+n.id));}
  }
 };
}
