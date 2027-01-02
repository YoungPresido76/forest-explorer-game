// Villagers, chests, the first quest and the saved satchel.
import * as THREE from "three";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import { addBox, movers } from "./world.js";
import { createRoutines } from "./villagers.js";
import { groundAt } from "./nature.js";
import { draw, CHATTER, REACT, DOOR } from "./lines.js";
import { TALKS, open } from "./talks.js";
import { PERSONAS, band, answer } from "./personas.js";
import { GOODS } from "./shop.js";
import { LAKE } from "./realm.js";
import { ITEMS } from "./gear.js";
import { isNight } from "./villagers.js";

import { MOSSY, VILLAGES, ORDER, TASKS_OF, cleared, current } from "./villages.js";
import { FAR_PEOPLE, CENTRES } from "./verdanne.js";
import { connect } from "./server.js";
import { TASKS, restLeft, taskOf, status, talk as taskTalk, objective } from "./tasks.js";
const KEY="forest-save";
function load(){const blank={gold:0,items:[],chests:[],seen:[],stage:0,bounty:0,kills:0,stock:{},day:0,hour:.36,equip:{},asked:{},standing:{},said:{}};try{return {...blank,...JSON.parse(localStorage.getItem(KEY))};}catch{return blank;}}
const save=load();
// The first village replaced the early test tasks: start them afresh once.
if(!save.village1){delete save.wood;delete save.hunt;delete save.done?.wood;delete save.done?.hunt;save.village1=1;}
const store=()=>{try{localStorage.setItem(KEY,JSON.stringify(save));}catch{}};

const STONES=LAKE?[]:[{id:"pines",name:"Frostpine",x:-20,z:-122},{id:"grove",name:"Grove",x:-112,z:8},{id:"marsh",name:"Marsh",x:106,z:-22},{id:"meadow",name:"Sunfall",x:0,z:116}];
const LAKE_PEOPLE=[
 {model:"Mage",name:"Keeper Ione",x:-60,z:40},
 {model:"Barbarian",name:"Warden Brannoc",x:-16,z:-64},
 {model:"Rogue_Hooded",name:"Scholar Vey",x:56,z:-52},
 {model:"Rogue",name:"Captain Rusk",x:70,z:80},
 {model:"Sylwen",name:"Seer Aluin",x:20,z:86},
 {model:"Ghol",name:"Pell",x:-58,z:60,stall:true}
].map(p=>({...p,show:[],talk:()=>null}));
const PEOPLE=LAKE?LAKE_PEOPLE:[
 {model:"Mage",name:"Elder Maren",x:-43,z:50,show:[],talk:()=>{
  if(!save.guided)return {lines:["Welcome to Bramblewick, the first village of Verdanne.","Each of us has work for you, one after another. The trail will lead you to the right door.","A task is done when the work is finished and the sand glass has run out. Then report to whoever gave it.","Start with Cobb, down the road by the old cabin."],done:()=>{save.guided=true;}};
  if(cleared(save))return {lines:["Every chore done and every door in your debt. The gate to Oakhollow Rise is open."]};
  const id=MOSSY.find(t=>!save.done?.[t]);
  if(restLeft(save)&&!save[id])return {lines:["Nothing more for now. Walk the village, trade, feed the beasts. There will be work again soon."]};
  return {lines:[`${MOSSY.filter(t=>save.done?.[t]).length} of 5 tasks done. ${TASKS[id].giver} is the one to see.`]};}},
 {model:"Barbarian",name:"Borin the Smith",x:-56.5,z:44,show:[],talk:()=>null},
 {model:"Rogue_Hooded",name:"Ilsa the Innkeeper",x:-42.5,z:32,show:[],talk:()=>null},
 {model:"Rogue",name:"Tam",x:-48.4,z:44,show:[],talk:()=>null},
 ...[["Sylwen",-38.8,46.4],["Ghol",-28,33],["Arel",1,12],["Nessa",-64.4,52],["Cobb",-8,-8]].map(([name,x,z])=>({model:name,name,x,z,show:[],talk:()=>null})),
 ...FAR_PEOPLE.map(p=>({...p,x0:p.x,z0:p.z,show:[],talk:()=>null}))
];
const LOOT=["Loaf of Bread","Old Silver Ring","Iron Key","Wolf Charm","Faded Map Scrap","Moonstone","Hunter's Knife"];

// Small talk that fits the hour, the weather and what you have been up to.
function smallTalk(name,{hour,wet,hurt}){
 const own=FAR_PEOPLE.find(p=>p.name===name);if(own)return {lines:[draw(name,own.chat)]};
 const pool=CHATTER[name],lines=[];
 if(hurt)lines.push(draw("hurt",REACT.hurt));
 else if(save.items.includes("Warden's Token")&&Math.random()<.2)lines.push(draw("token",REACT.token));
 else if(save.kills>2&&Math.random()<.2)lines.push(draw("slayer",REACT.slayer));
 const mood=isNight(hour)&&Math.random()<.6?"night":wet&&pool.rain&&Math.random()<.5?"rain":"any";
 lines.push(draw(name+mood,pool[mood]));
 return {lines};
}
// How a villager feels about you, kept on this device like what you have asked.
const standing=name=>save.standing[name]||0;
// A line only counts once a day, so nobody is won over by repeating one compliment.
function feel(name,id,shift){
 if(save.said[id]===save.day)return;save.said[id]=save.day;
 save.standing[name]=Math.max(-4,Math.min(4,standing(name)+shift));
}
// The replies offered under someone's words.
function menu(name,wares){
 const again=()=>menu(name,wares),list=[];
 const persona=PERSONAS[name];
 if(persona){
  list.push(...persona.moves.map((move,i)=>saying(name,move,`${name}:${i}`,again)).filter(Boolean));
  if(band(standing(name))==="cold")list.push({label:"I'm sorry. I was out of line.",pick(){
   feel(name,`${name}:sorry`,2);store();return {lines:[persona.sorry],choices:again()};}});
 }
 // Questions about the village come after the personal ones, so both are easy to find.
 list.push(...open(TALKS[name]||[],save).map(topic=>asking(topic,again)));
 if(wares)list.push({label:"Show me your wares.",pick:()=>({wares})});
 return list;
}
function asking(topic,back){
 return {label:topic.ask,seen:!!save.asked[topic.id],pick(){
  save.asked[topic.id]=true;store();
  const more=topic.more&&[...open(topic.more,save).map(next=>asking(next,back)),{label:"Something else.",pick:()=>({lines:["Ask away."],choices:back()})}];
  return {lines:topic.say,choices:more||back()};}};
}
// Something personal: how they answer depends on how they already feel, then it changes that.
function saying(name,move,id,back){
 if(move.need!==undefined&&standing(name)<move.need)return null;
 return {label:move.ask,seen:!!save.asked[id],pick(){
  const lines=answer(move.say,standing(name));
  save.asked[id]=true;feel(name,id,move.shift);store();
  const more=move.then?.map((next,i)=>saying(name,next,`${id}.${i}`,back)).filter(Boolean);
  return {lines,choices:more?.length?more:back()};}};
}
export function createStory(scene,{toast,reveal,converse,changed,trade,context}){
 const people=[],chests=[],routines=createRoutines();let talking=null;
 const commit=()=>{store();changed();};
 connect(save,commit,toast);

 function addChest(model,matrix,id){
  const root=clone(model);matrix.decompose(root.position,root.quaternion,root.scale);scene.add(root);
  const lid=root.getObjectByName("Chest_Top"),open=save.chests.includes(id);
  const box=new THREE.Box3().setFromObject(root);addBox(box.min.x+.1,box.min.z+.1,box.max.x-.1,box.max.z-.1);
  chests.push({id,lid,shut:lid?.rotation.x??0,open,x:root.position.x,y:root.position.y,z:root.position.z});
  if(open&&lid)lid.rotation.x-=1.9;
 }

 return {
  get talking(){return !!talking;},
  get speaker(){return talking;},
  get state(){return save;},
  commit,
  get people(){return people;},
  get chests(){return chests;},
  stones:STONES,
  // Elder Maren and Borin have a mark over them when they have something for you.
  hasNews:name=>taskOf(name)?["none","ready"].includes(status(save,taskOf(name)).state)&&!(status(save,taskOf(name)).state==="none"&&restLeft(save))&&(!TASKS[taskOf(name)].after||!!save.done?.[TASKS[taskOf(name)].after]):name==="Elder Maren"&&!save.guided,
  get resting(){return restLeft(save);},
  // Every open task, the first one being the one the trail leads to.
  objectives(x,z){
   const at=name=>{const p=people.find(p=>p.name===name)||PEOPLE.find(p=>p.name===name);return {x:p?.x??x,z:p?.z??z};},list=[];
   if(LAKE){for(const id in TASKS){if(TASKS[id].map!=="lake")continue;const t=objective(save,id,at(TASKS[id].giver),this.quarry?.(id,x,z));if(t)list.push(t);}return list;}
 const guide=!save.guided&&!save.wood&&!save.done?.wood;
   if(guide)return [{id:"guide",title:"Meet Elder Maren",detail:"She waits in Bramblewick.",...at("Elder Maren")}];
   const village=current(save);
   if(!village)return [{id:"gate",title:"Verdanne complete",detail:"All five villages are in your debt.",...at("Elder Maren")}];
   for(const id of TASKS_OF[village]){const t=objective(save,id,at(TASKS[id].giver),this.quarry?.(id,x,z));if(t)list.push(t);}
   // Between villages the trail leads on to the next one.
   const i=ORDER.indexOf(village),here=CENTRES[village];
   if(i>0&&!TASKS_OF[village].some(id=>save[id]||save.done?.[id])&&Math.hypot(x-here.x,z-here.z)>45)return [{id:"gate",title:`${VILLAGES[ORDER[i-1]]} complete`,detail:`${VILLAGES[village]} is open to you.`,x:here.x,z:here.z}];
   return list;
  },
  finished:()=>Object.keys(TASKS).filter(id=>save.done?.[id]).map(id=>TASKS[id].title),
  addChest,
  // What is in each slot right now.
  worn(){const e=save.equip,have=i=>i&&(i==="Own Weapon"||save.items.includes(i))?i:null;
   return {weapon:e.weapon===""?null:have(e.weapon)||"Own Weapon",hand:have(e.hand),charm:have(e.charm),stone:e.stone===""?null:have("Borin's Whetstone")};},
  toggle(item){const slot=ITEMS[item]?.slot;if(!slot)return;save.equip[slot]=this.worn()[slot]===item?"":item;commit();},
  give(item,n=1){for(let i=0;i<n;i++)save.items.push(item);commit();},
  count:item=>save.items.filter(i=>i===item).length,
  kill(gold,dead,loot){if(this.worn().charm==="Old Silver Ring")gold=Math.round(gold*1.25);save.gold+=gold;if(dead)save.kills++;const got=[];if(loot)got.push(loot);save.items.push(...got);commit();toast([`${gold} gold`,...got].join(", "));},
  stock(who,item,full){return save.stock[who+item]??full;},
  buy(who,item,price,keep,full){const left=save.stock[who+item]??full;if(left<1||save.gold<price)return false;save.stock[who+item]=left-1;save.gold-=price;if(keep)save.items.push(item);commit();return true;},
  sell(item,price){const i=save.items.indexOf(item);if(i<0)return;save.items.splice(i,1);save.gold+=price;commit();},
  // Private homes shut their doors at night, unless you have business that can't wait.
  locked(hour){if(!isNight(hour))return [];const out=["WEAVER'S COTTAGE"];
   if(save.guided)out.push("ELDER'S HOUSE");
   if(!(save.done?.water&&!save.done?.wolves))out.push("THE SMITHY");return out;},
  knock(door){return door&&{kind:"talk",label:"Knock",name:"Shut for the night",x:door.x,y:door.y,z:door.z,run:()=>toast(draw(door.name,DOOR[door.name]))};},
  use(item){const i=save.items.indexOf(item);if(i<0)return false;save.items.splice(i,1);commit();return true;},
  fall(){save.gold=Math.floor(save.gold*.9);commit();},
  damageBonus(){const w=this.worn();return (w.stone?1.25:1)*(w.weapon===null?.35:/Knife|Axe$|Rod$/.test(w.weapon)?.85:1);},
  guard(){return this.worn().charm==="Wolf Charm"?.8:1;},
  async addPeople(loadModel){
   // Many neighbours share a body: load each once and copy it.
   const bodies=new Map(),shape=id=>{if(!bodies.has(id))bodies.set(id,loadModel(id));return bodies.get(id);};
   await Promise.all(PEOPLE.map(async def=>{
    const gltf=await shape(def.model),root=clone(gltf.scene),gear=[];root.userData.scale=gltf.scene.userData.scale;
    root.traverse(o=>{if(/^(1H_|2H_|Knife|Throwable|Spellbook|Mug)|Shield$/.test(o.name))gear.push(o);if(o.isMesh)o.frustumCulled=false;});
    // Their own colours, so no two neighbours look alike.
    if(def.tint){const tint=new THREE.Color(def.tint);root.traverse(o=>{if(o.isMesh){o.material=o.material.clone();o.material.color.multiply(tint);}});}
    gear.forEach(o=>o.removeFromParent());root.scale.setScalar(root.userData.scale||.8);
    root.position.set(def.x,groundAt(def.x,def.z),def.z);scene.add(root);const body={x:def.x,z:def.z,r:.5};movers.push(body);
    const mixer=new THREE.AnimationMixer(root),actions=Object.fromEntries(gltf.animations.map(c=>[c.name,mixer.clipAction(c)]));
    people.push({...def,root,mixer,actions,body,route:[]});
   }));
  },
  // What the action button would do here.
  // Everyone and every chest close enough to deal with.
  options(x,z){
   const near=(list,r)=>list.filter(o=>Math.hypot(x-o.x,z-o.z)<r);
   return [...near(people,2.8).map(person=>({kind:"talk",label:"Talk",name:person.name,x:person.x,lo:person.root.position.y+.2,y:person.root.position.y+2.5,z:person.z,run:()=>{
    const now=context(),job=taskOf(person.name),quest=job?taskTalk(save,job):person.talk();
    if(person.stall)return (talking=person,converse(person.name,["Rods, picks and draughts. Look all you like."],()=>trade(person.name,()=>{talking=null;})));
    const persona=PERSONAS[person.name],feeling=band(standing(person.name));
    // Someone who has taken to you, or against you, says so before anything else.
    const hello=!person.sleeping&&persona&&feeling!=="ok"?{lines:[persona[feeling]]}:null;
    const{lines,done}=quest||(person.sleeping?{lines:["Zzz... come back in the morning."]}:hello||smallTalk(person.name,now));
    talking=person;
    // Traders open their counter, but not from their beds.
    const sells=(job?!done:!quest)&&GOODS[person.name]&&(person.name==="Ilsa the Innkeeper"||!isNight(now.hour));
    const counter=()=>trade(person.name,()=>{talking=null;});
    // Someone with something to say back is asked; business such as accepting a task is said straight through.
    const chats=!done&&!person.sleeping&&(TALKS[person.name]||persona);
    converse(person.name,lines,wares=>{done?.();commit();
     if(wares)wares();else if(sells&&!chats)counter();else talking=null;},
     chats?menu(person.name,sells?counter:null):null);}})),
   ...near(chests.filter(c=>!c.open),2.3).map(chest=>({kind:"open",label:"Open",name:"Chest",x:chest.x,y:chest.y+1.4,z:chest.z,run:()=>{chest.open=true;const gold=10+Math.floor(Math.random()*25),item=LOOT[save.chests.length%LOOT.length];save.chests.push(chest.id);save.gold+=gold;save.items.push(item);commit();reveal(item,gold);}}))];
  },
  update(player,dt,hour,{swinging=false,locked=[],wet=false}={}){
   // Shelves refill every dawn.
   if(save.hour<.27&&hour>=.27&&hour<.35){save.stock={};save.day++;
    // Grudges fade overnight.
    for(const name in save.standing)if(save.standing[name]<0)save.standing[name]++;
    store();}save.hour=hour;
   if(LAKE)for(const p of people){if(!p.playing){p.playing="Idle";p.actions.Idle?.play();}p.mixer.update(dt);}
   else routines(people,dt,{hour,player,speaker:talking,swinging,locked,wet});
   for(const c of chests)if(c.open&&c.lid&&c.lid.rotation.x>c.shut-1.9)c.lid.rotation.x=Math.max(c.shut-1.9,c.lid.rotation.x-dt*4);
   for(const s of STONES)if(!save.seen.includes(s.id)&&Math.hypot(player.x-s.x,player.z-s.z)<6){save.seen.push(s.id);if(save.stage===1&&save.seen.length===4)save.stage=2;commit();toast(`${s.name} stone found. ${save.seen.length} of 4.`,true);}
  }
 };
}
export const STONE_CHESTS=[[-23,-119],[-109,12],[103,-19],[4,113]];
