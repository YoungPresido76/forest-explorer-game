// Bramblewick village and the Watcher's cabin, assembled from modular kit pieces.
import * as THREE from "three";
import { addBox } from "./world.js";
import { FAR_HOUSES, FAR_PROPS, CENTRES } from "./verdanne.js";

export const VILLAGE={x:-45,z:40};
// rot = quarter turns; the door faces +z when rot is 0.
export const HOUSES=[
 {name:"THE BRAMBLE INN",x:-45,z:26,w:10,d:10,rot:0,wall:"Plaster",chimney:true,items:[
  // The counter, with stools before it and the stores behind.
  ["Table_Large",-1.2,-2.2],["Table_Large",1.2,-2.2],["Mug",-1,-2.2,.81],["Mug",.6,-2.2,.81],["CandleStick_Triple",1.6,-2.2,.81],["Stool",-2,-1.1],["Stool",-.4,-1.1],["Stool",1.2,-1.1],
  ["Barrel",4.2,-4.3],["Barrel",3.3,-4.3],["Barrel_Apples",2.3,-4.3],["Cabinet",-3.6,-4.5],["Cauldron",4,-2.4],
  // Two long tables for company.
  ["Table_Large",-3,1],["Bench",-3,1.9],["Bench",-3,.1],["Table_Plate",-3,1,.81],["Mug",-3.5,1,.81],
  ["Table_Large",3.2,1.8],["Bench",3.2,2.7],["Bench",3.2,.9],["CandleStick_Triple",3.2,1.8,.81]],lanterns:[[-3,-5],[0,-5],[3,-5]]},
 {name:"PLAYERS' KEEP",x:-30,z:22,w:8,d:12,rot:0,wall:"Plaster",chimney:true,items:[
  ["Bed_Twin1",-3,-4.6],["Bed_Twin1",-3,-1.8],["Bed_Twin1",-3,1],["Bed_Twin1",3,-4.6],["Bed_Twin1",3,-1.8],["Bed_Twin1",3,1],
  ["Nightstand_Shelf",-1.6,-5.4],["Nightstand_Shelf",1.6,-5.4],["Bookcase_2",0,-5.6],
  ["Table_Large",-2.2,3.8],["Bench",-2.2,4.7],["Bench",-2.2,2.9],["CandleStick_Triple",-2.2,3.8,.81],["Chair_1",3,3.6,0,-1.57],["Cauldron",3.2,5]],lanterns:[[-2,-6],[2,-6]]},
 {name:"THE SMITHY",x:-61,z:42,w:4,d:6,rot:1,wall:"UnevenBrick",chimney:true,items:[["Anvil_Log",-.7,-.6],["Workbench",0,-2.4],["WeaponStand",1.2,.2,0,-1.57],["Barrel",-1.4,-2.3],["Bag",1.4,-2.3],["Stool",-.2,.8]],candles:[["CandleStick_Triple",.3,-2.4,"Workbench"]],lanterns:[[0,-3]]},
 {name:"WEAVER'S COTTAGE",x:-29,z:42,w:4,d:4,rot:3,wall:"Plaster",items:[["Bed_Twin1",-.8,-.5],["Nightstand_Shelf",.4,-1.6],["Chest_Wood",1.2,.3,0,-1.57],["Stool",.9,-.9]],candles:[["CandleStick_Triple",.4,-1.6,"Nightstand_Shelf"]],lanterns:[[1,-2]]},
 {name:"ELDER'S HOUSE",x:-45,z:57,w:6,d:6,rot:2,wall:"UnevenBrick",chimney:true,items:[["Bed_Twin1",-1.8,-1.6],["Bookcase_2",.8,-2.6],["Table_Large",1.2,.2,0,1.57],["Chair_1",.2,.2,0,1.57],["CandleStick_Triple",1.2,.2,.81],["Chest_Wood",-2.3,1.2,0,1.57]],lanterns:[[-1,-3],[2,-3]]},
 {name:"WATCHER'S CABIN",x:-13,z:-15,w:4,d:4,rot:0,wall:"UnevenBrick",chimney:true,items:[["Bed_Twin1",-.8,-.5],["Chest_Wood",1,-1.4],["Table_Plate",1.3,.3,.58],["Stool",1.3,.3]],candles:[["CandleStick_Triple",1,-1.4,"Chest_Wood"]],lanterns:[[0,-2]]},
 ...FAR_HOUSES
];
const OUTSIDE=[["Stall_Empty",-50,44,1.57],["Stall_Empty",-40,44,-1.57],["FarmCrate_Apple",-50,42.6,0],["Prop_Wagon",-38,35,.6],["Barrel",-49,35,0],["Barrel",-49.8,35.6,0],["Prop_Crate",-41,34.6,.3],["Bench",-42.6,45.5,1.57],
 // The paddock, with a gap for a gate, and the travellers' camp around its fire.
 ...[0,1,2,3,4,5].flatMap(i=>[["Prop_WoodenFence_Single",-77+i*2,45.5,0],["Prop_WoodenFence_Single",-77+i*2,58.5,0]]),...[0,1,2,3,4,5].map(i=>["Prop_WoodenFence_Single",-78,46.6+i*2.15,1.57]),...[0,1,4,5].map(i=>["Prop_WoodenFence_Single",-66,46.6+i*2.15,1.57]),
 ["FarmCrate_Carrot",-64.8,56.2,.3],["Cauldron",-47.6,39,0],
 ...[0,1,2,3,4,5].map(i=>["Prop_WoodenFence_Single",-62+i*2,54,0]),...[0,1,2,3,4,5].map(i=>["Prop_WoodenFence_Single",-38+i*2,54,0])];
const SOLID=/^(Stall|Prop_Wagon|Barrel|Prop_Crate|Bench|Cauldron|Stool|Chair|Bed|Table_Large|Bookcase|Cabinet|Chest|Anvil|Workbench|WeaponStand|Prop_WoodenFence|Nightstand)/;

// Where the lantern hangs over each front door.
export const LANTERNS=HOUSES.map(h=>{const a=h.rot*Math.PI/2,W=h.w/2,u=-W+1+Math.floor(W/2)*2,out=h.d/2+.55;return {x:h.x+u*Math.cos(a)+out*Math.sin(a),z:h.z-u*Math.sin(a)+out*Math.cos(a),y:2.75};});
// Where people can sit: filled in once the furniture is placed. y is the top of the seat, face the way the sitter looks.
export const SEATS={},BEDS={};
export const CAMP={x:-17,z:16};
const CAMP_SEATS=[["camp1",-18.8,16],["camp2",-17.45,14.3],["camp3",-15.9,14.35],["camp4",-15.4,17.1],["camp5",-16.7,17.85]];
const HALF=Math.PI/2;
const SEAT_SPOTS={maren:["Chair_1",-45.2,56.8,-HALF],borin:["Stool",-60.2,42.2,HALF],ilsa:["Bench",-47.8,27.9,Math.PI],tam:["Stool",-28.1,42.9,-HALF],innBorin:["Bench",-48.5,26.1,0],innTam:["Bench",-47.5,26.1,0],bench:["Bench",-42.6,45.5,-HALF],
 // Places for the travellers at the tables in the Players' Keep.
 keep1:["Bench",-32.7,26.7,Math.PI],keep2:["Bench",-31.7,26.7,Math.PI],keep3:["Bench",-32.7,24.9,0],keep4:["Bench",-31.7,24.9,0],keep5:["Chair_1",-27,25.6,-HALF]};
// The warm panes behind every window; the sky fades them in at night.
export const windowGlow=new THREE.MeshBasicMaterial({color:0xffb04a,transparent:true,opacity:0,toneMapped:false,depthWrite:false,fog:false});

const V3=(x,y,z)=>new THREE.Vector3(x,y,z);
export function buildVillage(scene,models,heightAt){
 const panes=[];
 const places={},doors=[],houses=[],chests=[];
 const M=(x,y,z,ry=0)=>new THREE.Matrix4().makeRotationY(ry).setPosition(x,y,z);
 const put=(list,id,m)=>(list[id]??=[]).push(m);
 const bounds=id=>new THREE.Box3().setFromObject(models[id]);
 function solid(id,m,shrink=0){const b=bounds(id).applyMatrix4(m);addBox(b.min.x+shrink,b.min.z+shrink,b.max.x-shrink,b.max.z-shrink,/Fence|Stool|Bench|Crate|Bag|Cauldron/.test(id));}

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
    const pivot=new THREE.Group(),hinge=new THREE.Group();hinge.applyMatrix4(base.clone().multiply(M(x,0,z,ry)).multiply(M(-.53,0,-.08)));hinge.add(pivot);
    pivot.add(models.Door_1_Round.clone(true));scene.add(hinge);
    const centre=new THREE.Vector3(x,0,z).applyMatrix4(base);const turn=h.rot*Math.PI/2+ry;doors.push({leaves:[[pivot,1.9]],x:centre.x,z:centre.z,nx:Math.sin(turn),nz:Math.cos(turn),half:1,open:0,want:false,name:h.name});
    block(u-1,D-.3,u-.7,D);block(u+.7,D-.3,u+1,D);
   }else{const a=Math.abs(Math.cos(ry))>.5;if(a)block(x-1,Math.min(z,z-Math.cos(ry)*.3),x+1,Math.max(z,z-Math.cos(ry)*.3));else block(Math.min(x,x-Math.sin(ry)*.3),z-1,Math.max(x,x-Math.sin(ry)*.3),z+1);}
  }};
  side(W,u=>[u,D],0,true);side(W,u=>[u,-D],Math.PI,false);side(D,u=>[W,u],Math.PI/2,false);side(D,u=>[-W,u],-Math.PI/2,false);
  for(const sx of[-1,1])for(const sz of[-1,1])at("Corner_Exterior_Wood",sx*W,0,sz*D);
  for(let i=0;i<W;i++)for(let j=0;j<D;j++)at(h.wall==="Plaster"?"Floor_WoodLight":"Floor_UnevenBrick",-W+1+i*2,.05,-D+1+j*2);
  // The kit's largest roof is 6x8, so bigger buildings stretch it.
  const fits=models[`Roof_RoundTiles_${h.w}x${h.d}`],rw=fits?h.w:6,rd=fits?h.d:8,fw=models[`Roof_Front_Brick${h.w}`]?h.w:6;
  const roofAt=(id,z,ry,sx,sz)=>put(roofs,id,base.clone().multiply(M(0,3,z,ry)).multiply(new THREE.Matrix4().makeScale(sx,1,sz)));
  roofAt(`Roof_RoundTiles_${rw}x${rd}`,0,0,h.w/rw,h.d/rd);
  roofAt(`Roof_Front_Brick${fw}`,D,0,h.w/fw,1);roofAt(`Roof_Front_Brick${fw}`,-D,Math.PI,h.w/fw,1);
  if(h.chimney)at("Prop_Chimney",W-1.2,3.6,-D+1.5,0,roofs);
  for(const [id,x,z,y=0,ry=0] of h.items){
   if(id==="Chest_Wood"){chests.push({id:h.name,matrix:base.clone().multiply(M(x,.07,z,ry))});continue;}
   const m=at(id,x,.07+y,z,ry);if(SOLID.test(id)&&!y)solid(id,m,.08);}
  const box=new THREE.Box3(new THREE.Vector3(-W,0,-D),new THREE.Vector3(W,3,D)).applyMatrix4(base);
  const roof=new THREE.Group();scene.add(roof);instance(roof,models,roofs,true);
  houses.push({name:h.name,x:h.x,z:h.z,box,roof});
 }
 for(const [id,x,z,ry] of [...OUTSIDE,...FAR_PROPS]){const m=M(x,heightAt(x,z),z,ry);put(places,id,m);if(SOLID.test(id))solid(id,m,.1);}
 const nearby=grouped(scene,models,places);
 // Find each seat's height by looking straight down on the piece of furniture.
 const ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0);
 for(const [key,[id,x,z,face]] of Object.entries(SEAT_SPOTS)){
  let nearest=null,best=1e9;const at=new THREE.Vector3();
  for(const m of places[id]||[]){at.setFromMatrixPosition(m);const d=Math.hypot(at.x-x,at.z-z);if(d<best){best=d;nearest=m;}}
  if(!nearest)continue;at.setFromMatrixPosition(nearest);
  const probe=models[id].clone(true);probe.applyMatrix4(nearest);probe.updateMatrixWorld(true);
  const centre=new THREE.Box3().setFromObject(probe).getCenter(new THREE.Vector3());
  // A long bench is shared along its length, so keep the chosen spot.
  const sx=id==="Bench"?x:centre.x,sz=id==="Bench"?z:centre.z;
  ray.set(new THREE.Vector3(sx,at.y+3,sz),down);const hit=ray.intersectObject(probe,true)[0];
  SEATS[key]={x:sx,z:sz,y:hit?hit.point.y:at.y+.5,face};
 }
 // The travellers sit on fallen logs round their fire, so there is nothing to tidy away.
 for(const [key,x,z] of CAMP_SEATS)SEATS[key]={x,z,y:heightAt(x,z)+.44,face:Math.atan2(CAMP.x-x,CAMP.z-z)};
 // Beds: where to lie, how high, and which way the head goes (away from the foot of the frame).
 const beds=(places.Bed_Twin1||[]).map(m=>{
  const probe=models.Bed_Twin1.clone(true);probe.applyMatrix4(m);probe.updateMatrixWorld(true);
  const box=new THREE.Box3().setFromObject(probe),c=box.getCenter(new THREE.Vector3()),size=box.getSize(new THREE.Vector3()),axis=size.x>size.z?V3(1,0,0):V3(0,0,1);
  const top=s=>{ray.set(c.clone().addScaledVector(axis,s*Math.max(size.x,size.z)*.46).setY(box.max.y+1),down);return ray.intersectObject(probe,true)[0]?.point.y??0;};
  if(top(-1)>top(1))axis.negate();
  ray.set(c.clone().setY(box.max.y+1),down);const hit=ray.intersectObject(probe,true)[0];
  return {x:c.x,z:c.z,y:hit?hit.point.y:box.min.y+.6,hx:axis.x,hz:axis.z};
 });
 for(const [key,x,z] of [["tam",-28.5,42.8],["maren",-43.2,58.6]])BEDS[key]=[...beds].sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z))[0];
 // Anything you can sit on, facing its table if it has one.
 const tables=["Table_Large","Cauldron"].flatMap(id=>places[id]||[]).map(m=>new THREE.Vector3().setFromMatrixPosition(m));
 const seats=["Chair_1","Stool","Bench"].flatMap(id=>(places[id]||[]).map(m=>{
  const probe=models[id].clone(true);probe.applyMatrix4(m);probe.updateMatrixWorld(true);
  const box=new THREE.Box3().setFromObject(probe),c=box.getCenter(new THREE.Vector3());
  ray.set(c.clone().setY(box.max.y+1),down);const hit=ray.intersectObject(probe,true)[0];
  const to=tables.find(t=>Math.hypot(t.x-c.x,t.z-c.z)<2)||VILLAGE;
  return {name:id==="Chair_1"?"Chair":id,x:c.x,z:c.z,y:hit?hit.point.y:box.min.y+.5,face:Math.atan2(to.x-c.x,to.z-c.z)};
 }));
 for(const [key] of CAMP_SEATS)seats.push({name:"Camp fire",...SEATS[key]});
 const reads=(places.Bookcase_2||[]).map(m=>{const p=new THREE.Vector3().setFromMatrixPosition(m);return {x:p.x,z:p.z};});
 // The paddock gate: two leaves of rails in the gap on the east side.
 {const wood=new THREE.MeshLambertMaterial({color:0x6b4a2e}),y=heightAt(-66,52),leaves=[];
  for(const side of[-1,1]){const hinge=new THREE.Group(),pivot=new THREE.Group();hinge.position.set(-66,y,52+side*2.05);hinge.add(pivot);scene.add(hinge);
   for(const [h,len,at] of[[.45,2,1],[.85,2,1]]){const rail=new THREE.Mesh(new THREE.BoxGeometry(.09,.13,len),wood);rail.position.set(0,h,-side*at);pivot.add(rail);}
   for(const at of[.06,1.95]){const post=new THREE.Mesh(new THREE.BoxGeometry(.13,1.05,.13),wood);post.position.set(0,.52,-side*at);pivot.add(post);}
   leaves.push([pivot,side*1.6]);}
  doors.push({leaves,x:-66,z:52,nx:1,nz:0,half:2.2,open:0,want:false,name:"Paddock gate",gate:true});}
 // Candles and wall lanterns indoors, each with its flame.
 const flameMap=glowMap(),flames=[];
 const flame=(x,y,z,size)=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:flameMap,transparent:true,depthWrite:false,toneMapped:false,blending:THREE.AdditiveBlending}));s.position.set(x,y,z);s.scale.setScalar(size);s.userData.size=size;scene.add(s);flames.push(s);};
 const extra={};
 for(const [i,h] of HOUSES.entries()){
  const base=M(h.x,.02,h.z,h.rot*Math.PI/2),D=h.d/2,list=[];
  for(const [id,x,z,on] of h.candles||[]){const y=.07+bounds(on).max.y,m=base.clone().multiply(M(x,y,z));put(extra,id,m);const b=bounds(id).applyMatrix4(m),c=b.getCenter(new THREE.Vector3());flame(c.x,b.max.y,c.z,.45);list.push(c.setY(b.max.y+.15));}
  for(const [id,x,z,y=0] of h.items)if(id.startsWith("CandleStick")){const b=bounds(id).applyMatrix4(base.clone().multiply(M(x,.07+y,z))),c=b.getCenter(new THREE.Vector3());flame(c.x,b.max.y,c.z,.45);list.push(c.setY(b.max.y+.15));}
  for(const [x] of h.lanterns||[]){const m=base.clone().multiply(M(x,2.15,-D+.12)).multiply(new THREE.Matrix4().makeScale(.7,.7,.7));put(extra,"Lantern_Wall",m);const c=bounds("Lantern_Wall").applyMatrix4(m).getCenter(new THREE.Vector3());flame(c.x,c.y,c.z,.6);}
  houses[i].candle=list[0]||new THREE.Vector3(h.x,1.6,h.z);
 }
 nearby.push(...grouped(scene,models,extra));
 const lamps=[0,1].map(()=>{const l=new THREE.PointLight(0xffbd78,0,11,1.2);scene.add(l);return l;});
 // One arched pane per window.
 const arch=new THREE.Shape();arch.moveTo(-.52,1.08);arch.lineTo(.52,1.08);arch.lineTo(.52,2.08);arch.absarc(0,2.08,.52,0,Math.PI,false);arch.lineTo(-.52,1.08);
 const glow=new THREE.InstancedMesh(new THREE.ShapeGeometry(arch,8),windowGlow,panes.length),shift=new THREE.Matrix4().makeTranslation(0,0,.02);
 panes.forEach((m,i)=>glow.setMatrixAt(i,m.clone().multiply(shift)));glow.computeBoundingSphere();scene.add(glow);
 // Each window is a pair of glazed shutters that swing inward.
 const glass=new THREE.MeshBasicMaterial({map:hazeMap(),transparent:true,depthWrite:false,side:THREE.DoubleSide});
 const wood=new THREE.MeshLambertMaterial({color:0x4a3222});
 const half=new THREE.Shape();half.moveTo(0,1.08);half.lineTo(.53,1.08);half.lineTo(.53,2.61);half.absarc(.53,2.08,.53,HALF,Math.PI,false);half.lineTo(0,1.08);
 const leftGlass=new THREE.ShapeGeometry(half,8),rightGlass=leftGlass.clone().scale(-1,1,1);
 const bar=(w,h,x,y)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,.04),wood);m.position.set(x,y,0);return m;};
 const windows=panes.map(m=>{
  const frame=new THREE.Group();frame.applyMatrix4(m);scene.add(frame);
  const leaves=[-1,1].map(side=>{const pivot=new THREE.Group();pivot.position.x=side*.53;
   const pane=new THREE.Mesh(side<0?leftGlass:rightGlass,glass),mid=-side*.265;
   pane.position.z=.004;pivot.add(pane,bar(.045,1.5,-side*.5,1.83),bar(.53,.05,mid,1.11),bar(.53,.04,mid,1.75));
   frame.add(pivot);return {pivot,side};});
  const c=new THREE.Vector3(0,1.8,0).applyMatrix4(m);
  return {frame,leaves,x:c.x,y:c.y,z:c.z,open:false,swing:0};
 });
 let dark=0;

 return {
  houses,chests,beds,seats,reads,
  locked:[],
  doorOf:name=>doors.find(d=>d.name===name),
  // A locked house can be left, but not entered.
  barred(x,z,fromX,fromZ){
   // A shut door stops you, though you can always step back from it.
   for(const d of doors){if(d.open>.6)continue;const dx=x-d.x,dz=z-d.z,depth=dx*d.nx+dz*d.nz,along=dx*d.nz-dz*d.nx;
    if(Math.abs(along)<d.half&&Math.abs(depth)<.38&&Math.abs(depth)<Math.abs((fromX-d.x)*d.nx+(fromZ-d.z)*d.nz))return true;}
   return houses.some(h=>{if(!this.locked.includes(h.name))return false;const b=h.box,within=(px,pz)=>px>b.min.x-.25&&px<b.max.x+.25&&pz>b.min.z-.25&&pz<b.max.z+.25;return within(x,z)&&!within(fromX,fromZ);});},
  knockAt(x,z){const d=doors.find(d=>this.locked.includes(d.name)&&Math.hypot(x-d.x,z-d.z)<1.8&&!this.insideHouse(x,z));return d&&{name:d.name,x:d.x,y:2.4,z:d.z};},
  // Doors in reach, to open or shut.
  doorsAt(x,z){
   return doors.filter(d=>Math.hypot(x-d.x,z-d.z)<2.1&&!(this.locked.includes(d.name)&&!this.insideHouse(x,z))).map(door=>({kind:"open",label:door.want?"Close":"Open",name:door.gate?"Paddock gate":"Door",x:door.x,y:door.gate?heightAt(door.x,door.z)+1.6:2.4,z:door.z,shut:door.open<.6,run:()=>{door.want=!door.want;}}));
  },
  // Indoors and beside a window: offer to open or close it.
  windowsAt(x,z){
   if(!this.insideHouse(x,z))return [];
   return windows.filter(w=>Math.hypot(x-w.x,z-w.z)<2.3&&!(dark>.5&&!w.open)).map(w=>({kind:"open",label:w.open?"Close":"Open",name:"Window",x:w.x,lo:w.y-.7,y:w.y+.8,z:w.z,run:()=>{w.open=!w.open;}}));
  },
  // True when no wall stands between two spots. An open doorway can be looked through.
  sees(x0,z0,x1,z1){
   const len=Math.hypot(x1-x0,z1-z0),steps=Math.ceil(len/.2);let was=this.insideHouse(x0,z0);
   for(let i=1;i<=steps;i++){
    const k=i/steps;if((1-k)*len<.2)break;
    const x=x0+(x1-x0)*k,z=z0+(z1-z0)*k,now=this.insideHouse(x,z);if(now===was)continue;
    const name=(now||was).name;
    if(!doors.some(d=>d.name===name&&d.open>.6&&Math.hypot(x-d.x,z-d.z)<1.4))return false;
    was=now;
   }
   return true;
  },
  insideHouse:(x,z)=>houses.find(h=>x>h.box.min.x&&x<h.box.max.x&&z>h.box.min.z&&z<h.box.max.z),
  update(x,z,dt,inside,firstPerson,walkers=[]){
   dark=windowGlow.opacity/.82;
   for(const n of nearby)n.group.visible=Math.hypot(n.x-x,n.z-z)<100;
   for(const w of windows)w.frame.visible=Math.hypot(w.x-x,w.z-z)<45;
   // Milky and bright in the sun; clear once it has set.
   glass.opacity=.92-.8*dark;glass.color.setRGB(1-.55*dark,1-.45*dark,1-.25*dark);
   for(const w of windows){
    // Shutters are drawn closed for the night.
    if(dark>.5&&w.open&&!w.night){w.open=false;}
    w.night=dark>.5;w.swing+=((w.open?1:0)-w.swing)*Math.min(1,dt*5);
    for(const l of w.leaves)l.pivot.rotation.y=-l.side*w.swing*1.75;
   }
   // Light the room you are in, or the nearest one.
   let near=inside;if(!near){let best=12;for(const h of houses){const d=Math.hypot(x-h.x,z-h.z);if(d<best){best=d;near=h;}}}
   const t=performance.now()/1000;
   flames.forEach((s,i)=>s.scale.setScalar(s.userData.size*(.9+.1*Math.sin(t*9+i*2))));
   if(near){lamps[0].position.set(near.x,2.35,near.z);lamps[1].position.copy(near.candle);}
   lamps[0].intensity=near?4.5+4*dark:0;lamps[1].intensity=near?2.5+2.5*dark+.3*Math.sin(t*11):0;
   for(const d of doors){
    // Neighbours open doors for themselves and shut them after; yours stay as you leave them.
    const passing=walkers.some(w=>w.route?.length&&Math.hypot(w.x-d.x,w.z-d.z)<2.4)&&!d.gate;
    if(this.locked.includes(d.name)&&!inside)d.want=false;
    d.open+=((d.want||passing?1:0)-d.open)*Math.min(1,dt*6);for(const [pivot,angle] of d.leaves)pivot.rotation.y=d.open*angle;
   }
   // Lift the roof out of view so the third-person camera can see indoors.
   for(const h of houses)h.roof.visible=firstPerson||h!==inside;
  }
 };
}

// One set of instances for each village, so a far village costs nothing to draw.
function grouped(scene,models,list){
 const spots=[VILLAGE,...Object.values(CENTRES)],by=spots.map(()=>({})),p=new THREE.Vector3();
 for(const [id,matrices] of Object.entries(list))for(const m of matrices){p.setFromMatrixPosition(m);
  let k=0;spots.forEach((s,i)=>{if(Math.hypot(p.x-s.x,p.z-s.z)<Math.hypot(p.x-spots[k].x,p.z-spots[k].z))k=i;});(by[k][id]??=[]).push(m);}
 return spots.map((s,i)=>{const group=new THREE.Group();scene.add(group);instance(group,models,by[i],false);return {group,x:s.x,z:s.z};});
}
function instance(parent,models,list,doubleSide){
 for(const [id,matrices] of Object.entries(list)){
  const root=models[id];root.updateMatrixWorld(true);
  root.traverse(o=>{if(!o.isMesh||o.userData.glass)return;const mat=o.material.clone();if(doubleSide)mat.side=THREE.DoubleSide;
   const mesh=new THREE.InstancedMesh(o.geometry,mat,matrices.length);
   matrices.forEach((m,i)=>mesh.setMatrixAt(i,m.clone().multiply(o.matrixWorld)));mesh.computeBoundingSphere();parent.add(mesh);});
 }
}
// Cheaper materials for phones.
export function simplify(root){root.traverse(o=>{if(o.isMesh){const m=o.material;if(m.name==="MI_WindowGlass")o.userData.glass=true;
 o.material=new THREE.MeshLambertMaterial({map:m.map,color:m.color,vertexColors:m.vertexColors,alphaTest:m.alphaTest,side:m.side});}});return root;}

function canvas(n,draw){const c=document.createElement("canvas");c.width=c.height=n;draw(c.getContext("2d"),n);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;}
function glowMap(){return canvas(64,g=>{const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,"rgba(255,244,200,1)");r.addColorStop(.2,"rgba(255,180,80,.8)");r.addColorStop(1,"rgba(255,130,40,0)");g.fillStyle=r;g.fillRect(0,0,64,64);});}
// Old glass: a soft, uneven haze with a streak of glare.
function hazeMap(){const t=canvas(128,g=>{g.fillStyle="rgba(214,232,240,.55)";g.fillRect(0,0,128,128);
 for(let i=0;i<60;i++){const x=(i*47)%128,y=(i*83)%128,r=g.createRadialGradient(x,y,0,x,y,18);r.addColorStop(0,"rgba(255,255,255,.2)");r.addColorStop(1,"rgba(255,255,255,0)");g.fillStyle=r;g.fillRect(x-18,y-18,36,36);}
 g.strokeStyle="rgba(255,255,255,.4)";g.lineWidth=14;g.beginPath();g.moveTo(0,110);g.lineTo(110,0);g.stroke();});
 // Shape geometry uses metres as texture coordinates.
 t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;}
