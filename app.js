import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { ASSET_BASE_URL, MAP_MANIFEST_URL, CACHE_NAME } from "./config.js";

const $=s=>document.querySelector(s), container=$("#game");
let toastTimer;
function toast(s){$("#toast").textContent=s;$("#toast").classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>$("#toast").classList.remove("show"),2600);}

const scene=new THREE.Scene();
scene.background=new THREE.Color(0xa9c6ad);
scene.fog=new THREE.Fog(0xa9c6ad,42,112);
const camera=new THREE.PerspectiveCamera(70,innerWidth/innerHeight,.1,180);
camera.position.set(0,1.7,13);
const renderer=new THREE.WebGLRenderer({antialias:false,powerPreference:"low-power"});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.25));renderer.setSize(innerWidth,innerHeight);
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
// Shadows intentionally disabled in this mobile prototype: they caused unstable floor artifacts on some devices.
renderer.shadowMap.enabled=false;
container.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xe4f2e4,0x536044,2.0));
const sun=new THREE.DirectionalLight(0xffedcf,1.7);sun.position.set(-35,55,25);scene.add(sun);

// One continuous ground surface: no overlapping terrain patches or coplanar decals.
const groundMat=new THREE.MeshStandardMaterial({color:0x617d4c,roughness:1});
const ground=new THREE.Mesh(new THREE.PlaneGeometry(125,125),groundMat);
ground.rotation.x=-Math.PI/2;ground.position.y=-.06;scene.add(ground);

// Flat ribbon mesh follows a path in X/Z; unlike a tube it cannot form a raised wall.
function makeRibbon(points,width,material,y=.005){
 const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(p[0],0,p[1])));
 const samples=curve.getPoints(100),verts=[],indices=[];
 for(let i=0;i<samples.length;i++){
  const prev=samples[Math.max(0,i-1)],next=samples[Math.min(samples.length-1,i+1)];
  const dx=next.x-prev.x,dz=next.z-prev.z,len=Math.hypot(dx,dz)||1;
  const ox=(dz/len)*width/2,oz=(-dx/len)*width/2;
  verts.push(samples[i].x+ox,y,samples[i].z+oz,samples[i].x-ox,y,samples[i].z-oz);
  if(i<samples.length-1){const a=i*2;indices.push(a,a+1,a+2,a+1,a+3,a+2);}
 }
 const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(verts,3));g.setIndex(indices);g.computeVertexNormals();
 const mesh=new THREE.Mesh(g,material);mesh.frustumCulled=false;scene.add(mesh);return mesh;
}
makeRibbon([[0,22],[2,12],[-2,3],[1,-7],[8,-17],[13,-29]],2.8,new THREE.MeshStandardMaterial({color:0x9b8967,roughness:1,side:THREE.DoubleSide}),-.025);
// Flat stream ribbon with no tube geometry or raised sidewalls.
makeRibbon([[18,27],[14,15],[19,5],[15,-8],[21,-20],[17,-34]],2.6,new THREE.MeshStandardMaterial({color:0x55999a,roughness:.3,metalness:.05,side:THREE.DoubleSide}),.012);

// Distant low-poly hills.
for(let i=0;i<18;i++){const a=i/18*Math.PI*2,r=65+Math.random()*8;const h=new THREE.Mesh(new THREE.ConeGeometry(10+Math.random()*8,15+Math.random()*13,7),new THREE.MeshStandardMaterial({color:i%2?0x536e50:0x657b55,roughness:1}));h.position.set(Math.cos(a)*r,5,Math.sin(a)*r);h.scale.z=.8;scene.add(h);}

// Cabin landmark and its collision footprint.
const cabin=new THREE.Group();
const body=new THREE.Mesh(new THREE.BoxGeometry(5,3.2,4),new THREE.MeshStandardMaterial({color:0x76583e,roughness:1}));body.position.y=1.6;cabin.add(body);
const roof=new THREE.Mesh(new THREE.ConeGeometry(3.8,2.4,4),new THREE.MeshStandardMaterial({color:0x403b31,roughness:1}));roof.rotation.y=Math.PI/4;roof.position.y=4.2;cabin.add(roof);
const door=new THREE.Mesh(new THREE.BoxGeometry(.9,1.8,.12),new THREE.MeshStandardMaterial({color:0x33271d}));door.position.set(0,.9,2.06);cabin.add(door);
cabin.position.set(-13,0,-15);scene.add(cabin);

const poi=[{name:"OLD WATCHER'S CABIN",x:-13,z:-15,description:"A quiet cabin at the edge of the forest. Someone was here recently."},{name:"THE BLUE STREAM",x:17,z:4,description:"Clear water winds between the trees. The forest feels alive here."},{name:"SUNLIT CLEARING",x:-5,z:27,description:"A warm patch of sunlight breaks through the canopy."}];
for(const p of poi){const m=new THREE.Mesh(new THREE.CylinderGeometry(.28,.28,.08,12),new THREE.MeshBasicMaterial({color:0xd8edaa}));m.position.set(p.x,.015,p.z);scene.add(m);}

// Circular collision volumes; player is kept outside the radius.
const obstacles=[{x:-13,z:-15,r:3.7}];
function collides(x,z){return obstacles.some(o=>Math.hypot(x-o.x,z-o.z)<o.r);}

const isTouch=matchMedia("(pointer: coarse)").matches;
$("#hint").textContent=isTouch?"Joystick to move · Drag to look · Explore nearby places":"WASD to move · Mouse to look · E to explore";
$("#mobileControls").style.display=isTouch?"block":"none";
let yaw=0,pitch=0;const keys={},joy={x:0,y:0};let lookPointer=null,lx=0,ly=0;
addEventListener("keydown",e=>{keys[e.code]=true;if(e.code==="KeyE")explore();});
addEventListener("keyup",e=>keys[e.code]=false);
renderer.domElement.addEventListener("click",()=>{if(!isTouch&&document.pointerLockElement!==renderer.domElement)renderer.domElement.requestPointerLock?.();});
document.addEventListener("mousemove",e=>{if(document.pointerLockElement===renderer.domElement){yaw-=e.movementX*.0022;pitch=THREE.MathUtils.clamp(pitch-e.movementY*.0022,-1.2,1.2);}});
renderer.domElement.addEventListener("pointerdown",e=>{if(!isTouch)return;lookPointer=e.pointerId;lx=e.clientX;ly=e.clientY;renderer.domElement.setPointerCapture(e.pointerId);});
renderer.domElement.addEventListener("pointermove",e=>{if(!isTouch||lookPointer!==e.pointerId)return;const dx=e.clientX-lx,dy=e.clientY-ly;lx=e.clientX;ly=e.clientY;yaw-=dx*.006;pitch=THREE.MathUtils.clamp(pitch-dy*.005,-1.2,1.2);});
renderer.domElement.addEventListener("pointerup",e=>{if(lookPointer===e.pointerId)lookPointer=null;});

const joystick=$("#joystick"),stick=$("#stick");let joyPointer=null;
joystick.addEventListener("pointerdown",e=>{joyPointer=e.pointerId;joystick.setPointerCapture(e.pointerId);moveStick(e);});
joystick.addEventListener("pointermove",e=>{if(joyPointer===e.pointerId)moveStick(e);});
function moveStick(e){const r=joystick.getBoundingClientRect(),dx0=e.clientX-r.left-r.width/2,dy0=e.clientY-r.top-r.height/2,max=37,len=Math.hypot(dx0,dy0),k=len>max?max/len:1,dx=dx0*k,dy=dy0*k;joy.x=dx/max;joy.y=dy/max;stick.style.transform=`translate(${dx}px,${dy}px)`;}
function resetStick(){joyPointer=null;joy.x=joy.y=0;stick.style.transform="translate(0,0)";}
joystick.addEventListener("pointerup",resetStick);joystick.addEventListener("pointercancel",resetStick);
$("#exploreBtn").addEventListener("click",explore);
function explore(){let near=null,d=Infinity;for(const p of poi){const n=Math.hypot(camera.position.x-p.x,camera.position.z-p.z);if(n<d){d=n;near=p;}}toast(near&&d<7?near.description:"Keep exploring. There are places to discover along the trail.");}

function updatePlayer(dt){
 const f=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)-joy.y;
 const s=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+joy.x;
 const forward=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw)),right=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));
 const move=forward.multiplyScalar(f).add(right.multiplyScalar(s));if(move.lengthSq()>1)move.normalize();
 const step=move.multiplyScalar(dt*6.2),nx=THREE.MathUtils.clamp(camera.position.x+step.x,-57,57),nz=THREE.MathUtils.clamp(camera.position.z+step.z,-57,57);
 // Axis-separated collision lets the player slide along object edges.
 if(!collides(nx,camera.position.z))camera.position.x=nx;
 if(!collides(camera.position.x,nz))camera.position.z=nz;
 camera.position.y=1.7;camera.rotation.order="YXZ";camera.rotation.y=yaw;camera.rotation.x=pitch;
 $("#coordinates").textContent=`X ${Math.round(camera.position.x).toString().padStart(3,"0")} · Z ${Math.round(camera.position.z).toString().padStart(3,"0")}`;
 let nearest=Infinity;for(const p of poi)nearest=Math.min(nearest,Math.hypot(camera.position.x-p.x,camera.position.z-p.z));
 $("#locationName").textContent=nearest<7?"POINT OF INTEREST":"THE GREENHOLLOW";
}

async function getManifest(){const r=await fetch(MAP_MANIFEST_URL,{cache:"no-store"});if(!r.ok)throw new Error("Could not load asset manifest. Check config.js and the asset repository.");return r.json();}
const loader=new GLTFLoader();let manifest=null;
function fitModel(root,height){const b=new THREE.Box3().setFromObject(root),size=new THREE.Vector3();b.getSize(size);if(size.y>0)root.scale.setScalar(height/size.y);const b2=new THREE.Box3().setFromObject(root);root.position.y-=b2.min.y;root.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;if(o.material)o.material.side=THREE.DoubleSide;}});}
async function loadForest(){try{manifest=await getManifest();const models={};for(const item of manifest.models){const gltf=await loader.loadAsync(ASSET_BASE_URL+item.path);const model=gltf.scene;fitModel(model,item.targetHeight);(models[item.kind]??=[]).push(model);}
 const rand=(a,b)=>a+Math.random()*(b-a);
 function scatter(kind,count,range){const arr=models[kind]||[];if(!arr.length)return;for(let i=0;i<count;i++){let x,z,tries=0;do{x=rand(-range,range);z=rand(-range,range);tries++;}while(tries<30&&(Math.abs(x-z*.18)<3||(Math.abs(x)<5&&Math.abs(z)<15)||Math.hypot(x+13,z+15)<7));
 const obj=arr[i%arr.length].clone(true);obj.position.set(x,0,z);obj.rotation.y=rand(0,Math.PI*2);obj.scale.multiplyScalar(kind==="tree"?rand(.82,1.2):rand(.75,1.25));scene.add(obj);
 // Tree and rock trunks/bodies get conservative circular collision.
 if(kind==="tree")obstacles.push({x,z,r:.85});else if(kind==="rock")obstacles.push({x,z,r:.7});
 }}
 scatter("tree",48,48);scatter("bush",32,45);scatter("rock",28,49);scatter("grass",55,42);toast("Forest loaded. Enjoy exploring!");
 }catch(e){console.error(e);toast(e.message||"Forest assets could not load.");}}
loadForest();

$("#downloadBtn").addEventListener("click",()=>$("#downloadPanel").classList.add("open"));
$("#closePanel").addEventListener("click",()=>$("#downloadPanel").classList.remove("open"));
$("#startDownload").addEventListener("click",async()=>{const btn=$("#startDownload"),bar=$("#progressBar");btn.disabled=true;try{const m=manifest||await getManifest(),paths=new Set(["manifest.json"]);for(const item of m.models)for(const p of item.files)paths.add(p);const list=[...paths],cache=await caches.open(CACHE_NAME);let n=0;for(const p of list){const r=await fetch(ASSET_BASE_URL+p);if(!r.ok)throw Error("Download failed: "+p);await cache.put(ASSET_BASE_URL+p,r.clone());n++;const pct=Math.round(n/list.length*100);bar.style.width=pct+"%";$("#progressPercent").textContent=pct+"%";$("#progressLabel").textContent=`${n} of ${list.length} files`;}$("#downloadStatus").textContent="Forest Expedition has been saved in this browser." ;$("#progressLabel").textContent="Map ready for offline use";btn.textContent="DOWNLOADED";toast("Map downloaded for offline use.");}catch(e){console.error(e);$("#progressLabel").textContent="Download interrupted";toast(e.message);btn.disabled=false;}});
if("serviceWorker"in navigator)addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(console.warn));

const clock=new THREE.Clock();function animate(){requestAnimationFrame(animate);updatePlayer(Math.min(clock.getDelta(),.05));renderer.render(scene,camera);}animate();
addEventListener("resize",()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
