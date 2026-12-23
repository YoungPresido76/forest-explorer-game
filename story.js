// Villagers, chests, the first quest and the saved satchel.
import * as THREE from "three";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import { addObstacle, addBox } from "./world.js";
import { groundAt } from "./nature.js";

const $=s=>document.querySelector(s);
const KEY="forest-save";
function load(){const blank={gold:0,items:[],chests:[],seen:[],stage:0,bounty:0,kills:0};try{return {...blank,...JSON.parse(localStorage.getItem(KEY))};}catch{return blank;}}
const save=load();
const store=()=>{try{localStorage.setItem(KEY,JSON.stringify(save));}catch{}};

const STONES=[{id:"pines",name:"Frostpine",x:-20,z:-122},{id:"grove",name:"Grove",x:-112,z:8},{id:"marsh",name:"Marsh",x:106,z:-22},{id:"meadow",name:"Sunfall",x:0,z:116}];
const PEOPLE=[
 {model:"Mage",name:"Elder Maren",x:-43,z:50,show:[],talk:()=>{
  if(save.stage===0)return {lines:["A traveller. Good. Few walk the trails now.","Four old stones ward this valley: north in the pines, west in the grove, east in the marsh and south in the meadow.","Visit each one and tell me they still stand."],done:()=>{save.stage=save.seen.length===4?2:1;}};
  if(save.stage===1)return {lines:[`You have seen ${save.seen.length} of the four stones. The trails and your map will lead you.`]};
  if(save.stage===2)return {lines:["All four still stand? Then there is time yet.","Take this. You have earned it, and Hollowmere will remember."],done:()=>{save.stage=3;save.gold+=100;save.items.push("Warden's Token");}};
  return {lines:["The stones hold, for now. Rest while you can."]};}},
 {model:"Barbarian",name:"Borin the Smith",x:-56.5,z:44,show:[],talk:()=>{
  if(save.bounty===0)return {lines:["Forge has been cold since the iron stopped coming.","The dead walk in Ashen Marsh, east over the bridge. Put five of them down and I'll make it worth your while."],done:()=>{save.bounty=1;save.kills=0;}};
  if(save.bounty===1&&save.kills<5)return {lines:[`${save.kills} of five. Keep your feet moving when they raise those blades.`]};
  if(save.bounty===1)return {lines:["Five! Here's your coin, and a whetstone. Your blows will bite harder now."],done:()=>{save.bounty=2;save.gold+=80;save.items.push("Borin's Whetstone");}};
  return {lines:["Keep that edge sharp."]};}},
 {model:"Rogue_Hooded",name:"Ilsa the Innkeeper",x:-42.5,z:32,show:[],talk:()=>({lines:["Welcome to the Hollow Inn. No ale, I'm afraid, but the roof is sound.","They say something was left beside each of the old stones."]})},
 {model:"Rogue",name:"Tam",x:-48.4,z:44,show:[],talk:()=>({lines:["The bridges are the dry way over the rivers.","At dusk the grove turns purple. I don't go there then."]})}
];
const LOOT=["Healing Draught","Old Silver Ring","Iron Key","Wolf Charm","Faded Map Scrap","Moonstone","Hunter's Knife"];

export function createStory(scene,toast){
 const people=[],chests=[];let dialogue=null;

 function hud(){
  $("#satchel").textContent=`◆ ${save.gold} GOLD · ${save.items.length} ITEMS`;
  const hunt=save.bounty===1?`\nSkeletons: ${Math.min(save.kills,5)} / 5${save.kills>=5?" · see Borin":""}`:"";
  $("#quest").textContent=(save.stage===0?"Speak with Elder Maren in Hollowmere":save.stage===1?`The four stones: ${save.seen.length} / 4\nLeft: ${STONES.filter(s=>!save.seen.includes(s.id)).map(s=>s.name).join(", ")}`:save.stage===2?"Return to Elder Maren":"The stones stand watch")+hunt;
 }
 function show(){const {name,lines,i}=dialogue;$("#dialogueName").textContent=name;$("#dialogueText").textContent=lines[i];$("#dialogueNext").textContent=i<lines.length-1?"NEXT":"CLOSE";$("#dialogue").classList.add("open");}
 function next(){if(!dialogue)return;if(++dialogue.i<dialogue.lines.length)return show();dialogue.done?.();dialogue=null;$("#dialogue").classList.remove("open");store();hud();}
 $("#dialogueNext").addEventListener("click",next);
 $("#satchel").addEventListener("click",()=>toast(save.items.length?save.items.join(" · "):"Your satchel is empty."));
 hud();

 function addChest(model,matrix,id){
  const root=clone(model);matrix.decompose(root.position,root.quaternion,root.scale);scene.add(root);
  const lid=root.getObjectByName("Chest_Top"),open=save.chests.includes(id);
  const box=new THREE.Box3().setFromObject(root);addBox(box.min.x+.1,box.min.z+.1,box.max.x-.1,box.max.z-.1);
  chests.push({id,lid,shut:lid?.rotation.x??0,open,x:root.position.x,z:root.position.z});
  if(open&&lid)lid.rotation.x-=1.9;
 }

 return {
  get talking(){return !!dialogue;},
  addChest,
  kill(gold){save.gold+=gold;save.kills++;const drop=Math.random()<.3;if(drop)save.items.push("Healing Draught");store();hud();toast(`+${gold} gold${drop?" · Healing Draught":""}`);},
  use(item){const i=save.items.indexOf(item);if(i<0)return false;save.items.splice(i,1);store();hud();return true;},
  fall(){save.gold=Math.floor(save.gold*.9);store();hud();},
  damageBonus:()=>save.items.includes("Borin's Whetstone")?1.25:1,
  async addPeople(loadModel){
   await Promise.all(PEOPLE.map(async def=>{
    const gltf=await loadModel(def.model),root=gltf.scene,gear=[];
    root.traverse(o=>{if(/^(1H_|2H_|Knife|Throwable|Spellbook|Mug)|Shield$/.test(o.name))gear.push(o);if(o.isMesh)o.frustumCulled=false;});
    gear.forEach(o=>o.removeFromParent());root.scale.setScalar(.8);
    root.position.set(def.x,groundAt(def.x,def.z),def.z);scene.add(root);addObstacle(def.x,def.z,.6);
    const mixer=new THREE.AnimationMixer(root),idle=THREE.AnimationClip.findByName(gltf.animations,"Idle");if(idle)mixer.clipAction(idle).play();
    people.push({...def,root,mixer});
   }));
  },
  // What the action button would do here.
  target(x,z){
   const near=(list,r)=>list.find(o=>Math.hypot(x-o.x,z-o.z)<r);
   const person=near(people,2.8);if(person)return {label:"TALK",run:()=>{dialogue={name:person.name,i:0,...person.talk()};show();}};
   const chest=near(chests.filter(c=>!c.open),2.3);
   if(chest)return {label:"OPEN",run:()=>{chest.open=true;const gold=10+Math.floor(Math.random()*25),item=LOOT[save.chests.length%LOOT.length];save.chests.push(chest.id);save.gold+=gold;save.items.push(item);store();hud();toast(`Found ${gold} gold and a ${item}.`);}};
   return null;
  },
  update(player,dt){
   for(const p of people){const d=Math.hypot(player.x-p.x,player.z-p.z);p.root.visible=d<60;if(!p.root.visible)continue;
    const want=d<6?Math.atan2(player.x-p.x,player.z-p.z):0;p.root.rotation.y+=Math.atan2(Math.sin(want-p.root.rotation.y),Math.cos(want-p.root.rotation.y))*Math.min(1,dt*5);p.mixer.update(dt);}
   for(const c of chests)if(c.open&&c.lid&&c.lid.rotation.x>c.shut-1.9)c.lid.rotation.x=Math.max(c.shut-1.9,c.lid.rotation.x-dt*4);
   for(const s of STONES)if(!save.seen.includes(s.id)&&Math.hypot(player.x-s.x,player.z-s.z)<6){save.seen.push(s.id);if(save.stage===1&&save.seen.length===4)save.stage=2;store();hud();toast(`${s.name} stone found (${save.seen.length}/4).`);}
  }
 };
}
export const STONE_CHESTS=[[-23,-119],[-109,12],[103,-19],[4,113]];
