// The far view and the forest floor: snow peaks on the horizon, fallen logs and stumps.
import * as THREE from "three";
import { heightAt, addObstacle } from "./world.js";
import { LAKE } from "./realm.js";

// A ring of peaks that travels with the camera, so the mountains always stay far away.
function peaks(scene){
 let r=57;const rnd=()=>(r=(r*16807)%2147483647)/2147483647;
 const pos=[],kind=[];
 for(const [radius,low,high,count,layer] of [[140,16,44,22,0],[128,6,19,30,1]])for(let i=0;i<count;i++){
  const a=(i+rnd()*.6)/count*Math.PI*2,h=low+rnd()*(high-low),w=(Math.PI*2/count)*(1.1+rnd()*.5),sides=5;
  const at=(da,rad,y)=>[Math.cos(a+da)*rad,y,Math.sin(a+da)*rad];
  const tip=at((rnd()-.5)*w*.4,radius,h),ring=[...Array(sides+1).keys()].map(k=>{const da=(k/sides-.5)*w*2,edge=k===0||k===sides;return at(da,radius-(edge?0:6+rnd()*5),edge?-8:-8+rnd()*h*.18);});
  for(let k=0;k<sides;k++){
   // Split each face so the snow line is ragged.
   const mid=p=>p.map((v,j)=>v+(tip[j]-v)*(.56+rnd()*.12));const m1=mid(ring[k]),m2=mid(ring[k+1]),tone=rnd();
   const tri=(p,q,s,snow)=>{pos.push(...p,...q,...s);for(let n=0;n<3;n++)kind.push(snow,tone,layer);};
   tri(ring[k],ring[k+1],m2,0);tri(ring[k],m2,m1,0);tri(m1,m2,tip,layer?0:1);
  }
 }
 const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));g.setAttribute("kind",new THREE.Float32BufferAttribute(kind,3));
 const u={haze:{value:new THREE.Color()},night:{value:0}};
 const mesh=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:u,side:THREE.DoubleSide,
  vertexShader:`attribute vec3 kind;varying vec3 k,p;void main(){k=kind;p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform vec3 haze;uniform float night;varying vec3 k,p;
  void main(){
   vec3 rock=k.z>.5?vec3(.045,.11,.085):vec3(.12,.14,.2);
   vec3 col=mix(rock,vec3(.82,.86,.93),k.x)*(.75+.45*k.y);
   col*=1.-.95*night;
   // Distance haze, thickest at the foot.
   float h=mix(k.z>.5?.42:.55,.97,1.-smoothstep(-2.,14.,p.y));
   gl_FragColor=vec4(mix(col,haze,h),1.);
   #include <colorspace_fragment>
  }`}));
 // Drawn straight after the sky and before the world, so everything near covers it.
 mesh.renderOrder=-9;mesh.frustumCulled=false;mesh.material.depthWrite=false;scene.add(mesh);
 return (camera,haze,night)=>{mesh.position.set(camera.position.x,0,camera.position.z);u.haze.value.copy(haze);u.night.value=night;};
}

function fallenWood(scene){
 const bark=new THREE.MeshLambertMaterial({color:0x5a3d29,flatShading:true}),ring=new THREE.MeshLambertMaterial({color:0xc49a68});
 const log=new THREE.CylinderGeometry(.34,.4,1,9),stump=new THREE.CylinderGeometry(.42,.56,.55,9);
 const add=(geo,x,z,y)=>{const m=new THREE.Mesh(geo,[bark,ring,ring]);m.position.set(x,heightAt(x,z)+y,z);scene.add(m);return m;};
 // [x, z, heading, length]
 for(const [x,z,a,len] of [[-6,6,.7,3.4],[9,-9,2.2,2.8],[-19,-18,1.2,3],[-7,-22,.2,3.6],[-30,12,2.6,3],[8,46,.9,2.6],[-58,8,1.7,3.2],[-24,-64,.4,3.8],[-72,30,2,3],[44,-4,1.1,2.8]]){
  const m=add(log,x,z,.3);m.scale.y=len;m.rotation.order="YXZ";m.rotation.set(Math.PI/2,a,0);
  for(let s=-len/2+.4;s<len/2;s+=.6)addObstacle(x+Math.sin(a)*s,z+Math.cos(a)*s,.4);
 }
 for(const [x,z] of [[-17,-10],[-8.5,-19],[-18.5,-21],[-3,8],[14,-4],[-26,20],[-9,40],[6,-30],[-64,28],[-33,-40],[22,60]]){add(stump,x,z,.22);addObstacle(x,z,.55);}
 // A stack of split logs beside the Watcher's Cabin.
 for(const [dx,y] of [[0,.2],[.42,.2],[.84,.2],[.21,.56],[.63,.56],[.42,.92]]){const m=add(new THREE.CylinderGeometry(.21,.21,1.5,8),-17.4+dx,-15.6,y);m.rotation.x=Math.PI/2;}
 addObstacle(-17,-15.6,.9);
}

export function createLandscape(scene){if(!LAKE)fallenWood(scene);return peaks(scene);}
