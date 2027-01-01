// The things the far villages' tasks are done on.
import * as THREE from "three";
import { heightAt, addObstacle } from "./world.js";
import { FAR_TASKS } from "./verdanne.js";
const NODE=["pick","chop","mine","light","mend","collect"];
export const HITS={chop:3,mine:3};
export function createWorks(scene){
 const mat=color=>new THREE.MeshLambertMaterial({color,flatShading:true});
 const wood=mat(0x6b4a2f),dead=mat(0x6a635c),leaf=mat(0x4f8a3c),reed=mat(0xa9a35a),cap=new THREE.MeshBasicMaterial({color:0x8ff0d0}),brown=mat(0xb0713f),stem=mat(0xe8dcc0),stone=mat(0x77716a),rust=mat(0xb4552f),ore=mat(0x7fb6d8),iron=mat(0x3c3a3a),water=mat(0x4f9fb8),peat=mat(0x3a2a1c);
 const flame=new THREE.MeshBasicMaterial({color:0xffb03a,transparent:true,opacity:.9});
 const add=(g,geo,m,x,y,z,rz=0)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.rotation.z=rz;g.add(o);return o;};
 const box=(w,h,d)=>new THREE.BoxGeometry(w,h,d),cyl=(a,b,h,n=7)=>new THREE.CylinderGeometry(a,b,h,n),cone=(r,h,n=7)=>new THREE.ConeGeometry(r,h,n);
 const groups={};
 const place=(village,x,z)=>{const g=new THREE.Group();g.position.set(x,heightAt(x,z),z);(groups[village]??=[]).push(g);scene.add(g);return g;};
 // Each builder returns what changes once the work is done.
 const BUILD={
  chop(g,task){const m=task.id==="t_dead"?dead:wood,top=new THREE.Group();add(g,cyl(.36,.42,.6,8),m,0,.3,0);top.position.y=.6;add(top,cyl(.22,.34,2.6,8),m,0,1.3,0);
   if(task.id==="t_dead"){add(top,cyl(.07,.12,1.3),m,.45,2,0,-.9);add(top,cyl(.06,.1,1),m,-.4,2.4,0,.9);}else{add(top,cone(1.3,1.8,8),leaf,0,3,0);add(top,cone(.9,1.4,8),leaf,0,3.9,0);}
   g.add(top);return done=>{top.visible=!done;};},
  mine(g,task){const full=new THREE.Group();add(g,new THREE.DodecahedronGeometry(.6),stone,0,.3,0);
   for(const [x,y,z] of[[.25,.8,0],[-.3,.65,.2],[0,.6,-.4]])add(full,new THREE.OctahedronGeometry(.24),task.id==="m_iron"?rust:ore,x,y,z);g.add(full);return done=>{full.visible=!done;};},
  pick(g,task){const top=new THREE.Group();
   if(task.id==="m_reed")for(let i=0;i<7;i++)add(top,cyl(.02,.03,1.1,5),reed,Math.cos(i*2.4)*.22,.55,Math.sin(i*2.4)*.22,Math.sin(i)*.15);
   else for(const [x,z,s] of[[0,0,1],[.3,.15,.7],[-.22,.25,.55]]){add(top,cyl(.05,.07,.32*s),stem,x,.16*s,z);add(top,cone(.2*s,.18*s,9),task.id==="t_cap"?cap:brown,x,.38*s,z);}
   g.add(top);return done=>{top.visible=!done;};},
  collect(g){const top=new THREE.Group();add(top,box(.7,.6,.7),wood,0,.3,0);add(top,box(.74,.08,.74),iron,0,.45,0);g.add(top);return done=>{top.visible=!done;};},
  mend(g){const post=new THREE.Group();add(post,cyl(.09,.13,1.5),wood,0,.75,0);add(post,box(.5,.12,.12),rust,0,1.25,0);g.add(post);return done=>{post.rotation.z=done?0:1.35;post.position.y=done?0:.12;};},
  light(g,task){const fire=task.id==="d_fire",y=fire?.7:1.9;
   if(fire){add(g,cyl(.5,.32,.4,9),iron,0,.4,0);add(g,cyl(.08,.12,.4),iron,0,.1,0);}else{add(g,cyl(.08,.1,1.8),wood,0,.9,0);add(g,box(.4,.08,.4),iron,0,1.72,0);add(g,box(.4,.08,.4),iron,0,2.14,0);}
   const f=add(g,cone(fire?.3:.14,fire?.7:.3),flame,0,y+(fire?.15:0),0);return done=>{f.visible=done;};}
 };
 const nodes={},carries={};
 for(const [village,tasks] of Object.entries(FAR_TASKS))for(const task of tasks){
  if(NODE.includes(task.kind))nodes[task.id]=task.spots.map(([x,z],i)=>{const g=place(village,x,z),show=BUILD[task.kind](g,task);if(task.kind!=="pick"&&task.kind!=="collect")addObstacle(x,z,.4);return {id:i,x,z,y:g.position.y,hits:0,show};});
  if(task.kind==="carry"){const peatRun=task.id==="m_peat",a=place(village,...task.from),b=place(village,...task.to);
   if(peatRun)for(let i=0;i<5;i++)add(a,box(.7,.25,.4),peat,(i%2)*.4-.2,.14+i*.16,0);
   else{add(a,cyl(1,1.1,.25,12),stone,0,.12,0);add(a,cyl(.8,.8,.06,12),water,0,.27,0);}
   add(b,box(1.8,.45,.8),wood,0,.3,0);const load=add(b,box(1.6,.2,.6),peatRun?peat:water,0,.5,0);addObstacle(...task.to,.7);
   carries[task.id]={from:{x:task.from[0],z:task.from[1],y:a.position.y},to:{x:task.to[0],z:task.to[1],y:b.position.y},load};}
 }
 return {
  nodes,carries,
  // Nodes still waiting for this task.
  left:(id,worked)=>(nodes[id]||[]).filter(n=>!worked.includes(n.id)),
  next(id,x,z,worked){return this.left(id,worked).sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z))[0]||null;},
  update(save,x,z){
   for(const [village,list] of Object.entries(groups)){const near=Math.hypot(list[0].position.x-x,list[0].position.z-z)<80;for(const g of list)g.visible=near;}
   for(const id in nodes)for(const n of nodes[id])n.show(!!save.done?.[id]||!!save[id]?.felled.includes(n.id));
   for(const id in carries){const full=save.done?.[id]?3:save[id]?.felled.length||0;carries[id].load.visible=full>0;carries[id].load.scale.y=Math.max(.01,full/3)*1.4;}
  }
 };
}
