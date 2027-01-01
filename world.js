// The Wilds: terrain, zones, water, paths and instanced vegetation.
import * as THREE from "three";
import { addWind } from "./nature.js";
import { LAKE, WATERS } from "./realm.js";
import { CENTRES, FAR_PATHS } from "./verdanne.js";

export const LIMIT=150;
export const SIZE=384,WATER=-.45;
const SEG=240,CELL=48,VIEW=85;
const smooth=(a,b,v)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t);};
// Seeded random: the world is the same every visit, so landmarks stay put.
let seed=1337;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const rand=(a,b)=>a+rnd()*(b-a);

const FOREST_ZONES=[
 {id:"hollow",name:"BRAMBLEWICK",x:0,z:0,ground:0x587a43,sky:0x9fc0ae},
 {id:"pines",name:"OAKHOLLOW RISE",x:-20,z:-105,ground:0x40604c,sky:0x8ba3ad},
 {id:"twisted",name:"GNARLWOOD",x:-105,z:10,ground:0x4a4f45,sky:0x6f6a86},
 {id:"marsh",name:"MIREFEN",x:100,z:-20,ground:0x55503f,sky:0x8a8378},
 {id:"meadow",name:"DUSKGORGE",x:0,z:105,ground:0x748a45,sky:0xc2b79a}
];
const LAKE_ZONES=[
 {id:"arch",name:"EMBER ARCH",x:-75,z:40,ground:0x7a5a44,sky:0xc99c86},
 {id:"hall",name:"CINDER HALL",x:-20,z:-85,ground:0x4c4644,sky:0x8f8390},
 {id:"court",name:"OBSIDIAN COURT",x:70,z:-56,ground:0x35313d,sky:0x6c6488},
 {id:"keep",name:"THE ASHEN KEEP",x:70,z:58,ground:0x66645f,sky:0x9a9ca4},
 {id:"vault",name:"PYROCLAST VAULT",x:0,z:96,ground:0x5a3b34,sky:0xa9705c}
];
export const ZONES=LAKE?LAKE_ZONES:FOREST_ZONES;
// Blend weights of each zone at a point.
function weights(x,z){const w=ZONES.map(o=>1/Math.pow(Math.hypot(x-o.x,z-o.z)+8,5)),s=w.reduce((a,b)=>a+b);return w.map(v=>v/s);}
export function zoneAt(x,z){const w=weights(x,z);return ZONES[w.indexOf(Math.max(...w))];}
const skies=ZONES.map(o=>new THREE.Color(o.sky)),grounds=ZONES.map(o=>new THREE.Color(o.ground));
export function skyAt(x,z,out){out.setRGB(0,0,0);weights(x,z).forEach((w,i)=>{out.r+=skies[i].r*w;out.g+=skies[i].g*w;out.b+=skies[i].b*w;});return out;}

const STREAM=[[30,-190],[20,-120],[27,-70],[16,-30],[20,5],[15,30],[28,75],[18,125],[26,190]];
// A second river runs in from the western hills and joins the first.
const WEST=[[-192,58],[-135,48],[-95,76],[-60,90],[-35,86],[-12,72],[8,76],[26,74]];
export const RIVERS=LAKE?[]:[STREAM,WEST];
// Which way the water runs where you stand, or nothing away from a river. Rivers run in the order their points are listed.
export function currentAt(x,z){
 let best=5,out=null;
 for(const river of RIVERS)for(let i=1;i<river.length;i++){const [ax,az]=river[i-1],[bx,bz]=river[i],dx=bx-ax,dz=bz-az,len=dx*dx+dz*dz,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/len)),d=Math.hypot(x-ax-dx*t,z-az-dz*t);
  if(d<best){best=d;out=[dx/Math.sqrt(len),dz/Math.sqrt(len)];}}
 return out;
}
export const riverDist=(x,z)=>LAKE?Math.max(0,Math.hypot(x-WATERS.x,z-WATERS.z)-WATERS.r+4.6):Math.min(distTo(STREAM,x,z),distTo(WEST,x,z));
export const PATHS=LAKE?[
 [[-67,58],[-67,30],[-46,14]],
 [[-67,30],[-52,-22],[-30,-58],[-20,-66]],
 [[-20,-66],[30,-70],[56,-56]],
 [[56,-56],[60,-10],[70,40],[70,68]],
 [[70,68],[40,88],[0,98]],
 [[0,98],[-40,80],[-67,58]]
]:[
 [[1,12],[-12,22],[-28,33],[-45,40]],
 [[-45,31],[-45,52]],
 [[-57,42],[-33,42]],
 [[0,30],[1,12],[-2,0],[1,-10],[-6,-35],[-2,-65],[-14,-90],[-20,-118]],
 [[-2,0],[-25,6],[-50,-2],[-75,12],[-108,8]],
 [[1,-10],[14,-18],[32,-14],[60,-26],[100,-22]],
 [[0,30],[-6,55],[4,80],[0,112]],
 // from each door to the road
 [[-45,31],[-45,34]],
 [[-29,28],[-28,33]],
 [[-45,54],[-45,50]],
 [[-58,41],[-55,41.7],[-52,42]],
 [[-31,43],[-34,42.3],[-37,42]],
 [[-12,-13],[-11.6,-10],[-8,-8],[-3.5,-6],[-.2,-4]],
 ...FAR_PATHS
];
function distTo(line,x,z){let best=1e9;for(let i=1;i<line.length;i++){const [ax,az]=line[i-1],[bx,bz]=line[i],dx=bx-ax,dz=bz-az,t=Math.min(1,Math.max(0,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz)));best=Math.min(best,Math.hypot(x-ax-dx*t,z-az-dz*t));}return best;}
export const pathDist=(x,z)=>Math.min(...PATHS.map(p=>distTo(p,x,z)));

export function heightAt(x,z){
 let h=Math.sin(x*.045)*Math.cos(z*.038)*2.2+Math.sin((x+z)*.09)*.7+Math.cos(x*.021-z*.027)*1.6;
 const rim=Math.max(Math.abs(x),Math.abs(z)),wall=smooth(LIMIT-2,SIZE/2,rim)*(26+Math.sin(x*.07)*7+Math.cos(z*.06)*7);
 if(LAKE){const d=Math.hypot(x-WATERS.x,z-WATERS.z);return h*.55*smooth(WATERS.r,WATERS.r+14,d)-(1-smooth(WATERS.r-6,WATERS.r+1,d))*1.3+wall;}
 h*=smooth(8,24,Math.hypot(x,z-10))*smooth(7,20,Math.hypot(x+13,z+15))*smooth(26,40,Math.hypot(x+45,z-41))*smooth(8,15,Math.hypot(x+30,z-22)); // flat at spawn, cabin, village and longhouse
 for(const c of Object.values(CENTRES))h*=smooth(22,34,Math.hypot(x-c.x,z-c.z));
 const d=riverDist(x,z);
 h*=smooth(6,18,d);h-=(1-smooth(2.5,7,d))*1.1; // carve the stream bed
 const edge=Math.max(Math.abs(x),Math.abs(z));
 return h+smooth(LIMIT-2,SIZE/2,edge)*(26+Math.sin(x*.07)*7+Math.cos(z*.06)*7); // boundary mountains
}

const obstacles=new Map();
export function addObstacle(x,z,r){const k=Math.floor(x/8)+","+Math.floor(z/8);(obstacles.get(k)||obstacles.set(k,[]).get(k)).push({x,z,r});}
const boxes=[];
// Things that walk about.
export const movers=[];
// low: something you can jump over.
export function addBox(x1,z1,x2,z2,low=false){boxes.push([x1,z1,x2,z2,low]);}
// Walls and furniture only.
export const hitsWall=(x,z)=>boxes.some(([a,b,c,d])=>x>a-.2&&x<c+.2&&z>b-.2&&z<d+.2);
export function collides(x,z,lift=0){if(LAKE&&Math.hypot(x-WATERS.x,z-WATERS.z)<WATERS.r-2.5)return true;if(movers.some(o=>Math.hypot(x-o.x,z-o.z)<o.r))return true;if(boxes.some(([a,b,c,d,low])=>!(low&&lift>.55)&&x>a-.25&&x<c+.25&&z>b-.25&&z<d+.25))return true;const cx=Math.floor(x/8),cz=Math.floor(z/8);for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const o of obstacles.get((cx+i)+","+(cz+j))||[])if(Math.hypot(x-o.x,z-o.z)<o.r)return true;return false;}

const dirt=new THREE.Color(0x8d7a5a),rock=new THREE.Color(0x5d625c);
export function groundColor(x,z,h,c){
 c.setRGB(0,0,0);weights(x,z).forEach((w,k)=>{c.r+=grounds[k].r*w;c.g+=grounds[k].g*w;c.b+=grounds[k].b*w;});
 c.multiplyScalar(.92+.16*Math.abs(Math.sin(x*.31)*Math.sin(z*.27)));
 c.lerp(dirt,1-smooth(1,2.8,pathDist(x,z)));
 c.lerp(dirt,1-smooth(4.5,7.5,riverDist(x,z)));
 return c.lerp(rock,smooth(5,14,h));
}
export function buildTerrain(scene){
 const g=new THREE.PlaneGeometry(SIZE,SIZE,SEG,SEG);g.rotateX(-Math.PI/2);
 const p=g.attributes.position,colors=new Float32Array(p.count*3),c=new THREE.Color();
 for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),h=heightAt(x,z);p.setY(i,h);groundColor(x,z,h,c).toArray(colors,i*3);}
 g.setAttribute("color",new THREE.BufferAttribute(colors,3));g.computeVertexNormals();
 scene.add(new THREE.Mesh(g,new THREE.MeshLambertMaterial({vertexColors:true})));
}

// What grows where: [model, amount per 48 m cell]
const GROW={
 hollow:[["Pine_1",2],["Pine_5",1],["Flower_4_Group",8],["CommonTree_1",5],["CommonTree_3",4],["CommonTree_5",5],["Bush_Common",8],["Bush_Common_Flowers",4],["Grass_Common_Short",40],["Grass_Wispy_Tall",35],["Fern_1",22],["Plant_1_Big",6],["Rock_Medium_1",3],["Flower_3_Group",8]],
 pines:[["Pine_1",9],["Pine_2",9],["Pine_5",8],["Rock_Medium_3",5],["Rock_Medium_2",4],["Fern_1",14],["Grass_Common_Short",40],["Mushroom_Common",5]],
 twisted:[["TwistedTree_1",4],["TwistedTree_3",4],["Mushroom_Common",14],["Mushroom_Laetiporus",8],["Fern_1",18],["Plant_1_Big",10],["Grass_Wispy_Tall",30],["Rock_Medium_2",3]],
 marsh:[["DeadTree_1",4],["DeadTree_3",3],["Rock_Medium_1",4],["Rock_Medium_3",2],["Grass_Wispy_Tall",60],["Mushroom_Laetiporus",4]],
 meadow:[["CommonTree_3",2],["Flower_3_Group",30],["Flower_4_Group",30],["Grass_Common_Short",40],["Grass_Wispy_Tall",70],["Bush_Common_Flowers",6]]
};
Object.assign(GROW,{
 arch:[["DeadTree_1",2],["Rock_Medium_2",5],["Grass_Wispy_Tall",25],["Bush_Common",4]],
 hall:[["DeadTree_3",5],["Rock_Medium_3",4],["Mushroom_Laetiporus",6]],
 court:[["TwistedTree_1",3],["Rock_Medium_1",6],["Fern_1",8]],
 keep:[["Pine_1",3],["Rock_Medium_3",5],["Grass_Common_Short",20]],
 vault:[["DeadTree_1",4],["Rock_Medium_1",6],["Rock_Medium_2",5]]
});
const RADIUS={CommonTree:.7,Pine:.7,TwistedTree:1.3,DeadTree:.7,Rock_Medium_1:1,Rock_Medium_2:.8,Rock_Medium_3:1.4};
const cells=[];

// Hand-placed planting: stones and reeds along the rivers, and tall pines around the Watcher's Cabin.
function dressing(){
 if(LAKE)return [];
 const list=[];let r=4242;const rn=(a,b)=>a+(r=(r*16807)%2147483647)/2147483647*(b-a);
 const BANK=[["Rock_Medium_1",.18,.45],["Rock_Medium_2",.3,.6],["Grass_Wispy_Tall",.9,1.5],["Grass_Wispy_Tall",.9,1.4],["Flower_3_Group",.7,1.1],["Fern_1",.8,1.2]];
 for(const river of RIVERS)for(let i=1;i<river.length;i++){
  const [ax,az]=river[i-1],[bx,bz]=river[i],len=Math.hypot(bx-ax,bz-az);
  for(let d=0;d<len;d+=1.7)for(const side of[-1,1]){
   const off=rn(4.4,6.4),x=ax+(bx-ax)*d/len-(bz-az)/len*off*side+rn(-.6,.6),z=az+(bz-az)*d/len+(bx-ax)/len*off*side+rn(-.6,.6);
   const [id,a,b]=BANK[Math.floor(rn(0,BANK.length))];
   if(pathDist(x,z)<4||riverDist(x,z)<3.9||Math.max(Math.abs(x),Math.abs(z))>LIMIT)continue;
   list.push({id,x,z,scale:rn(a,b),rot:rn(0,6.28)});
  }
 }
 for(let i=0;i<26;i++){const a=i/26*6.283+rn(-.1,.1),d=rn(8.5,14),x=-13+Math.cos(a)*d,z=-15+Math.sin(a)*d;
  if(pathDist(x,z)<3.2||riverDist(x,z)<7)continue;list.push({id:["Pine_1","Pine_2","Pine_5"][i%3],x,z,scale:rn(.8,1.15),rot:rn(0,6.28),solid:.6});}
 for(let i=0;i<40;i++){const a=rn(0,6.283),d=rn(3.6,8),x=-13+Math.cos(a)*d,z=-15+Math.sin(a)*d;
  if(pathDist(x,z)<1.6||(Math.abs(x+13)<3&&Math.abs(z+15)<3))continue;list.push({id:["Flower_3_Group","Flower_4_Group","Bush_Common_Flowers","Fern_1"][i%4],x,z,scale:rn(.6,1),rot:rn(0,6.28)});}
 return list;
}

// Turn a loaded model into flat parts that can be instanced, normalised to the target height.
function toParts(scene,height,sway){
 scene.updateMatrixWorld(true);const box=new THREE.Box3().setFromObject(scene),s=height/(box.max.y-box.min.y);
 const fit=new THREE.Matrix4().makeScale(s,s,s).multiply(new THREE.Matrix4().makeTranslation(0,-box.min.y,0)),parts=[];
 scene.traverse(o=>{if(!o.isMesh)return;const m=o.material,geo=o.geometry.clone().applyMatrix4(fit.clone().multiply(o.matrixWorld));
  parts.push({geo,mat:new THREE.MeshLambertMaterial({map:m.map,color:m.color,vertexColors:m.vertexColors,alphaTest:m.alphaTest,side:m.alphaTest?THREE.DoubleSide:THREE.FrontSide})});
  if(sway)addWind(parts[parts.length-1].mat,sway);});
 return parts;
}

export function plant(scene,models){
 const parts=Object.fromEntries(models.map(m=>[m.id,toParts(m.scene,/^Pine/.test(m.id)?m.height*1.4:m.height,/^(Rock|Mushroom)/.test(m.id)?0:m.height>4?.0022:.11)]));
 const extra=dressing();
 const half=Math.ceil(LIMIT/CELL)*CELL,dummy=new THREE.Object3D();
 for(let cx=-half;cx<half;cx+=CELL)for(let cz=-half;cz<half;cz+=CELL){
  const group=new THREE.Group(),zone=zoneAt(cx+CELL/2,cz+CELL/2);
  const counts=Object.fromEntries(GROW[zone.id]),here=extra.filter(e=>e.x>=cx&&e.x<cx+CELL&&e.z>=cz&&e.z<cz+CELL);
  for(const id of new Set([...Object.keys(counts),...here.map(e=>e.id)])){
   const count=counts[id]||0;
   if(!parts[id])continue;const spots=[];
   for(const e of here)if(e.id===id){spots.push([e.x,heightAt(e.x,e.z)-.05,e.z,e.scale,e.rot]);if(e.solid)addObstacle(e.x,e.z,e.solid);}
   for(let i=0;i<count;i++){
    const x=cx+rand(0,CELL),z=cz+rand(0,CELL),scale=rand(.8,1.2),rot=rand(0,6.28);
    const r=RADIUS[id]||RADIUS[id.split("_")[0]];
    if(Math.max(Math.abs(x),Math.abs(z))>LIMIT+8||riverDist(x,z)<7||pathDist(x,z)<(r?3.5:2))continue;
    if(LAKE){if([[-67,44],[-20,-80],[70,-56],[70,58],[0,100],[-62,62]].some(([a,b])=>Math.hypot(x-a,z-b)<17)||Math.hypot(x,z)<WATERS.r+8)continue;}
    else if(Math.hypot(x+45,z-41)<26||Math.hypot(x+72,z-52)<11||Math.hypot(x+17,z-16)<6||Math.hypot(x+13,z+15)<8||Math.hypot(x,z-13)<7||Math.hypot(x+30,z-22)<10||Object.values(CENTRES).some(c=>Math.hypot(x-c.x,z-c.z)<24))continue;
    spots.push([x,heightAt(x,z)-.05,z,scale,rot]);if(r)addObstacle(x,z,r*scale);
   }
   if(!spots.length)continue;
   for(const part of parts[id]){const mesh=new THREE.InstancedMesh(part.geo,part.mat,spots.length);
    spots.forEach(([x,y,z,s,rot],i)=>{dummy.position.set(x,y,z);dummy.scale.setScalar(s);dummy.rotation.set(0,rot,0);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});
    mesh.computeBoundingSphere();group.add(mesh);}
  }
  cells.push({group,x:cx+CELL/2,z:cz+CELL/2});scene.add(group);
 }
}
// Only draw cells near the player; fog hides the edge.
export function cull(x,z){for(const c of cells)c.group.visible=Math.hypot(Math.max(0,Math.abs(x-c.x)-CELL/2),Math.max(0,Math.abs(z-c.z)-CELL/2))<VIEW;}

let base;
// The painted land, used by the compass lens and the atlas. North (-z) is up.
export function worldImage(n=600){
 if(base)return base;base=document.createElement("canvas");base.width=base.height=n;const b=base.getContext("2d"),to=v=>(v+LIMIT)/(2*LIMIT)*n;
 for(let i=0;i<n;i+=5)for(let j=0;j<n;j+=5){b.fillStyle="#"+grounds[ZONES.indexOf(zoneAt((i+2)/n*2*LIMIT-LIMIT,(j+2)/n*2*LIMIT-LIMIT))].getHexString();b.fillRect(i,j,5,5);}
 const line=(pts,c,w)=>{b.strokeStyle=c;b.lineWidth=w;b.lineCap=b.lineJoin="round";b.beginPath();pts.forEach(([px,pz],i)=>b[i?"lineTo":"moveTo"](to(px),to(pz)));b.stroke();};
 if(LAKE){b.fillStyle="#5fb6c9";b.beginPath();b.arc(to(WATERS.x),to(WATERS.z),WATERS.r/(2*LIMIT)*n,0,7);b.fill();}
 RIVERS.forEach(r=>line(r,"#5fb6c9",11));PATHS.forEach(p=>line(p,"#d3bb8e",4));
 return base;
}
