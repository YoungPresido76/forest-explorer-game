import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { ASSET_BASE_URL, MAP_MANIFEST_URL, CACHE_NAME } from "./config.js";
import { WATER, currentAt as current2, LIMIT, ZONES, heightAt, collides, addObstacle, zoneAt, buildTerrain, plant, cull } from "./world.js";
import { VILLAGE, buildVillage, simplify } from "./village.js";
import { time, createGrass, createRivers, createBridges, createAir, createFlags, riverLight, groundAt } from "./nature.js";
import { createStory, STONE_CHESTS } from "./story.js";
import { createCombat, HEROES as STATS, HAVEN, sheltered } from "./combat.js";
import { createUI } from "./ui.js";
import { createWaylight } from "./waylight.js";
import { createSky } from "./sky.js";
import { createWeather } from "./weather.js";
import { HOUSES } from "./village.js";
import { createFirstPerson } from "./firstperson.js";
import { createShop } from "./shop.js";
import { createSound } from "./sound.js";
import { createCarried } from "./carried.js";
import { createWild } from "./wild.js";
import { createGear, ITEMS } from "./gear.js";
import { createLandscape } from "./landscape.js";
import { createTimber } from "./timber.js";
import { TASKS, status, progress, takeTool ,expire, hooks} from "./tasks.js";
import { createAim } from "./aim.js";
import { createChat } from "./chat.js";
import { createOthers } from "./others.js";
import { LAKE, SPAWN } from "./realm.js";
import { VILLAGES, ORDER, TASKS_OF, villageAt, isOpen, current } from "./villages.js";
import { createWorks, HITS } from "./works.js";
import { CENTRES } from "./verdanne.js";
import { createMossy, FILL, TROUGH } from "./mossy.js";
import { hasRelic, takeRelic } from "./relics.js";
import { createLake } from "./lake.js";

const $=s=>document.querySelector(s), container=$("#game");
const THREE_CDN="https://cdn.jsdelivr.net/npm/three@0.170.0/";
const ENGINE_FILES=["build/three.module.js","examples/jsm/loaders/GLTFLoader.js","examples/jsm/utils/BufferGeometryUtils.js","examples/jsm/utils/SkeletonUtils.js"].map(p=>THREE_CDN+p);
const toast=(text,big)=>ui.toast(text,big);

const scene=new THREE.Scene();
scene.background=new THREE.Color(0xa9c6ad);
scene.fog=new THREE.Fog(0x9fc0ae,30,88);
const camera=new THREE.PerspectiveCamera(70,innerWidth/innerHeight,.1,200);
camera.position.set(0,1.7,13);
const renderer=new THREE.WebGLRenderer({antialias:false,powerPreference:"low-power"});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.25));renderer.setSize(innerWidth,innerHeight);
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
// Shadows intentionally disabled in this mobile prototype: they caused unstable floor artifacts on some devices.
renderer.shadowMap.enabled=false;
container.appendChild(renderer.domElement);

const hemi=new THREE.HemisphereLight(0xe4f2e4,0x536044,2.0);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xffedcf,1.7);sun.position.set(-35,55,25);scene.add(sun);

buildTerrain(scene);createRivers(scene);createBridges(scene);if(!LAKE)createFlags(scene);
const lake=LAKE?createLake(scene):null;
const horizon=createLandscape(scene);let talkBlend=0;
const grass=createGrass(scene),air=createAir(scene),sound=createSound(),carried=createCarried(scene);$("#soundBtn").textContent=sound.wanted?"On":"Off";
$("#soundBtn").addEventListener("click",()=>{$("#soundBtn").textContent=sound.toggle()?"On":"Off";});
let stepGap=0,lapse=0;

let village=null,action=null;
const waylight=createWaylight(scene),wild=createWild(scene,(ax,az,x,z)=>villageAt(x,z)===villageAt(ax,az));
const mossy=createMossy(scene);let shutAt=0;
const works=createWorks(scene);
// The task of one kind now being worked in the far villages.
const working=(...kinds)=>Object.keys(TASKS).find(id=>TASKS[id].village&&kinds.includes(TASKS[id].kind)&&status(story.state,id).state==="working");
const nodeKinds=["pick","chop","mine","light","mend","collect"];
const VERB={pick:["Pick","Picked."],chop:["Chop","Felled."],mine:["Mine","Broken out."],light:["Light","Lit."],mend:["Mend","Standing again."],collect:["Take","Recovered."]};
// Count one step of a task and say so.
function tally(id,key,text){if(!progress(story.state,id,key))return false;story.commit();toast(`${text} ${story.state[id].felled.length} of ${TASKS[id].need}.`,true);return true;}
const inReach=b=>isOpen(story.state,villageAt(b.x,b.z));
const story=createStory(scene,{toast,reveal:(item,gold)=>ui.reveal(item,gold),converse:(n,l,d)=>ui.converse(n,l,d),changed:()=>ui.refresh(),
 trade:(who,done)=>shop.open(who,done),context:()=>({hour:sky.state.hour,wet:weather.state.rain>.3,hurt:combat.health<.5})});
const shop=createShop({story,toast,consume:(use,item)=>{hands.drink();combat.heal(use==="eat"?.35:.1);toast(use==="eat"?`You eat the ${item.toLowerCase()}.`:"You drink the ale. Warmth spreads through you.");}});
const timber=LAKE?{standing:()=>[],next:()=>null,update(){}}:createTimber(scene);
const worked=id=>story.state[id]?.felled||[];
story.quarry=(id,x,z)=>{if(LAKE){const t=lake.next(id,x,z,worked(id));return t&&{x:t.x,z:t.z};}
 const far=TASKS[id]?.village&&TASKS[id];
 if(far){if(nodeKinds.includes(far.kind))return works.next(id,x,z,worked(id));
  if(far.kind==="carry"){const c=works.carries[id];return story.state[id]?.bucket?c.to:c.from;}
  if(far.kind==="hunt")return wild.prey(x,z,Infinity,b=>villageAt(b.x,b.z)===far.village);
  const foe=combat.foes.filter(f=>far.foes.includes(f.type)&&villageAt(f.x,f.z)===far.village).sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z))[0];return foe||null;}const t=id==="wood"?timber.next(x,z,worked(id)):id==="hunt"?wild.prey(x,z,Infinity,inReach):id==="harvest"?mossy.next(x,z,worked(id)):id==="water"?(story.state.water?.bucket?TROUGH:FILL):id==="wolves"?combat.foes.filter(f=>villageAt(f.x,f.z)==="hollow"&&f.x>25).sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z))[0]||{x:38,z:-36}:null;return t&&{x:t.x,z:t.z};};
const gear=createGear(scene,story);
const combat=createCombat(scene,{toast,reward:(g,dead,loot,foe)=>{story.kill(g,dead,loot);
 if(!LAKE&&foe.kind.loot==="Wolf Pelt"&&villageAt(foe.x,foe.z)==="hollow"&&status(story.state,"wolves").state==="working"&&progress(story.state,"wolves",Date.now()+Math.random())){story.commit();toast(`Wolf down. ${story.state.wolves.felled.length} of ${TASKS.wolves.need}.`,true);}
 const hunt=!LAKE&&working("kill");
 if(hunt&&TASKS[hunt].foes.includes(foe.type)&&villageAt(foe.x,foe.z)===TASKS[hunt].village)tally(hunt,Date.now()+Math.random(),`${TASKS[hunt].noun} down.`);
 // Kills count for the keep if made there, and the brute for the vault.
 if(!LAKE)return;const id=foe.kind===undefined?null:zoneAt(foe.x,foe.z).id==="keep"?"keep":zoneAt(foe.x,foe.z).id==="vault"?"vault":null;
 if(id&&status(story.state,id).state==="working"&&progress(story.state,id,Date.now()+Math.random())){story.commit();toast(`${TASKS[id].title}: ${story.state[id].felled.length} of ${TASKS[id].need}.`,true);}},damageBonus:()=>story.damageBonus(),guard:()=>story.guard()*(hooks.server?.shield()?0.5:1),onHit:(x,y,z,amount,mine)=>ui.damage(camera,x,y,z,amount,mine),
 // Players can fight anywhere except inside a building.
 rivals:()=>LAKE||indoors()||sheltered(player.x,player.z)?[]:chat.peers.filter(p=>p.uid&&!p.down&&!p.indoors&&!sheltered(p.x,p.z)&&inSight(p)),
 strikeRival:(id,spec)=>blow(id,spec),
 potions:()=>hooks.server?.stats()||{health:0,damage:0}});
const indoors=()=>!!village?.insideHouse(player.x,player.z);
// Blows between players are judged by Chillverse, never by either device.
let struckAt=0;
const heroKind=spec=>Object.keys(STATS).find(k=>STATS[k]===spec)||"rogue";
function blow(id,spec){
 const foe=chat.peers.find(p=>p.id===id),server=hooks.server;if(!foe?.uid||!server)return;
 struckAt=Date.now();chat.send("swing");
 server.strike(foe.uid,heroKind(spec),story.damageBonus()).then(hit=>{
  if(!hit)return;ui.damage(camera,foe.x,groundAt(foe.x,foe.z)+2,foe.z,hit.dealt,false);
  if(hit.slain)toast(`You struck down ${foe.name}.`,true);});
}
function wounded(hit){
 const from=chat.peers.find(p=>p.uid===hit.by),at=from||player;
 if(combat.struck(hit,{x:at.x,y:groundAt(at.x,at.z),z:at.z})&&hit.slain)toast(`${String(hit.name||"A player").slice(0,20)} struck you down.`,true);
}
hooks.server?.onHit(wounded);
// A faint ring marks the safe ground by the gate.
if(!LAKE){const rim=Array.from({length:64},(_,i)=>{const a=i/64*Math.PI*2,x=HAVEN.x+Math.sin(a)*HAVEN.r,z=HAVEN.z+Math.cos(a)*HAVEN.r;return new THREE.Vector3(x,groundAt(x,z)+.15,z);});
 scene.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(rim),new THREE.LineBasicMaterial({color:0x8fd0ff,transparent:true,opacity:.55})));}
// Tell the server where you stand while someone is near, and show safe ground and the shield.
const shieldChip=document.createElement("div");shieldChip.id="shieldChip";shieldChip.hidden=true;document.querySelector("#hud").append(shieldChip);
let onHaven=null,shieldUp=false;
function watch(region,kind){
 const server=hooks.server;if(!server)return;
 const haven=sheltered(player.x,player.z),left=server.shield();
 if(onHaven!==null&&haven!==onHaven)toast(haven?"Safe ground. Nothing can hurt you here.":"You have left safe ground.",true);onHaven=haven;
 shieldChip.hidden=!left;if(left)shieldChip.textContent=`Shield ${Math.floor(left/60000)}:${String(Math.floor(left/1000)%60).padStart(2,"0")}`;
 else if(shieldUp)toast("Your shield has worn off.",true);shieldUp=!!left;
 if(LAKE||!kind||!chat.peers.some(p=>Math.hypot(p.x-player.x,p.z-player.z)<40))return;
 // Just after striking, neither safe ground nor a doorway covers you.
 const safe=(haven||indoors()||combat.down)&&Date.now()-struckAt>10500;
 server.arena(region,kind,safe,story.worn().charm==="Wolf Charm");
}
function attack(){
 if(story.talking||!hero)return;
 getUp();
 
 const own=hero.def.kind||hero.def.id,kind=story.worn().weapon==="Own Weapon"?own:"rogue";
 const dir=combat.attack(kind,player,{facing:firstPerson?yaw+Math.PI:facing,strict:firstPerson});
 if(dir===null)return;facing=dir;
 const a=hero.actions.attack;if(a){hero.actions[hero.current]?.fadeOut(.08);a.reset();a.setLoop(THREE.LoopOnce);a.timeScale=a.getClip().duration/Math.min(.75,STATS[hero.def.kind||hero.def.id].cooldown);a.fadeIn(.08).play();hero.current="attack";}
}
// Eat or drink something from the satchel.
function consume(item="Healing Draught"){
 const it=ITEMS[item];
 if(combat.health>=1&&item==="Healing Draught")return toast("You are unhurt.");
 if(!story.use(item))return toast(`No ${item} in your satchel.`);
 combat.heal(it.heal);hands.drink();toast(it.use==="eat"?`You eat the ${item.toLowerCase()}.`:"You drink the draught.");
}
const drink=()=>consume();
$("#healBtn").addEventListener("click",drink);
const poi=LAKE?[]:[{name:"OLD WATCHER'S CABIN",x:-13,z:-15,description:"A quiet cabin at the edge of the forest. Someone was here recently."},
{name:"BRAMBLEWICK",x:-45,z:40,description:"Bramblewick. The hearths are cold, but the doors are unlocked."},
{name:"THE FROZEN CAIRN",x:-20,z:-122,description:"Stones stacked by hands long gone. The pines are silent here."},
{name:"HEART OF THE GROVE",x:-112,z:8,description:"The trees lean inward, as if listening."},
{name:"THE DROWNED MARKER",x:106,z:-22,description:"Something is carved into the stone, worn past reading."},
{name:"SUNFALL STONES",x:0,z:116,description:"Flowers circle an old resting place. It feels safe."}];
const stone=new THREE.MeshLambertMaterial({color:0x8b918a}),glow=new THREE.MeshBasicMaterial({color:0xbfe9a0});
for(const p of poi.slice(2)){const y=heightAt(p.x,p.z);const s=new THREE.Mesh(new THREE.BoxGeometry(1.2,3.6,.7),stone);s.position.set(p.x,y+1.6,p.z);s.rotation.y=.4;scene.add(s);const r=new THREE.Mesh(new THREE.OctahedronGeometry(.35),glow);r.position.set(p.x,y+4.2,p.z);scene.add(r);addObstacle(p.x,p.z,.9);}

const isTouch=matchMedia("(pointer: coarse)").matches;
// A touch laptop or a tablet with a mouse gets both kinds of control.
const hasTouch=matchMedia("(any-pointer: coarse)").matches;
$("#hint").textContent=isTouch?"":"Click to look and act · WASD move · Shift walk · Space jump · X crouch · E use · F attack · H heal · M codex";
$("#moveZone").hidden=!hasTouch;
let yaw=0,pitch=0;const keys={},joy={x:0,y:0};let lookPointer=null,lx=0,ly=0;
addEventListener("keydown",e=>{if(ui.open)return;keys[e.code]=true;if(e.code==="KeyE")explore();if(e.code==="KeyF")attack();if(e.code==="KeyV")toggleView();if(e.code==="KeyC")nextHero();if(e.code==="KeyX")setStance("crouch");if(e.code==="KeyH")drink();if(e.code==="Space"){e.preventDefault();jump();}});
addEventListener("keyup",e=>keys[e.code]=false);
let mouse=false;
renderer.domElement.addEventListener("click",()=>{if(mouse&&document.pointerLockElement!==renderer.domElement)renderer.domElement.requestPointerLock?.();});
// With the mouse captured, the on-screen buttons cannot be reached, so a click acts.
document.addEventListener("mousedown",e=>{if(e.button===0&&!ui.open&&document.pointerLockElement===renderer.domElement)act();});
document.addEventListener("mousemove",e=>{if(document.pointerLockElement===renderer.domElement){yaw-=e.movementX*.0022;pitch=THREE.MathUtils.clamp(pitch-e.movementY*.0022,-1.2,1.2);}});
renderer.domElement.addEventListener("pointerdown",e=>{mouse=e.pointerType==="mouse";if(document.pointerLockElement===renderer.domElement)return;lookPointer=e.pointerId;lx=e.clientX;ly=e.clientY;renderer.domElement.setPointerCapture(e.pointerId);});
renderer.domElement.addEventListener("pointermove",e=>{if(document.pointerLockElement===renderer.domElement||lookPointer!==e.pointerId)return;const dx=e.clientX-lx,dy=e.clientY-ly;lx=e.clientX;ly=e.clientY;yaw-=dx*.006;pitch=THREE.MathUtils.clamp(pitch-dy*.005,-1.2,1.2);});
renderer.domElement.addEventListener("pointerup",e=>{if(lookPointer===e.pointerId)lookPointer=null;});

// The stick appears wherever your thumb lands in the lower left.
const zone=$("#moveZone"),joystick=$("#joystick"),stick=$("#stick");let joyPointer=null,origin={x:0,y:0};
zone.addEventListener("pointerdown",e=>{if(joyPointer!==null)return;joyPointer=e.pointerId;zone.setPointerCapture(e.pointerId);const r=zone.getBoundingClientRect();origin={x:e.clientX,y:e.clientY};joystick.style.left=e.clientX-r.left-58+"px";joystick.style.bottom=r.bottom-e.clientY-58+"px";});
zone.addEventListener("pointermove",e=>{if(joyPointer===e.pointerId)moveStick(e);});
function moveStick(e){const dx0=e.clientX-origin.x,dy0=e.clientY-origin.y,max=40,len=Math.hypot(dx0,dy0),k=len>max?max/len:1,dx=dx0*k,dy=dy0*k;joy.x=dx/max;joy.y=dy/max;stick.style.transform=`translate(${dx}px,${dy}px)`;}
function resetStick(){joyPointer=null;joy.x=joy.y=0;stick.style.transform="translate(0,0)";joystick.style.left=joystick.style.bottom="";}
zone.addEventListener("pointerup",resetStick);zone.addEventListener("pointercancel",resetStick);
// One sigil button: attack, talk, open or look, whichever it shows.
function act(){const mode=$("#actBtn").dataset.mode;if(mode==="attack")attack();else explore();}
$("#actBtn").addEventListener("pointerdown",act);
$("#actBtn").addEventListener("keydown",e=>{if(e.code==="Enter")act();});
// Feeding the animals, and the carrot crate by their gate.
function choices(){
 const x=player.x,z=player.z,list=[...(village?.doorsAt(x,z)||[]),...story.options(x,z)];
 if(!LAKE&&Math.hypot(x+64.8,z-56.2)<2&&story.count("Carrot")<6)list.push({kind:"open",label:"Take",name:"Carrots",x:-64.8,y:groundAt(-64.8,56.2)+1.2,z:56.2,run:()=>{story.give("Carrot",3);toast("You take three carrots.");}});
 const axing=status(story.state,"wood").state==="working"&&timber.next(x,z,story.state.wood.felled);
 if(axing&&Math.hypot(x-axing.x,z-axing.z)<2.2)list.push({kind:"open",swing:true,label:"Chop",name:"Marked tree",x:axing.x,y:axing.y+2.4,z:axing.z,run:()=>{
  if(combat.ready<1)return;const tool=useTool("wood",axing);
  if(!timber.chop(axing,tool===TASKS.wood.own?2:3))return;if(progress(story.state,"wood",axing.id)){story.commit();toast(`Tree felled. ${story.state.wood.felled.length} of ${TASKS.wood.need}.`,true);}}});
 const hunting=status(story.state,"hunt").state==="working",reach=story.count(TASKS.hunt.own)?3.6:2.9,near=hunting?wild.deer.filter(d=>inReach(d)&&Math.hypot(x-d.x,z-d.z)<reach):[];
 for(const deer of near)list.push({kind:"open",swing:true,label:"Strike",name:"Deer",x:deer.x,y:deer.root.position.y+deer.kind.size+.3,z:deer.z,run:()=>{
  if(combat.ready<1)return;useTool("hunt",deer);
  if(!wild.strike(deer))return toast("Wounded. After it!");
  if(progress(story.state,"hunt",Date.now())){story.commit();toast(`Deer taken. ${story.state.hunt.felled.length} of ${TASKS.hunt.need}.`,true);}}});
 if(status(story.state,"harvest").state==="working")for(const p of mossy.plants)if(!worked("harvest").includes(p.id)&&Math.hypot(x-p.x,z-p.z)<2.2)
  list.push({kind:"open",label:"Pick",name:"Vegetables",x:p.x,y:p.y+1.3,z:p.z,run:()=>{if(progress(story.state,"harvest",p.id)){story.commit();toast(`Pulled. ${story.state.harvest.felled.length} of ${TASKS.harvest.need}.`,true);}}});
 if(status(story.state,"water").state==="working"){const run=story.state.water;
  if(!run.bucket&&Math.hypot(x-FILL.x,z-FILL.z)<3)list.push({kind:"open",label:"Fill",name:"Stream",x:FILL.x,y:groundAt(FILL.x,FILL.z)+1.4,z:FILL.z,run:()=>{sound.effect("water");run.bucket=true;story.commit();toast("Bucket full. Carry it to the inn's trough.",true);}});
  if(run.bucket&&Math.hypot(x-TROUGH.x,z-TROUGH.z)<2.6)list.push({kind:"open",label:"Pour",name:"Trough",x:TROUGH.x,y:groundAt(TROUGH.x,TROUGH.z)+1.4,z:TROUGH.z,run:()=>{sound.effect("water");run.bucket=false;if(progress(story.state,"water",Date.now())){story.commit();toast(`Poured. ${run.felled.length} of ${TASKS.water.need}.`,true);}}});}
 if(!LAKE)list.push(...farWork(x,z));
 const work=LAKE&&lakeWork(x,z);if(work)list.push(work);
 list.push(...wild.feedable(x,z,story.state.items,(food,id)=>{if(!food)return toast("Nothing to feed it. There are carrots by the paddock gate.");story.use(food);toast(`The ${id} takes the ${food.toLowerCase()} happily.`);}));
 list.push(...furniture(x,z),...(village?.windowsAt(x,z)||[]));
 const knock=story.knock(village?.knockAt(x,z));if(knock)list.push(knock);
 if(hidden&&Math.hypot(x-hidden.x,z-hidden.z)<2.4)list.push({kind:"open",label:"Search",name:"Something buried",x:hidden.x,y:hidden.y+.9,z:hidden.z,run:searchRelic});
 return list;
}
// What the far villages' tasks offer where you stand.
function farWork(x,z){
 const out=[],close=(o,r)=>Math.hypot(x-o.x,z-o.z)<r;
 const node=working(...nodeKinds);
 if(node){const task=TASKS[node],[verb,said]=VERB[task.kind],hits=HITS[task.kind];
  for(const n of works.left(node,worked(node)))if(close(n,2.4))out.push({kind:"open",swing:!!hits,label:verb,name:task.noun,x:n.x,y:n.y+(task.kind==="chop"?2.4:1.8),z:n.z,run:()=>{
   if(hits){if(combat.ready<1)return;sound.effect(task.kind);const tool=useTool(node,n);if(++n.hits<(tool===task.own?hits-1:hits))return;n.hits=0;}
   tally(node,n.id,said);}});}
 const carry=working("carry");
 if(carry){const task=TASKS[carry],run=story.state[carry],c=works.carries[carry],at=run.bucket?c.to:c.from;
  if(close(at,3))out.push({kind:"open",label:run.bucket?"Set down":"Take up",name:run.bucket?task.drop:task.noun,x:at.x,y:at.y+1.4,z:at.z,run:()=>{
   sound.effect("water");if(!run.bucket){run.bucket=true;story.commit();return toast(`Loaded. Take it to the ${task.drop.toLowerCase()}.`,true);}
   run.bucket=false;tally(carry,Date.now(),"Delivered.");}});}
 const hunt=working("hunt");
 if(hunt){const reach=story.count(TASKS.hunt.own)?3.6:2.9;
  for(const deer of wild.deer.filter(d=>villageAt(d.x,d.z)===TASKS[hunt].village&&close(d,reach)))out.push({kind:"open",swing:true,label:"Strike",name:"Deer",x:deer.x,y:deer.root.position.y+deer.kind.size+.3,z:deer.z,run:()=>{
   if(combat.ready<1)return;useTool(hunt,deer);if(!wild.strike(deer))return toast("Wounded. After it!");tally(hunt,Date.now(),"Deer taken.");}});}
 return out;
}
// The action button belongs to whatever the crosshair is on, and nothing else.
const spot=new THREE.Vector3();
function onScreen(x,y,z){spot.set(x,y,z).project(camera);return spot.z>1?null:[(spot.x+1)/2*innerWidth,(1-spot.y)/2*innerHeight];}
const inSight=o=>!village||village.sees(player.x,player.z,o.x,o.z);
function pointed(){
 const cx=innerWidth/2,cy=innerHeight*.45;let best=null,gap=70;
 for(const c of choices()){
  // Doors and windows are part of the wall itself.
  if(!["Door","Window","Paddock gate"].includes(c.name)&&c.label!=="Knock"&&!inSight(c))continue;
  const top=onScreen(c.x,c.y,c.z),foot=onScreen(c.x,c.lo??Math.min(groundAt(c.x,c.z),c.y-1),c.z);if(!top||!foot)continue;
  const dx=top[0]-foot[0],dy=top[1]-foot[1],k=Math.max(0,Math.min(1,((cx-foot[0])*dx+(cy-foot[1])*dy)/(dx*dx+dy*dy||1)));
  const g=Math.hypot(foot[0]+dx*k-cx,foot[1]+dy*k-cy);if(g<gap){gap=g;best=c;}
 }
 // Getting up needs no aim.
 if(!best&&resting)return {kind:"open",swing:true,label:"Stand",name:"",x:player.x,y:player.y+2,z:player.z,run:getUp};
 return best;
}
// A buried relic, found by looking. It shows only once the village's work is done.
const relicSpots={hollow:{x:-13,z:-19.5},pines:{x:-46,z:-104},marsh:{x:96,z:40},twisted:{x:-112,z:-52},meadow:{x:-50,z:128}};
const relic=new THREE.Mesh(new THREE.OctahedronGeometry(.13),new THREE.MeshBasicMaterial({color:0xffd98a,transparent:true,depthWrite:false}));scene.add(relic);
let hidden=null;
function updateRelic(t){
 const village=villageAt(player.x,player.z),spot=relicSpots[village],show=!LAKE&&hasRelic(story.state,village);
 hidden=show?{...spot,village,y:groundAt(spot.x,spot.z)}:null;
 relic.visible=show&&Math.hypot(player.x-spot.x,player.z-spot.z)<9;
 if(show){relic.position.set(spot.x,hidden.y+.25,spot.z);relic.rotation.y=t*2;relic.material.opacity=.45+.4*Math.sin(t*3);}
}
function searchRelic(){if(hooks.server)return hooks.server.dig(hidden.village);const found=takeRelic(story.state,hidden.village);story.commit();toast(found?"You unearth an old relic. (Test find: the real artifact comes with Chillverse.)":"Nothing but roots and soil.",true);}

// Fishing, mining and lighting at Glassmere.
let cast=null;
function lakeWork(x,z){
 for(const id of["arch","hall","court"]){
  if(status(story.state,id).state!=="working")continue;
  const node=lake.next(id,x,z,worked(id));if(!node)continue;
  // Fishing is done from the shore, so it reaches further.
  if(Math.hypot(x-node.x,z-node.z)>(id==="arch"?7:2.4))continue;
  const done=text=>{if(progress(story.state,id,node.id)){story.commit();toast(`${text} ${story.state[id].felled.length} of ${TASKS[id].need}.`,true);}};
  const at={kind:"open",swing:true,x:node.x,y:node.y+2,z:node.z};
  if(id==="court")return {...at,swing:false,label:"Light",name:"Brazier",run:()=>done("Brazier lit.")};
  if(id==="hall")return {...at,label:"Mine",name:"Crystal",run:()=>{if(combat.ready<1)return;const tool=useTool(id,node);if(++node.hits<(tool===TASKS.hall.own?2:3))return;node.hits=0;done("Crystal broken out.");}};
  const bite=cast&&cast.node===node&&performance.now()>cast.at;
  return {...at,label:bite?"Pull!":cast?"Wait":"Cast",name:bite?"A bite!":"Fishing water",run:()=>{
   const now=performance.now();
   if(!cast||cast.node!==node){const tool=useTool(id,node);cast={node,at:now+(tool===TASKS.arch.own?1500:3000)+Math.random()*3000};return toast("You cast your line.");}
   if(now<cast.at){cast=null;return toast("Too soon. The fish is gone.");}
   if(now>cast.at+2000){cast=null;return toast("Too late. It slipped away.");}
   cast=null;done("A fish!");}};
 }
 cast=null;return null;
}
// Take the task's tool in hand and swing it at the target.
function useTool(id,target){const tool=takeTool(story.state,id);story.commit();facing=Math.atan2(target.x-player.x,target.z-player.z);attack();return tool;}
function explore(){if(story.talking)return;if(action){if(action.kind!=="talk"&&!action.swing)hands.grab();return action.run();}const near=ui.nearPoi(player.x,player.z);toast(near?near.description:"Keep exploring. There are places to discover along the trail.",true);}

// The player is separate from the camera, so both views share one position and one controller.
// Everyone starts just outside Bramblewick's north gate, unless they have chosen their own spot.
const GATE=SPAWN||HAVEN,SPAWN_KEY="forest-spawn-"+(LAKE?"lake":"forest");
function ownSpawn(){try{const s=JSON.parse(localStorage.getItem(SPAWN_KEY));return Number.isFinite(s?.x)&&Number.isFinite(s?.z)?s:null;}catch{return null;}}
const spawnPoint=()=>ownSpawn()||GATE;
const player=new THREE.Vector3(spawnPoint().x,0,spawnPoint().z);
// Double tap the coordinates to set your spawn point here; on that same spot, to remove it.
let tapped=0;
$("#coords").addEventListener("pointerup",()=>{
 const now=performance.now();if(now-tapped>450){tapped=now;return;}tapped=0;
 if(combat.down)return;
 const mine=ownSpawn(),here=mine&&Math.round(mine.x)===Math.round(player.x)&&Math.round(mine.z)===Math.round(player.z);
 try{if(here){localStorage.removeItem(SPAWN_KEY);toast("Spawn point removed. You will return to the gate.",true);}
  else{localStorage.setItem(SPAWN_KEY,JSON.stringify({x:player.x,z:player.z}));toast(`Spawn point set at ${Math.round(player.x)}, ${Math.round(player.z)}.`,true);}}
 catch{toast("This browser cannot save a spawn point.");}
});
let lift=0,velY=0,facing=Math.PI,camDist=5.6;
const store={get(k){try{return localStorage.getItem(k);}catch{return null;}},set(k,v){try{localStorage.setItem(k,v);}catch{}}};
const sky=createSky(scene,{hemi,sun,preset:store.get("forest-time")||"flow"});
const weather=createWeather(scene,LAKE?[]:HOUSES,store.get("forest-weather")||"changing");
const SKIES={changing:"Changing",clear:"Clear",windy:"Windy",fog:"Mist",rain:"Rain"};
$("#weatherBtn").textContent=SKIES[weather.mode]||"Changing";
$("#weatherBtn").addEventListener("click",()=>{const keys=Object.keys(SKIES),next=keys[(keys.indexOf(weather.mode)+1)%keys.length];weather.mode=next;store.set("forest-weather",next);$("#weatherBtn").textContent=SKIES[next];});
const TIMES={flow:"Flowing",dawn:"Dawn",day:"Day",dusk:"Dusk",night:"Night"};
$("#timeBtn").textContent=TIMES[sky.mode];
$("#timeBtn").addEventListener("click",()=>{const keys=Object.keys(TIMES),next=keys[(keys.indexOf(sky.mode)+1)%keys.length];sky.mode=next;store.set("forest-time",next);$("#timeBtn").textContent=TIMES[next];sky.update(0,camera,player);renderer.render(scene,camera);});
let firstPerson=store.get("forest-view")==="first";
const avatar=new THREE.Group();scene.add(avatar);
const hands=createFirstPerson();
const heroes=new Map();let heroList=[],heroIndex=0,hero=null;

function setViewLabel(){$("#viewBtn").textContent=firstPerson?"First person":"Third person";}
// Stepping indoors looks through your own eyes; stepping out puts the view back.
let autoFirst=false,wasInside=false;
function doorway(inside){
 if(!!inside===wasInside)return;wasInside=!!inside;
 if(wasInside&&!firstPerson){firstPerson=autoFirst=true;pitch=0;facing=yaw+Math.PI;}
 else if(!wasInside&&autoFirst){firstPerson=autoFirst=false;pitch=0;}
 setViewLabel();
}
// Sitting on something.
let resting=null;
function sitOn(seat){stance="stand";resting={kind:"sit",seat};yaw=seat.face+Math.PI;facing=seat.face;pitch=-.1;}
function getUp(){resting=null;}
const LORE=["An old ledger: five villages, one road between them, and tolls long unpaid.","A traveller's note: the Duskgorge is not to be walked alone.","A faded map shows rivers running from the Oakhollow hills to the Mirefen.","Recipes, mostly. One stew is underlined twice."];
// What the furniture beside you offers.
function furniture(x,z){
 if(!village||resting)return [];const house=village.insideHouse(x,z),out=[];
 const taken=(o,r)=>story.people.some(p=>(p.sit>.5||p.asleep)&&Math.hypot(p.root.position.x-o.x,p.root.position.z-o.z)<r);
 const near=(list,reach,make,busy)=>{for(const o of list)if(Math.hypot(x-o.x,z-o.z)<reach&&village.insideHouse(o.x,o.z)===house&&!(busy&&taken(o,busy)))out.push(make(o));};
 const at=(o,label,name,run,up)=>({kind:"open",swing:true,label,name,x:o.x,y:groundAt(o.x,o.z)+up,z:o.z,run});
 near(village.seats,1.8,s=>at(s,"Sit",s.name,()=>sitOn(s),1.2),.6);
 near(village.reads,1.8,r=>at(r,"Read","Bookcase",()=>toast(LORE[Math.floor(Math.random()*LORE.length)],true),2));
 return out;
}
function toggleView(){autoFirst=false;firstPerson=!firstPerson;store.set("forest-view",firstPerson?"first":"third");if(firstPerson)facing=yaw+Math.PI;setViewLabel();}
// Standing or crouching. Jumping gets you up first.
let stance="stand";
function setStance(next){
 if(story.talking||combat.down||lift>0)return;if(resting)return getUp();stance=stance===next?"stand":next;
 $("#crouchBtn").setAttribute("aria-pressed",stance==="crouch");
}
function jump(){if(resting)return getUp();if(stance!=="stand")return setStance(stance);if(!story.talking&&!combat.down&&lift<=0)velY=7;}
$("#crouchBtn").addEventListener("pointerdown",()=>setStance("crouch"));
setViewLabel();
$("#jumpBtn").addEventListener("pointerdown",jump);

function buildHero(def){
 return loader.loadAsync(ASSET_BASE_URL+def.path).then(gltf=>{
  const root=gltf.scene;
  // Each file ships with every weapon attached; keep only this hero's loadout.
  const extras=[];root.traverse(o=>{if(/^(1H_|2H_|Knife|Throwable|Spellbook)|Shield$/.test(o.name)&&!def.show.includes(o.name))extras.push(o);});
  extras.forEach(o=>o.removeFromParent());
  root.traverse(o=>{if(o.isMesh)o.frustumCulled=false;});
  root.scale.setScalar(def.scale||.8);root.getObjectByName("Sword")?.scale.multiplyScalar(.8);
  const mixer=new THREE.AnimationMixer(root),actions={};
  for(const name of ["Idle","Walking_A","Running_A","Jump_Idle","Crouch","Crouch_Walk","Sit_Chair_Idle"]){const clip=THREE.AnimationClip.findByName(gltf.animations,name);if(clip)actions[name]=mixer.clipAction(clip);}
  const death=THREE.AnimationClip.findByName(gltf.animations,"Death_A");if(death){actions.Death_A=mixer.clipAction(death);actions.Death_A.setLoop(THREE.LoopOnce);actions.Death_A.clampWhenFinished=true;}
  const hit=THREE.AnimationClip.findByName(gltf.animations,STATS[def.id]?.clip)||THREE.AnimationClip.findByName(gltf.animations,def.attack);if(hit)actions.attack=mixer.clipAction(hit);
  actions.Idle?.play();
  return {def,root,mixer,actions,current:"Idle"};
 });
}
function loadHero(def){
 if(!heroes.has(def.id))heroes.set(def.id,buildHero(def).catch(e=>{heroes.delete(def.id);throw e;}));
 return heroes.get(def.id);
}
async function selectHero(i){
 heroIndex=i;const def=heroList[i];
 try{const h=await loadHero(def);if(heroIndex!==i)return;hero=h;avatar.clear();avatar.add(h.root);store.set("forest-hero",def.id);}
 catch(e){console.error(e);toast("Could not load "+def.name+". Choose it again to retry.");}
}
function nextHero(){if(heroList.length)selectHero((heroIndex+1)%heroList.length);}

function animateHero(name,dt){
 if(!hero)return;
 if(hero.current!==name&&hero.actions[name]){hero.actions[hero.current]?.fadeOut(.18);hero.actions[name].reset().fadeIn(.18).play();hero.current=name;}
 hero.mixer.update(dt);
}

// Caught inside after dark: a warning first, then you are shown the door.
let overstay=0;
function curfew(house,locked,dt){
 if(!house||!locked.includes(house.name)||story.talking){overstay=0;return;}
 if(!overstay)toast("It's late. You're asked to leave.",true);
 if((overstay+=dt)>12){const d=village.doorOf(house.name);player.set(d.x+(d.x-house.x)*.35,0,d.z+(d.z-house.z)*.35);overstay=0;toast("You are shown to the door.");}
}
function updatePlayer(dt){
 const f=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)-joy.y;
 const s=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+joy.x;
 const forward=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw)),right=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));
 const move=forward.clone().multiplyScalar(f).add(right.multiplyScalar(s));
 if(resting){if(move.length()>.3||combat.down)getUp();else move.set(0,0,0);}
 if(combat.down)stance="stand";if(story.talking||combat.down)move.set(0,0,0);if(move.lengthSq()>1)move.normalize();
 // A small joystick push (or Shift) walks, a full push runs.
 const amount=move.length(),moving=amount>.08,walking=keys.ShiftLeft||keys.ShiftRight||amount<.75;
 // A closed village cannot be entered, though nobody is ever trapped inside one.
 const shut=(x,z)=>{const to=villageAt(x,z);if(isOpen(story.state,to)||!isOpen(story.state,villageAt(player.x,player.z)))return false;
  if(performance.now()>shutAt){shutAt=performance.now()+4000;toast(`${VILLAGES[to]} is closed to you for now.`,true);}return true;};
 if(moving&&lift===0&&stance==="stand"&&(stepGap-=dt)<0){stepGap=walking?.5:.31;sound.effect(groundAt(player.x,player.z)<WATER-.05?"wade":"step");}
 if(moving){
  const step=move.clone().normalize().multiplyScalar(dt*(stance==="crouch"?1.6:walking?2.8:6.2));
  const nx=THREE.MathUtils.clamp(player.x+step.x,-LIMIT,LIMIT),nz=THREE.MathUtils.clamp(player.z+step.z,-LIMIT,LIMIT);
  // Axis-separated collision lets the player slide along object edges.
  if(!collides(nx,player.z,lift)&&!shut(nx,player.z)&&!village?.barred(nx,player.z,player.x,player.z)&&!wild.blocks(nx,player.z,player.x,player.z))player.x=nx;
  if(!collides(player.x,nz,lift)&&!shut(player.x,nz)&&!village?.barred(player.x,nz,player.x,player.z)&&!wild.blocks(player.x,nz,player.x,player.z))player.z=nz;
 }
 // Stand in a river and it carries you slowly downstream.
 const flow=lift<.05&&!combat.down&&!resting&&groundAt(player.x,player.z)<WATER-.05&&current2(player.x,player.z);
 if(flow){const nx=THREE.MathUtils.clamp(player.x+flow[0]*dt*.55,-LIMIT,LIMIT),nz=THREE.MathUtils.clamp(player.z+flow[1]*dt*.55,-LIMIT,LIMIT);
  if(!collides(nx,nz)&&!shut(nx,nz)){player.x=nx;player.z=nz;}
 }
 velY-=20*dt;lift=Math.max(0,lift+velY*dt);if(lift===0)velY=0;
 player.y=groundAt(player.x,player.z)+lift;

 if(moving||firstPerson){
  const target=firstPerson?yaw+Math.PI:Math.atan2(move.x,move.z);
  facing+=Math.atan2(Math.sin(target-facing),Math.cos(target-facing))*Math.min(1,dt*14);
 }
 if(firstPerson)facing=yaw+Math.PI;
 doorway(village?.insideHouse(player.x,player.z));
 // In first person the body sits a little behind your eyes, so you look down on your own legs.
 avatar.position.copy(player);avatar.rotation.y=facing;avatar.visible=true;
 if(firstPerson){avatar.position.x+=Math.sin(yaw)*.22;avatar.position.z+=Math.cos(yaw)*.22;}
 const tall=hands.eye(hero);hands.restore();
 const chest=hero?.root.getObjectByName("spine_01")||hero?.root.getObjectByName("spine");chest?.scale.setScalar(1);
 const eye=stance==="crouch"?tall-.62:tall;
 avatar.rotation.order="YXZ";avatar.rotation.x=0;
 const seat=resting?.kind==="sit"?resting.seat:null;
 if(seat){avatar.position.set(seat.x,player.y,seat.z);avatar.rotation.y=seat.face;}
 animateHero(seat?(hero?.actions.Sit_Chair_Idle?"Sit_Chair_Idle":"Crouch"):combat.down?"Death_A":combat.swinging?"attack":lift>0?"Jump_Idle":stance==="crouch"?(moving?"Crouch_Walk":"Crouch"):!moving?"Idle":walking?"Walking_A":"Running_A",dt);
 if(seat){
  // Settle the hips onto the seat.
  const hips=hero?.root.getObjectByName("pelvis")||hero?.root.getObjectByName("hips");
  if(hips){avatar.updateMatrixWorld(true);const off=hips.getWorldPosition(new THREE.Vector3()).sub(avatar.position);avatar.position.set(seat.x-off.x,seat.y+.13-off.y,seat.z-off.z);}
 }

 camera.rotation.order="YXZ";
 const inside=village?.insideHouse(player.x,player.z);
 village?.update(player.x,player.z,dt,inside,firstPerson,story.people);
 if(firstPerson){camera.position.set(player.x,player.y+eye,player.z);if(seat)camera.position.set(seat.x,seat.y+.8,seat.z);camera.rotation.set(pitch,yaw,0);}
 else{
  // Indoors the camera looks down from above the walls.
  const look=inside?Math.max(-1.35,Math.min(-1.15,pitch-1.15)):Math.max(-1,Math.min(.35,pitch-.22))-Math.max(0,5.6-camDist)*.2;
  const dir=new THREE.Vector3(-Math.sin(yaw)*Math.cos(look),Math.sin(look),-Math.cos(yaw)*Math.cos(look));
  const pivot=new THREE.Vector3(player.x,player.y+(inside?1.4:2)-(stance==="crouch"?.6:0),player.z);
  let want=inside?5.5:5.6;
  // Outdoors, stop the camera short of house walls.
  if(!inside&&village)for(let d=.4;d<=want;d+=.2){const x=pivot.x-dir.x*d,z=pivot.z-dir.z*d;if(pivot.y-dir.y*d<6&&village.houses.some(h=>x>h.box.min.x-.4&&x<h.box.max.x+.4&&z>h.box.min.z-.4&&z<h.box.max.z+.4)){want=Math.max(1.8,d-.3);break;}}
  camDist=want<camDist&&!inside?want:camDist+(want-camDist)*Math.min(1,dt*6);
  camera.position.copy(pivot).addScaledVector(dir,-camDist);camera.position.y=Math.max(heightAt(camera.position.x,camera.position.z)+.6,camera.position.y);
  camera.rotation.set(look,yaw,0);
 }
 const kind=hero?.def.kind||hero?.def.id;
 const worn=story.worn();
 hands.pose({lying:false,armed:!!worn.weapon,lantern:worn.hand==="Lantern",hero,kind,camera,player,yaw:firstPerson?yaw:facing+Math.PI,first:firstPerson,swinging:combat.swinging,duration:Math.min(.7,STATS[kind]?.cooldown||.7),moving,down:combat.down,dt});
 gear.update(hero,player,combat.down,{first:firstPerson,camera});
 const load=story.state.water?.bucket?"water":Object.keys(TASKS).find(id=>TASKS[id].village&&story.state[id]?.bucket);
 carried(load?(load==="m_peat"?"peat":"bucket"):null,hero,{first:firstPerson,camera,yaw:facing});
 if(seat&&firstPerson){if(chest)chest.scale.setScalar(.001);else avatar.visible=false;}
 // While someone speaks, the camera steps in to face them.
 const who=story.speaker;talkBlend=who?Math.min(1,talkBlend+dt*2.2):0;
 if(who){
  let dx=player.x-who.x,dz=player.z-who.z;const d=Math.hypot(dx,dz)||1;dx/=d;dz/=d;
  // Stay closer indoors so the camera does not end up behind a wall.
  const y=who.root.position.y,face=who.root.scale.y>1?1.62:1,house=village?.insideHouse(who.x,who.z),r=house?2.3:2.7,k=talkBlend*talkBlend*(3-2*talkBlend);
  const from=camera.position.clone(),turnFrom=camera.quaternion.clone();
  camera.position.set(who.x+dx*r+dz*.45,y+face+.45,who.z+dz*r-dx*.45);
  if(house){const {min,max}=house.box,c=THREE.MathUtils.clamp;camera.position.x=c(camera.position.x,min.x+.55,max.x-.55);camera.position.z=c(camera.position.z,min.z+.55,max.z-.55);}
  camera.lookAt(who.x,y+face-.12,who.z);
  camera.position.lerpVectors(from,camera.position.clone(),k);camera.quaternion.slerpQuaternions(turnFrom,camera.quaternion.clone(),k);
  avatar.visible=false;
 }
 $(".center-reticle").style.display=firstPerson&&!who?"block":"none";
 weather.update(dt,player,sky.state);sky.update(dt,camera,player,weather.state);horizon(camera,sky.state.haze,sky.state.night);riverLight.value=sky.state.daylight;
 cull(player.x,player.z);
 time.value+=dt;
 const locked=story.locked(sky.state.hour);if(village){village.locked=locked;curfew(village.insideHouse(player.x,player.z),locked,dt);}
 wild.update(dt,player,time.value,{hour:sky.state.hour,sneaking:stance!=="stand"});
 story.update(player,dt,sky.state.hour,{swinging:combat.swinging,locked,wet:weather.state.rain>.3});timber.update(dt,story.state.wood?.felled||[]);lake?.update(time.value,worked);mossy.update(story.state);
 if((lapse-=dt)<0){lapse=1;const lost=expire(story.state);if(lost){story.commit();toast(`Task failed: ${TASKS[lost].title}. The sand ran out.`,true);}}
 works.update(story.state,player.x,player.z);updateRelic(time.value);
 if(combat.update(dt,player,hero?.def.kind||hero?.def.id,stance!=="stand").respawn){getUp();const home=spawnPoint();player.set(home.x,0,home.z);yaw=0;facing=Math.PI;toast("You are back. Nothing can hurt you for 5 seconds.",true);story.fall();}
 camera.updateMatrixWorld();action=pointed();
 ui.update(dt,{player,yaw,camera,action,inside,time:time.value});
 aim.update(player,action);
 waylight(dt,player,ui.goal,ui.waylight);
 grass(player,dt);air(player,sky.state.night);sound.update(player,dt,weather.state,sky.state.night,!!village?.insideHouse(player.x,player.z));
}

async function getManifest(){const r=await fetch(MAP_MANIFEST_URL,{cache:"no-store"});if(!r.ok)throw new Error("Could not load asset manifest. Check config.js and the asset repository.");return r.json();}
const loader=new GLTFLoader();let manifest=null;
async function loadForest(){try{manifest=await getManifest();// The grown heroes replace the first three; anyone who had picked one gets their successor.
 heroList=(manifest.characters||[]).filter(h=>h.kind);if(heroList.length){const saved=store.get("forest-hero");selectHero(Math.max(0,heroList.findIndex(h=>h.id===saved||h.kind===saved)));}
 $("#veilText").textContent="Growing the forest…";
 const models=await Promise.all(manifest.models.map(async item=>({id:item.id,height:item.targetHeight,scene:(await loader.loadAsync(ASSET_BASE_URL+item.path)).scene})));
 plant(scene,models);
 $("#veilText").textContent="Raising the villages…";
 const kit=Object.fromEntries(await Promise.all((manifest.village||[]).map(async item=>[item.id,simplify((await loader.loadAsync(ASSET_BASE_URL+item.path)).scene)])));
 if(!LAKE){village=buildVillage(scene,kit,heightAt);for(const c of village.chests)story.addChest(kit.Chest_Wood,c.matrix,c.id);}
 (LAKE?[]:STONE_CHESTS).forEach(([x,z],i)=>story.addChest(kit.Chest_Wood,new THREE.Matrix4().makeRotationY(i*1.7).setPosition(x,heightAt(x,z),z),"stone-"+i));
 const villagers=Object.fromEntries((manifest.villagers||[]).map(v=>[v.id,v]));
 await story.addPeople(async id=>{const gltf=await loader.loadAsync(ASSET_BASE_URL+villagers[id].path);gltf.scene.userData.scale=villagers[id].scale;return gltf;});
 const beastPaths=Object.fromEntries((manifest.animals||[]).map(v=>[v.id,v.path]));
 await wild.load(async id=>beastPaths[id]&&loader.loadAsync(ASSET_BASE_URL+beastPaths[id]));
 const foePaths=Object.fromEntries((manifest.enemies||[]).map(v=>["enemy:"+v.id,v.path]));
 await combat.load(p=>loader.loadAsync(ASSET_BASE_URL+foePaths[p]));
 }catch(e){console.error(e);toast(e.message||"The world could not load. Check your connection and reopen the game.");}
 document.body.classList.remove("loading");}
const ui=createUI({story,combat,poi,onUse:consume,onView:toggleView,
 peers:()=>chat.peers,
 heroes:{list:()=>heroList,current:()=>hero?.def.id},
 onHero:id=>selectHero(heroList.findIndex(h=>h.id===id))});
const chat=createChat({onSwing:id=>others.swing(id),toast:t=>ui.toast(t),onWaymark:(x,z)=>{ui.waymark(x,z);ui.toast(`Trail set to ${Math.round(x)}, ${Math.round(z)}.`);}});
const others=createOthers({scene,heroList:()=>heroList,build:buildHero,groundAt,peers:()=>chat.peers});
// Everything the crosshair can pick out.
function targets(){
 const list=story.people.map(p=>({name:p.name,x:p.x,y:p.root.position.y+1.2,z:p.z}));
 list.push(...others.targets());
 for(const c of story.chests)if(!c.open)list.push({name:"Chest",x:c.x,y:c.y+.5,z:c.z});
 if(status(story.state,"wood").state==="working")for(const t of timber.standing(story.state.wood.felled))list.push({name:"Marked tree",x:t.x,y:t.y+1.5,z:t.z});
  if(status(story.state,"harvest").state==="working")for(const p of mossy.plants)if(!worked("harvest").includes(p.id))list.push({name:"Vegetables",x:p.x,y:p.y+.5,z:p.z});
  if(lake)for(const id of["arch","hall","court"])if(status(story.state,id).state==="working")for(const n of lake.standing(id,worked(id)))list.push({name:{arch:"Fishing water",hall:"Crystal",court:"Brazier"}[id],x:n.x,y:n.y+1,z:n.z});
 const node=!LAKE&&working(...nodeKinds);if(node)for(const n of works.left(node,worked(node)))list.push({name:TASKS[node].noun,x:n.x,y:n.y+1,z:n.z});
 for(const b of wild.deer.filter(inReach))list.push({name:"Deer",x:b.x,y:b.root.position.y+b.kind.size*.6,z:b.z});
 return list.filter(inSight);
}
// In reach it is used; further off, the trail leads you to it.
const aim=createAim({camera,list:targets,use:t=>{
 if(story.talking)return;
 ui.waymark(t.x,t.z);ui.toast(`${t.name} is out of reach. Trail set.`);}});
if(LAKE)document.querySelector(".wards").hidden=true;
loadForest();

$("#startDownload").addEventListener("click",async()=>{const btn=$("#startDownload"),bar=$("#progressBar");btn.disabled=true;try{const m=manifest||await getManifest(),paths=new Set(["manifest.json"]);for(const item of [...m.models,...(m.village||[]),...(m.characters||[]).filter(h=>h.kind),...(m.villagers||[]),...(m.enemies||[]),...(m.animals||[]),...(m.weapons||[])])for(const p of item.files)paths.add(p);const list=[...[...paths].map(p=>ASSET_BASE_URL+p),...ENGINE_FILES],cache=await caches.open(CACHE_NAME);let n=0;for(const p of list){const r=await fetch(p);if(!r.ok)throw Error("Download failed: "+p);await cache.put(p,r.clone());n++;const pct=Math.round(n/list.length*100);bar.style.width=pct+"%";$("#progressPercent").textContent=pct+"%";$("#progressLabel").textContent=`${n} of ${list.length} files`;}$("#downloadStatus").textContent="The Wilds has been saved in this browser." ;$("#progressLabel").textContent="Map ready for offline use";btn.textContent="Downloaded";toast("Map downloaded for offline use.");}catch(e){console.error(e);$("#progressLabel").textContent="Download interrupted";toast(e.message);btn.disabled=false;}});
// Inside Chillverse there is a way back, and the app keeps its own service worker.
if(location.pathname.includes("/exploration-3d/")){const back=document.createElement("a");back.href="/exploration";back.textContent="\u2039 Chillverse";back.style.cssText="position:fixed;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom,0px) + 8px);white-space:nowrap;z-index:30;padding:6px 12px;border-radius:999px;background:rgba(0,0,0,.6);color:#fff;font:600 12px 'Fira Sans',sans-serif;text-decoration:none";document.body.append(back);}
else if("serviceWorker"in navigator)addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(console.warn));

const clock=new THREE.Clock();function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.05);
 // The world holds still while the codex is open.
 const region=villageAt(player.x,player.z);chat.update(player.x,player.z,{id:region,label:VILLAGES[region]||zoneAt(player.x,player.z).name},hero?.def.id,{d:combat.down?1:0,h:indoors()?1:0});others.update(dt);watch(region,hero?.def.kind||hero?.def.id);
 if(ui.open)return;updatePlayer(dt);renderer.render(scene,camera);}animate();
addEventListener("resize",()=>{renderer.setPixelRatio(Math.min(devicePixelRatio,1.25));camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
