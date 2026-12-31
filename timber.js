// The marked trees for Cobb's firewood task.
import * as THREE from "three";
import { heightAt, addObstacle } from "./world.js";
const SPOTS=[[-12,-3],[-17,-2],[-15,-7]],HITS=3;
export function createTimber(scene){
 const mat=color=>new THREE.MeshLambertMaterial({color,flatShading:true});
 const bark=mat(0x6b4a2f),leaf=mat(0x3f6f3a),band=mat(0xc0453a),cut=mat(0xc9a873);
 const trees=SPOTS.map(([x,z],id)=>{
  const y=heightAt(x,z),root=new THREE.Group(),top=new THREE.Group();root.position.set(x,y,z);
  const add=(geo,m,h,to)=>{const o=new THREE.Mesh(geo,m);o.position.y=h;to.add(o);return o;};
  add(new THREE.CylinderGeometry(.34,.4,.7,8),bark,.35,root);add(new THREE.CylinderGeometry(.33,.33,.05,8),cut,.72,root);
  top.position.y=.75;add(new THREE.CylinderGeometry(.24,.34,2.2,8),bark,1.1,top);add(new THREE.CylinderGeometry(.34,.34,.22,8),band,.6,top);
  add(new THREE.ConeGeometry(1.4,2.2,8),leaf,2.8,top);add(new THREE.ConeGeometry(1,1.8,8),leaf,3.9,top);
  root.add(top);scene.add(root);addObstacle(x,z,.5);
  return {id,x,y,z,top,hits:0,shake:0};
 });
 return {
  // The closest tree still standing for this task.
  next(x,z,felled){return trees.filter(t=>!felled.includes(t.id)).sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z))[0]||null;},
  standing:felled=>trees.filter(t=>!felled.includes(t.id)),
  // True on the blow that brings it down.
  chop(t,hits=HITS){t.shake=.3;if(++t.hits<hits)return false;t.hits=0;return true;},
  update(dt,felled){for(const t of trees){
   const down=felled.includes(t.id);t.shake=Math.max(0,t.shake-dt);
   t.top.rotation.z=down?Math.max(-1.5,t.top.rotation.z-dt*2.5):Math.sin(t.shake*60)*t.shake*.2;
   t.top.visible=!down||t.top.rotation.z>-1.49;
  }}
 };
}
