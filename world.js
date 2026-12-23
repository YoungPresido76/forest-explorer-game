// The Wilds: terrain, zones, water, paths and instanced vegetation.
import * as THREE from "three";

export const LIMIT=150;
const SIZE=384,SEG=240,CELL=48,VIEW=85,WATER=-.45;
const smooth=(a,b,v)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t);};
// Seeded random: the world is the same every visit, so landmarks stay put.
let seed=1337;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const rand=(a,b)=>a+rnd()*(b-a);

export const ZONES=[
 {id:"hollow",name:"THE GREENHOLLOW",x:0,z:0,ground:0x587a43,sky:0x9fc0ae},
 {id:"pines",name:"FROSTPINE REACH",x:-20,z:-105,ground:0x40604c,sky:0x8ba3ad},
 {id:"twisted",name:"THE TWISTED GROVE",x:-105,z:10,ground:0x4a4f45,sky:0x6f6a86},
 {id:"marsh",name:"ASHEN MARSH",x:100,z:-20,ground:0x55503f,sky:0x8a8378},
 {id:"meadow",name:"SUNFALL MEADOW",x:0,z:105,ground:0x748a45,sky:0xc2b79a}
];
// Blend weights of each zone at a point.
function weights(x,z){const w=ZONES.map(o=>1/Math.pow(Math.hypot(x-o.x,z-o.z)+8,5)),s=w.reduce((a,b)=>a+b);return w.map(v=>v/s);}
export function zoneAt(x,z){const w=weights(x,z);return ZONES[w.indexOf(Math.max(...w))];}
const skies=ZONES.map(o=>new THREE.Color(o.sky)),grounds=ZONES.map(o=>new THREE.Color(o.ground));
export function skyAt(x,z,out){out.setRGB(0,0,0);weights(x,z).forEach((w,i)=>{out.r+=skies[i].r*w;out.g+=skies[i].g*w;out.b+=skies[i].b*w;});return out;}

const STREAM=[[30,-190],[20,-120],[27,-70],[16,-30],[20,5],[15,30],[28,75],[18,125],[26,190]];
const PATHS=[
 [[1,12],[-12,22],[-28,33],[-45,40]],
 [[-45,31],[-45,52]],
 [[-57,42],[-33,42]],
 [[0,30],[1,12],[-2,0],[1,-10],[-6,-35],[-2,-65],[-14,-90],[-20,-118]],
 [[-2,0],[-25,6],[-50,-2],[-75,12],[-108,8]],
 [[1,-10],[14,-18],[32,-14],[60,-26],[100,-22]],
 [[0,30],[-6,55],[4,80],[0,112]]
];
function distTo(line,x,z){let best=1e9;for(let i=1;i<line.length;i++){const [ax,az]=line[i-1],[bx,bz]=line[i],dx=bx-ax,dz=bz-az,t=Math.min(1,Math.max(0,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz)));best=Math.min(best,Math.hypot(x-ax-dx*t,z-az-dz*t));}return best;}
const pathDist=(x,z)=>Math.min(...PATHS.map(p=>distTo(p,x,z)));

export function heightAt(x,z){
 let h=Math.sin(x*.045)*Math.cos(z*.038)*2.2+Math.sin((x+z)*.09)*.7+Math.cos(x*.021-z*.027)*1.6;
 h*=smooth(8,24,Math.hypot(x,z-10))*smooth(7,20,Math.hypot(x+13,z+15))*smooth(26,40,Math.hypot(x+45,z-41)); // flat at spawn, cabin and village
 const d=distTo(STREAM,x,z);
 h*=smooth(4,16,d);h-=(1-smooth(1.5,5,d))*1.1; // carve the stream bed
 const edge=Math.max(Math.abs(x),Math.abs(z));
 return h+smooth(LIMIT-2,SIZE/2,edge)*(26+Math.sin(x*.07)*7+Math.cos(z*.06)*7); // boundary mountains
}

const obstacles=new Map();
export function addObstacle(x,z,r){const k=Math.floor(x/8)+","+Math.floor(z/8);(obstacles.get(k)||obstacles.set(k,[]).get(k)).push({x,z,r});}
const boxes=[];
export function addBox(x1,z1,x2,z2){boxes.push([x1,z1,x2,z2]);}
export function collides(x,z){if(boxes.some(([a,b,c,d])=>x>a-.25&&x<c+.25&&z>b-.25&&z<d+.25))return true;const cx=Math.floor(x/8),cz=Math.floor(z/8);for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const o of obstacles.get((cx+i)+","+(cz+j))||[])if(Math.hypot(x-o.x,z-o.z)<o.r)return true;return false;}

export function buildTerrain(scene){
 const g=new THREE.PlaneGeometry(SIZE,SIZE,SEG,SEG);g.rotateX(-Math.PI/2);
 const p=g.attributes.position,colors=new Float32Array(p.count*3),dirt=new THREE.Color(0x8d7a5a),rock=new THREE.Color(0x5d625c),c=new THREE.Color();
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),z=p.getZ(i),h=heightAt(x,z);p.setY(i,h);
  c.setRGB(0,0,0);weights(x,z).forEach((w,k)=>{c.r+=grounds[k].r*w;c.g+=grounds[k].g*w;c.b+=grounds[k].b*w;});
  c.multiplyScalar(.92+.16*Math.abs(Math.sin(x*.31)*Math.sin(z*.27)));
  c.lerp(dirt,1-smooth(1,2.8,pathDist(x,z)));
  c.lerp(dirt,1-smooth(3,6,distTo(STREAM,x,z)));
  c.lerp(rock,smooth(5,14,h));
  c.toArray(colors,i*3);
 }
 g.setAttribute("color",new THREE.BufferAttribute(colors,3));g.computeVertexNormals();
 scene.add(new THREE.Mesh(g,new THREE.MeshLambertMaterial({vertexColors:true})));

 // Flat water; the carved bed gives it its banks.
 const curve=new THREE.CatmullRomCurve3(STREAM.map(([x,z])=>new THREE.Vector3(x,WATER,z))),pts=curve.getSpacedPoints(200),v=[],idx=[];
 pts.forEach((s,i)=>{const a=pts[Math.max(0,i-1)],b=pts[Math.min(200,i+1)],dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz);v.push(s.x-dz/l*5,WATER,s.z+dx/l*5,s.x+dz/l*5,WATER,s.z-dx/l*5);if(i<200){const n=i*2;idx.push(n,n+1,n+2,n+1,n+3,n+2);}});
 const w=new THREE.BufferGeometry();w.setAttribute("position",new THREE.Float32BufferAttribute(v,3));w.setIndex(idx);w.computeVertexNormals();
 scene.add(new THREE.Mesh(w,new THREE.MeshLambertMaterial({color:0x3f7f8c,transparent:true,opacity:.82,side:THREE.DoubleSide})));
}

// What grows where: [model, amount per 48 m cell]
const GROW={
 hollow:[["CommonTree_1",5],["CommonTree_3",4],["CommonTree_5",5],["Bush_Common",8],["Bush_Common_Flowers",4],["Grass_Common_Short",90],["Fern_1",10],["Rock_Medium_1",3],["Flower_3_Group",8]],
 pines:[["Pine_1",6],["Pine_2",6],["Pine_5",5],["Rock_Medium_3",5],["Rock_Medium_2",4],["Fern_1",14],["Grass_Common_Short",40],["Mushroom_Common",5]],
 twisted:[["TwistedTree_1",4],["TwistedTree_3",4],["Mushroom_Common",14],["Mushroom_Laetiporus",8],["Fern_1",18],["Plant_1_Big",10],["Grass_Wispy_Tall",30],["Rock_Medium_2",3]],
 marsh:[["DeadTree_1",4],["DeadTree_3",3],["Rock_Medium_1",4],["Rock_Medium_3",2],["Grass_Wispy_Tall",60],["Mushroom_Laetiporus",4]],
 meadow:[["CommonTree_3",2],["Flower_3_Group",30],["Flower_4_Group",30],["Grass_Common_Short",100],["Grass_Wispy_Tall",20],["Bush_Common_Flowers",6]]
};
const RADIUS={CommonTree:.7,Pine:.7,TwistedTree:1.3,DeadTree:.7,Rock_Medium_1:1,Rock_Medium_2:.8,Rock_Medium_3:1.4};
const cells=[];

// Turn a loaded model into flat parts that can be instanced, normalised to the target height.
function toParts(scene,height){
 scene.updateMatrixWorld(true);const box=new THREE.Box3().setFromObject(scene),s=height/(box.max.y-box.min.y);
 const fit=new THREE.Matrix4().makeScale(s,s,s).multiply(new THREE.Matrix4().makeTranslation(0,-box.min.y,0)),parts=[];
 scene.traverse(o=>{if(!o.isMesh)return;const m=o.material,geo=o.geometry.clone().applyMatrix4(fit.clone().multiply(o.matrixWorld));
  parts.push({geo,mat:new THREE.MeshLambertMaterial({map:m.map,color:m.color,vertexColors:m.vertexColors,alphaTest:m.alphaTest,side:m.alphaTest?THREE.DoubleSide:THREE.FrontSide})});});
 return parts;
}

export function plant(scene,models){
 const parts=Object.fromEntries(models.map(m=>[m.id,toParts(m.scene,m.height)]));
 const half=Math.ceil(LIMIT/CELL)*CELL,dummy=new THREE.Object3D();
 for(let cx=-half;cx<half;cx+=CELL)for(let cz=-half;cz<half;cz+=CELL){
  const group=new THREE.Group(),zone=zoneAt(cx+CELL/2,cz+CELL/2);
  for(const [id,count] of GROW[zone.id]){
   if(!parts[id])continue;const spots=[];
   for(let i=0;i<count;i++){
    const x=cx+rand(0,CELL),z=cz+rand(0,CELL),scale=rand(.8,1.2),rot=rand(0,6.28);
    const r=RADIUS[id]||RADIUS[id.split("_")[0]];
    if(Math.max(Math.abs(x),Math.abs(z))>LIMIT+8||distTo(STREAM,x,z)<5||pathDist(x,z)<(r?3.5:2))continue;
    if(Math.hypot(x+45,z-41)<26||Math.hypot(x+13,z+15)<8||Math.hypot(x,z-13)<7)continue;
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
export function drawMap(canvas,x,z,yaw,pois){
 const n=canvas.width,to=v=>(v+LIMIT)/(2*LIMIT)*n;
 if(!base){base=document.createElement("canvas");base.width=base.height=n;const b=base.getContext("2d");
  for(let i=0;i<n;i+=4)for(let j=0;j<n;j+=4){b.fillStyle="#"+grounds[ZONES.indexOf(zoneAt((i+2)/n*2*LIMIT-LIMIT,(j+2)/n*2*LIMIT-LIMIT))].getHexString();b.fillRect(i,j,4,4);}
  const line=(pts,c,w)=>{b.strokeStyle=c;b.lineWidth=w;b.beginPath();pts.forEach(([px,pz],i)=>b[i?"lineTo":"moveTo"](to(px),to(pz)));b.stroke();};
  PATHS.forEach(p=>line(p,"#c4ad84",2));line(STREAM,"#63b4c4",3);}
 const c=canvas.getContext("2d");c.drawImage(base,0,0);
 c.fillStyle="#f2e6a0";for(const p of pois){c.beginPath();c.arc(to(p.x),to(p.z),3,0,7);c.fill();}
 c.save();c.translate(to(x),to(z));c.rotate(-yaw);c.fillStyle="#fff";c.beginPath();c.moveTo(0,-8);c.lineTo(5,5);c.lineTo(-5,5);c.fill();c.restore();
}
