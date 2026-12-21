import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { ASSET_BASE_URL, MAP_MANIFEST_URL, CACHE_NAME } from "./config.js";

const container = document.querySelector("#game");
const toastEl = document.querySelector("#toast");
const downloadPanel = document.querySelector("#downloadPanel");
const progressBar = document.querySelector("#progressBar");
const progressLabel = document.querySelector("#progressLabel");
const progressPercent = document.querySelector("#progressPercent");
const startDownload = document.querySelector("#startDownload");
let toastTimer;
function toast(message){toastEl.textContent=message;toastEl.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>toastEl.classList.remove("show"),2600);}

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9dbda2);
scene.fog = new THREE.FogExp2(0xa8bca3,0.012);
const camera = new THREE.PerspectiveCamera(72,innerWidth/innerHeight,.1,220);
camera.position.set(0,1.7,13);
const renderer = new THREE.WebGLRenderer({antialias:false,powerPreference:"low-power"});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.15;
container.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xd9edff,0x536044,2.0));
const sun=new THREE.DirectionalLight(0xffedcf,2.2);
sun.position.set(-35,55,25);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
sun.shadow.camera.left=-55;sun.shadow.camera.right=55;sun.shadow.camera.top=55;sun.shadow.camera.bottom=-55;
scene.add(sun);

const ground=new THREE.Mesh(new THREE.PlaneGeometry(125,125),new THREE.MeshStandardMaterial({color:0x526d43,roughness:1}));
ground.rotation.x=-Math.PI/2;ground.position.y=-.08;ground.receiveShadow=true;scene.add(ground);

// Gentle terrain variation using low-poly patches.
for(let i=0;i<95;i++){
  const x=(Math.random()-.5)*112,z=(Math.random()-.5)*112;
  if(Math.abs(x)<5&&Math.abs(z)<18)continue;
  const patch=new THREE.Mesh(new THREE.CircleGeometry(1+Math.random()*3,7),new THREE.MeshStandardMaterial({color:[0x60794a,0x718453,0x49653f,0x7a8856][i%4],roughness:1}));
  patch.rotation.x=-Math.PI/2;patch.position.set(x,.005,z);patch.scale.set(1+Math.random()*2,1+Math.random()*2,1);scene.add(patch);
}

// Winding dirt trail.
const trailCurve=new THREE.CatmullRomCurve3([
 new THREE.Vector3(0,.035,22),new THREE.Vector3(2,.035,12),new THREE.Vector3(-2,.035,3),
 new THREE.Vector3(1,.035,-7),new THREE.Vector3(8,.035,-17),new THREE.Vector3(13,.035,-29)
]);
const trail=new THREE.Mesh(new THREE.TubeGeometry(trailCurve,90,1.45,7,false),new THREE.MeshStandardMaterial({color:0x9b8967,roughness:1}));
scene.add(trail);

// Small stream on the eastern side.
const streamCurve=new THREE.CatmullRomCurve3([
 new THREE.Vector3(18,.12,27),new THREE.Vector3(14,.12,15),new THREE.Vector3(19,.12,5),
 new THREE.Vector3(15,.12,-8),new THREE.Vector3(21,.12,-20),new THREE.Vector3(17,.12,-34)
]);
const stream=new THREE.Mesh(new THREE.TubeGeometry(streamCurve,80,1.35,10,false),new THREE.MeshStandardMaterial({color:0x4e9a9b,roughness:.25,metalness:.05,transparent:true,opacity:.86}));
scene.add(stream);

// Distant hills.
for(let i=0;i<18;i++){
 const a=i/18*Math.PI*2,r=65+Math.random()*8;
 const hill=new THREE.Mesh(new THREE.ConeGeometry(10+Math.random()*8,15+Math.random()*13,7),new THREE.MeshStandardMaterial({color:i%2?0x536e50:0x657b55,roughness:1}));
 hill.position.set(Math.cos(a)*r,5,Math.sin(a)*r);hill.scale.z=.8;scene.add(hill);
}

// A tiny cabin landmark built from simple geometry.
const cabin=new THREE.Group();
const cabinBody=new THREE.Mesh(new THREE.BoxGeometry(5,3.2,4),new THREE.MeshStandardMaterial({color:0x76583e,roughness:1}));
cabinBody.position.y=1.6;cabin.add(cabinBody);
const roof=new THREE.Mesh(new THREE.ConeGeometry(3.8,2.4,4),new THREE.MeshStandardMaterial({color:0x403b31,roughness:1}));
roof.rotation.y=Math.PI/4;roof.position.y=4.2;cabin.add(roof);
const door=new THREE.Mesh(new THREE.BoxGeometry(.9,1.8,.12),new THREE.MeshStandardMaterial({color:0x33271d}));
door.position.set(0,.9,2.06);cabin.add(door);
cabin.position.set(-13,0,-15);scene.add(cabin);

const poi=[
 {name:"OLD WATCHER'S CABIN",x:-13,z:-15,description:"A quiet cabin at the edge of the forest. Someone was here recently."},
 {name:"THE BLUE STREAM",x:17,z:4,description:"Clear water winds between the trees. The forest feels alive here."},
 {name:"SUNLIT CLEARING",x:-5,z:27,description:"A warm patch of sunlight breaks through the canopy."}
];
for(const p of poi){const m=new THREE.Mesh(new THREE.CylinderGeometry(.28,.28,.08,12),new THREE.MeshBasicMaterial({color:0xd8edaa}));m.position.set(p.x,.12,p.z);scene.add(m);p.marker=m;}

let yaw=0,pitch=0;
const keys={};
let joy={x:0,y:0};
let lookPointer=null,lastLookX=0,lastLookY=0;
let activePoi=null;
const isTouch=matchMedia("(pointer: coarse)").matches;
document.querySelector("#hint").textContent=isTouch?"Use the joystick to move · Drag to look · Explore nearby places":"WASD to move · Mouse to look · E to explore";
document.querySelector("#mobileControls").style.display=isTouch?"block":"none";

addEventListener("keydown",e=>{keys[e.code]=true;if(e.code==="KeyE")explore();});
addEventListener("keyup",e=>keys[e.code]=false);
renderer.domElement.addEventListener("click",()=>{if(!isTouch&&document.pointerLockElement!==renderer.domElement)renderer.domElement.requestPointerLock?.();});
document.addEventListener("mousemove",e=>{if(document.pointerLockElement===renderer.domElement){yaw-=e.movementX*.0022;pitch-=e.movementY*.0022;pitch=THREE.MathUtils.clamp(pitch,-1.25,1.25);}});
renderer.domElement.addEventListener("pointerdown",e=>{if(!isTouch)return;lookPointer=e.pointerId;lastLookX=e.clientX;lastLookY=e.clientY;renderer.domElement.setPointerCapture(e.pointerId);});
renderer.domElement.addEventListener("pointermove",e=>{if(!isTouch||lookPointer!==e.pointerId)return;const dx=e.clientX-lastLookX,dy=e.clientY-lastLookY;lastLookX=e.clientX;lastLookY=e.clientY;yaw-=dx*.006;pitch-=dy*.005;pitch=THREE.MathUtils.clamp(pitch,-1.2,1.2);});
renderer.domElement.addEventListener("pointerup",e=>{if(lookPointer===e.pointerId)lookPointer=null;});

const joystick=document.querySelector("#joystick"),stick=document.querySelector("#stick");
let joyPointer=null;
joystick.addEventListener("pointerdown",e=>{joyPointer=e.pointerId;joystick.setPointerCapture(e.pointerId);moveStick(e);});
joystick.addEventListener("pointermove",e=>{if(joyPointer===e.pointerId)moveStick(e);});
function moveStick(e){const r=joystick.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let dx=e.clientX-cx,dy=e.clientY-cy;const max=37,len=Math.hypot(dx,dy);if(len>max){dx=dx/len*max;dy=dy/len*max;}joy.x=dx/max;joy.y=dy/max;stick.style.transform=`translate(${dx}px,${dy}px)`;}
function resetStick(){joyPointer=null;joy={x:0,y:0};stick.style.transform="translate(0,0)";}
joystick.addEventListener("pointerup",resetStick);joystick.addEventListener("pointercancel",resetStick);
document.querySelector("#exploreBtn").addEventListener("click",explore);

function explore(){
 let nearest=null,dist=Infinity;
 for(const p of poi){const d=Math.hypot(camera.position.x-p.x,camera.position.z-p.z);if(d<dist){dist=d;nearest=p;}}
 if(nearest&&dist<7)toast(nearest.description);else toast("Keep exploring. There are places to discover along the trail.");
}
function updatePlayer(dt){
 const forward=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)-joy.y;
 const side=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+joy.x;
 const dir=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw));
 const right=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));
 const move=dir.multiplyScalar(forward).add(right.multiplyScalar(side));
 if(move.lengthSq()>1)move.normalize();
 camera.position.addScaledVector(move,dt*6.2);
 camera.position.x=THREE.MathUtils.clamp(camera.position.x,-53,53);
 camera.position.z=THREE.MathUtils.clamp(camera.position.z,-53,53);
 camera.rotation.order="YXZ";camera.rotation.y=yaw;camera.rotation.x=pitch;
 document.querySelector("#coordinates").textContent=`X ${Math.round(camera.position.x).toString().padStart(3,"0")} · Z ${Math.round(camera.position.z).toString().padStart(3,"0")}`;
 let nearest=Infinity;for(const p of poi){const d=Math.hypot(camera.position.x-p.x,camera.position.z-p.z);nearest=Math.min(nearest,d);}
 document.querySelector("#locationName").textContent=nearest<7?"POINT OF INTEREST":"THE GREENHOLLOW";
}

let manifest=null,loadedModels=[];
const loader=new GLTFLoader();
async function getManifest(){
 const response=await fetch(MAP_MANIFEST_URL,{cache:"no-store"});
 if(!response.ok)throw new Error("Could not load asset manifest. Check the asset repository URL in config.js.");
 return response.json();
}
function fitModel(root,targetHeight){
 const box=new THREE.Box3().setFromObject(root),size=new THREE.Vector3();box.getSize(size);
 if(size.y>0){const s=targetHeight/size.y;root.scale.setScalar(s);}
 const b=new THREE.Box3().setFromObject(root);root.position.y-=b.min.y;
 root.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;if(o.material){o.material.side=THREE.DoubleSide;}}});
}
async function loadForest(){
 try{
  manifest=await getManifest();
  const models={};
  for(const item of manifest.models){
   const url=ASSET_BASE_URL+item.path;
   const gltf=await loader.loadAsync(url);
   const model=gltf.scene;fitModel(model,item.targetHeight);models[item.kind]=models[item.kind]||[];models[item.kind].push(model);
  }
  const rand=(min,max)=>min+Math.random()*(max-min);
  function scatter(kind,count,range,avoidPath=true){
   const arr=models[kind]||[];if(!arr.length)return;
   for(let i=0;i<count;i++){
    let x,z,tries=0;
    do{x=rand(-range,range);z=rand(-range,range);tries++;}while(tries<20&&((avoidPath&&Math.abs(x-(z*.18))<3)|| (Math.abs(x)<5&&Math.abs(z)<15)));
    const obj=arr[i%arr.length].clone(true);obj.position.set(x,0,z);obj.rotation.y=rand(0,Math.PI*2);
    const s=kind==="tree"?rand(.82,1.2):rand(.75,1.25);obj.scale.multiplyScalar(s);scene.add(obj);
   }
  }
  scatter("tree",48,48);scatter("bush",32,45);scatter("rock",28,49);scatter("grass",55,42);
  toast("Forest assets loaded. Enjoy exploring!");
 }catch(err){console.error(err);toast(err.message||"Asset loading failed.");}
}
loadForest();

const clock=new THREE.Clock();
function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.05);updatePlayer(dt);renderer.render(scene,camera);}
animate();
addEventListener("resize",()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});

// Map download: cache every file listed by the asset manifest for offline use.
document.querySelector("#downloadBtn").addEventListener("click",()=>downloadPanel.classList.add("open"));
document.querySelector("#closePanel").addEventListener("click",()=>downloadPanel.classList.remove("open"));
startDownload.addEventListener("click",async()=>{
 startDownload.disabled=true;progressLabel.textContent="Preparing download…";
 try{
  const m=manifest||await getManifest();
  const paths=new Set(["manifest.json"]);
  for(const model of m.models)for(const file of model.files)paths.add(file);
  const list=[...paths],cache=await caches.open(CACHE_NAME);let done=0;
  for(const path of list){
   const url=ASSET_BASE_URL+path;
   const response=await fetch(url,{mode:"cors"});
   if(!response.ok)throw new Error("Download failed: "+path);
   await cache.put(url,response.clone());done++;
   const pct=Math.round(done/list.length*100);progressBar.style.width=pct+"%";progressPercent.textContent=pct+"%";progressLabel.textContent=`${done} of ${list.length} files`;
  }
  progressLabel.textContent="Map ready for offline use";document.querySelector("#downloadStatus").textContent="Forest Expedition has been saved to this browser.";startDownload.textContent="DOWNLOADED";toast("Map downloaded for offline use.");
 }catch(err){console.error(err);progressLabel.textContent="Download interrupted";toast(err.message||"Could not download map.");startDownload.disabled=false;}
});
if("serviceWorker" in navigator){addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(console.warn));}
