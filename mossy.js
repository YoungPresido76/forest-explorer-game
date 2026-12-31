// What Bramblewick needs on the ground: the arch, the vegetable patch, the water run,
// and the boundary stakes and gates between villages.
import * as THREE from "three";
import { LIMIT, PATHS, heightAt, pathDist, riverDist, addObstacle } from "./world.js";
import { villageAt, isOpen } from "./villages.js";
export const FILL={x:15.2,z:12},TROUGH={x:-37.5,z:33};
const PLANTS=[[-59,50],[-57.4,50],[-55.8,50],[-59,52.6],[-57.4,52.6],[-55.8,52.6]];
export function createMossy(scene){
 const mat=color=>new THREE.MeshLambertMaterial({color,flatShading:true});
 const wood=mat(0x6b4a2f),dark=mat(0x4a3222),stone=mat(0x858b82),moss=mat(0x5f7d3a),soil=mat(0x5a4330),leaf=mat(0x4f8a3c),root=mat(0xd9782d),water=mat(0x4f9fb8),cloth=mat(0xc0453a);
 const box=(w,h,d,m,x,y,z,to=scene)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);to.add(o);return o;};
 const at=(x,z,turn=0)=>{const g=new THREE.Group();g.position.set(x,heightAt(x,z),z);g.rotation.y=turn;scene.add(g);return g;};

 // The mossy arch on the road into the village.
 const arch=at(-20,27.5,Math.atan2(16,11)-Math.PI/2);
 for(const side of[-2.6,2.6]){box(.9,4,.9,stone,side,2,0,arch);box(1,.5,1,moss,side,.25,0,arch);box(1.05,.3,1.05,moss,side,3.2,0,arch);
  const c=Math.cos(arch.rotation.y),s=Math.sin(arch.rotation.y);addObstacle(-20+c*side,27.5-s*side,.55);}
 box(6.4,.7,1,stone,0,4.3,0,arch);box(6.6,.22,1.1,moss,0,4.75,0,arch);box(.8,1,.08,cloth,0,3.45,0,arch);

 // Nessa's vegetable patch.
 const plants=PLANTS.map(([x,z],id)=>{const g=at(x,z),top=new THREE.Group();box(1.1,.16,1.3,soil,0,.08,0,g);
  const r=new THREE.Mesh(new THREE.ConeGeometry(.18,.3,7),root);r.rotation.x=Math.PI;r.position.y=.24;top.add(r);
  for(let i=0;i<4;i++){const l=new THREE.Mesh(new THREE.ConeGeometry(.12,.55,5),leaf);l.position.set(Math.cos(i*1.57)*.14,.6,Math.sin(i*1.57)*.14);l.rotation.set(Math.sin(i*1.57)*.35,0,-Math.cos(i*1.57)*.35);top.add(l);}
  g.add(top);return {id,x,y:g.position.y,z,top};});

 // The filling step on the stream, and the inn's trough.
 const jetty=at(FILL.x,FILL.z);box(2.4,.16,1.6,wood,.6,.12,0,jetty);for(const z of[-.8,.8])box(.18,1.3,.18,dark,1.7,.6,z,jetty);
 const pail=(g,x,y,z)=>{const p=new THREE.Mesh(new THREE.CylinderGeometry(.26,.2,.42,9),wood);p.position.set(x,y,z);g.add(p);return p;};
 pail(jetty,0,.42,.5);
 const trough=at(TROUGH.x,TROUGH.z);box(2,.5,.8,wood,0,.35,0,trough);const fill=box(1.8,.1,.6,water,0,.3,0,trough);
 addObstacle(TROUGH.x-.5,TROUGH.z,.55);addObstacle(TROUGH.x+.5,TROUGH.z,.55);

 // Stakes along every village boundary.
 const spots=[],STEP=4;
 for(let x=-LIMIT;x<LIMIT;x+=STEP)for(let z=-LIMIT;z<LIMIT;z+=STEP){const here=villageAt(x,z);
  for(const [nx,nz] of[[x+STEP,z],[x,z+STEP]])if(villageAt(nx,nz)!==here){const px=(x+nx)/2,pz=(z+nz)/2;if(pathDist(px,pz)>3.6&&riverDist(px,pz)>4)spots.push([px,pz]);}}
 const posts=new THREE.InstancedMesh(new THREE.CylinderGeometry(.1,.14,1.3,6),dark,spots.length),dummy=new THREE.Object3D();
 spots.forEach(([x,z],i)=>{dummy.position.set(x,heightAt(x,z)+.6,z);dummy.updateMatrix();posts.setMatrixAt(i,dummy.matrix);});
 posts.computeBoundingSphere();scene.add(posts);

 // A gate wherever a road crosses a boundary. The bar lifts once both sides are open.
 const gates=[];
 for(const path of PATHS)for(let i=1;i<path.length;i++){
  const [ax,az]=path[i-1],[bx,bz]=path[i],len=Math.hypot(bx-ax,bz-az),n=Math.ceil(len);
  for(let k=1;k<=n;k++){const p=j=>[ax+(bx-ax)*j/n,az+(bz-az)*j/n],a=villageAt(...p(k-1)),b=villageAt(...p(k));if(a===b)continue;
   const [x,z]=p(k),g=at(x,z,Math.atan2(bx-ax,bz-az));for(const s of[-2.4,2.4]){box(.4,3,.4,wood,s,1.5,0,g);box(.5,.5,.06,cloth,s,2.6,.24,g);}
   box(5.4,.3,.3,dark,0,3.05,0,g);gates.push({a,b,x,z,bar:box(4.6,.22,.16,cloth,0,1.05,0,g)});}
 }
 return {
  plants,gates,
  next(x,z,done){return plants.filter(p=>!done.includes(p.id)).sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z))[0]||null;},
  update(save){
   const picked=save.harvest?.felled||[],full=save.done?.water?1:(save.water?.felled.length||0)/3;
   for(const p of plants)p.top.visible=!picked.includes(p.id)&&!save.done?.harvest;
   fill.visible=full>0;fill.position.y=.3+.28*full;
   for(const g of gates)g.bar.visible=!(isOpen(save,g.a)&&isOpen(save,g.b));
  }
 };
}
