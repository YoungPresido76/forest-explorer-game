// Hollowmere village and the Watcher's cabin, assembled from modular kit pieces.
import * as THREE from "three";
import { addBox } from "./world.js";

export const VILLAGE={x:-45,z:40};
// rot = quarter turns; the door faces +z when rot is 0.
export const HOUSES=[
 {name:"THE HOLLOW INN",x:-45,z:26,w:6,d:8,rot:0,wall:"Plaster",chimney:true,items:[["Table_Large",-.6,-.4],["Bench",-.6,.5],["Bench",-.6,-1.3],["Mug",-1,-.4,.81],["Table_Plate",0,-.4,.81],["CandleStick_Triple",-.5,-.3,.81],["Barrel",2.3,-3.2],["Barrel_Apples",1.5,-3.3],["Cabinet",-1.6,-3.6],["Stool",1.9,.8],["Cauldron",2.2,-1.8]]},
 {name:"THE SMITHY",x:-61,z:42,w:4,d:6,rot:1,wall:"UnevenBrick",chimney:true,items:[["Anvil_Log",-.7,-.6],["Workbench",0,-2.4],["WeaponStand",1.2,.2,0,-1.57],["Barrel",-1.4,-2.3],["Bag",1.4,-2.3]]},
 {name:"WEAVER'S COTTAGE",x:-29,z:42,w:4,d:4,rot:3,wall:"Plaster",items:[["Bed_Twin1",-.8,-.5],["Nightstand_Shelf",.4,-1.6],["Chest_Wood",1.2,.3,0,-1.57],["Stool",.9,-.9]]},
 {name:"ELDER'S HOUSE",x:-45,z:57,w:6,d:6,rot:2,wall:"UnevenBrick",chimney:true,items:[["Bed_Twin1",-1.8,-1.6],["Bookcase_2",.8,-2.6],["Table_Large",1.2,.2,0,1.57],["Chair_1",.2,.2,0,1.57],["CandleStick_Triple",1.2,.2,.81],["Chest_Wood",-2.3,1.2,0,1.57]]},
 {name:"WATCHER'S CABIN",x:-13,z:-15,w:4,d:4,rot:0,wall:"UnevenBrick",chimney:true,items:[["Bed_Twin1",-.8,-.5],["Chest_Wood",1,-1.4],["Table_Plate",1.3,.3,.58],["Stool",1.3,.3]]}
];
const OUTSIDE=[["Stall_Empty",-50,44,1.57],["Stall_Empty",-40,44,-1.57],["FarmCrate_Apple",-50,42.6,0],["Prop_Wagon",-38,35,.6],["Barrel",-49,35,0],["Barrel",-49.8,35.6,0],["Prop_Crate",-41,34.6,.3],["Bench",-42.6,45.5,1.57],["Cauldron",-47.6,39,0],
 ...[0,1,2,3,4,5].map(i=>["Prop_WoodenFence_Single",-62+i*2,54,0]),...[0,1,2,3,4,5].map(i=>["Prop_WoodenFence_Single",-38+i*2,54,0])];
const SOLID=/^(Stall|Prop_Wagon|Barrel|Prop_Crate|Bench|Cauldron|Bed|Table_Large|Bookcase|Cabinet|Chest|Anvil|Workbench|WeaponStand|Prop_WoodenFence|Nightstand)/;

// Where the lantern hangs over each front door.
export const LANTERNS=HOUSES.map(h=>{const a=h.rot*Math.PI/2,W=h.w/2,u=-W+1+Math.floor(W/2)*2,out=h.d/2+.55;return {x:h.x+u*Math.cos(a)+out*Math.sin(a),z:h.z-u*Math.sin(a)+out*Math.cos(a),y:2.75};});
// The warm panes behind every window; the sky fades them in at night.
export const windowGlow=new THREE.MeshBasicMaterial({color:0xffb04a,transparent:true,opacity:0,toneMapped:false,depthWrite:false,fog:false});

export function buildVillage(scene,models,heightAt){
 const panes=[];
 const places={},doors=[],houses=[],chests=[];
 const M=(x,y,z,ry=0)=>new THREE.Matrix4().makeRotationY(ry).setPosition(x,y,z);
 const put=(list,id,m)=>(list[id]??=[]).push(m);
 const bounds=id=>new THREE.Box3().setFromObject(models[id]);
 function solid(id,m,shrink=0){const b=bounds(id).applyMatrix4(m);addBox(b.min.x+shrink,b.min.z+shrink,b.max.x-shrink,b.max.z-shrink);}

 for(const h of HOUSES){
  const base=M(h.x,.02,h.z,h.rot*Math.PI/2),roofs={},W=h.w/2,D=h.d/2;
  const at=(id,x,y,z,ry=0,list=places)=>{const m=base.clone().multiply(M(x,y,z,ry));put(list,id,m);return m;};
  // Wall collision: a thin box along one stretch of wall, in house space.
  const block=(x1,z1,x2,z2)=>{const b=new THREE.Box3(new THREE.Vector3(x1,0,z1),new THREE.Vector3(x2,1,z2)).applyMatrix4(base);addBox(b.min.x,b.min.z,b.max.x,b.max.z);};
  const doorAt=Math.floor(W/2);
  const side=(n,make,ry,isFront)=>{for(let i=0;i<n;i++){const u=-n+1+i*2,[x,z]=make(u);
   const door=isFront&&i===doorAt,window=!door&&(i+(isFront?0:1))%2===0;
   at(`Wall_${h.wall}_${door?"Door_Round":window?"Window_Wide_Round":"Straight"}`,x,0,z,ry);
   if(window)panes.push(at("Window_Wide_Round1",x,0,z,ry));
   if(door){at("DoorFrame_Round_WoodDark",x,0,z,ry);
    if(models.Lantern_Wall)put(places,"Lantern_Wall",base.clone().multiply(M(x,2.3,z+.05,0)).multiply(new THREE.Matrix4().makeScale(.7,.7,.7)));
    const pivot=new THREE.Group();pivot.applyMatrix4(base.clone().multiply(M(x,0,z,ry)).multiply(M(-.53,0,-.08)));
    const leaf=models.Door_1_Round.clone(true);pivot.add(leaf);scene.add(pivot);
    const centre=new THREE.Vector3(x,0,z).applyMatrix4(base);doors.push({leaf,x:centre.x,z:centre.z,open:0});
    block(u-1,D-.3,u-.7,D);block(u+.7,D-.3,u+1,D);
   }else{const a=Math.abs(Math.cos(ry))>.5;if(a)block(x-1,Math.min(z,z-Math.cos(ry)*.3),x+1,Math.max(z,z-Math.cos(ry)*.3));else block(Math.min(x,x-Math.sin(ry)*.3),z-1,Math.max(x,x-Math.sin(ry)*.3),z+1);}
  }};
  side(W,u=>[u,D],0,true);side(W,u=>[u,-D],Math.PI,false);side(D,u=>[W,u],Math.PI/2,false);side(D,u=>[-W,u],-Math.PI/2,false);
  for(const sx of[-1,1])for(const sz of[-1,1])at("Corner_Exterior_Wood",sx*W,0,sz*D);
  for(let i=0;i<W;i++)for(let j=0;j<D;j++)at(h.wall==="Plaster"?"Floor_WoodLight":"Floor_UnevenBrick",-W+1+i*2,.05,-D+1+j*2);
  at(`Roof_RoundTiles_${h.w}x${h.d}`,0,3,0,0,roofs);
  at(`Roof_Front_Brick${h.w}`,0,3,D,0,roofs);at(`Roof_Front_Brick${h.w}`,0,3,-D,Math.PI,roofs);
  if(h.chimney)at("Prop_Chimney",W-1.2,3.6,-D+1.5,0,roofs);
  for(const [id,x,z,y=0,ry=0] of h.items){
   if(id==="Chest_Wood"){chests.push({id:h.name,matrix:base.clone().multiply(M(x,.07,z,ry))});continue;}
   const m=at(id,x,.07+y,z,ry);if(SOLID.test(id)&&!y)solid(id,m,.08);}
  const box=new THREE.Box3(new THREE.Vector3(-W,0,-D),new THREE.Vector3(W,3,D)).applyMatrix4(base);
  const roof=new THREE.Group();scene.add(roof);instance(roof,models,roofs,true);
  houses.push({name:h.name,x:h.x,z:h.z,box,roof});
 }
 for(const [id,x,z,ry] of OUTSIDE){const m=M(x,heightAt(x,z),z,ry);put(places,id,m);if(SOLID.test(id))solid(id,m,.1);}
 instance(scene,models,places,false);
 // One arched pane per window.
 const arch=new THREE.Shape();arch.moveTo(-.52,1.08);arch.lineTo(.52,1.08);arch.lineTo(.52,2.08);arch.absarc(0,2.08,.52,0,Math.PI,false);arch.lineTo(-.52,1.08);
 const glow=new THREE.InstancedMesh(new THREE.ShapeGeometry(arch,8),windowGlow,panes.length),shift=new THREE.Matrix4().makeTranslation(0,0,.02);
 panes.forEach((m,i)=>glow.setMatrixAt(i,m.clone().multiply(shift)));glow.computeBoundingSphere();scene.add(glow);

 return {
  houses,chests,
  insideHouse:(x,z)=>houses.find(h=>x>h.box.min.x&&x<h.box.max.x&&z>h.box.min.z&&z<h.box.max.z),
  update(x,z,dt,inside,firstPerson,walkers=[]){
   for(const d of doors){d.open+=((Math.hypot(x-d.x,z-d.z)<3.2||walkers.some(w=>w.route?.length&&Math.hypot(w.x-d.x,w.z-d.z)<2.4)?1:0)-d.open)*Math.min(1,dt*6);d.leaf.rotation.y=d.open*1.9;}
   // Lift the roof out of view so the third-person camera can see indoors.
   for(const h of houses)h.roof.visible=firstPerson||h!==inside;
  }
 };
}

function instance(parent,models,list,doubleSide){
 for(const [id,matrices] of Object.entries(list)){
  const root=models[id];root.updateMatrixWorld(true);
  root.traverse(o=>{if(!o.isMesh)return;const mat=o.material.clone();if(doubleSide)mat.side=THREE.DoubleSide;
   const mesh=new THREE.InstancedMesh(o.geometry,mat,matrices.length);
   matrices.forEach((m,i)=>mesh.setMatrixAt(i,m.clone().multiply(o.matrixWorld)));mesh.computeBoundingSphere();parent.add(mesh);});
 }
}
// Cheaper materials for phones.
export function simplify(root){root.traverse(o=>{if(o.isMesh){const m=o.material;o.material=new THREE.MeshLambertMaterial({map:m.map,color:m.color,vertexColors:m.vertexColors,alphaTest:m.alphaTest,side:m.side});}});return root;}
