import { FAR_TASKS } from "./verdanne.js";
// Timed tasks. A task is complete only when the work is done AND its time has run out,
// and the reward is paid only when it is handed back to whoever gave it.
// Each giver lends the tool for the job; a bought one is better and stays yours.
// A real task takes an hour. Turn TESTING off before release.
const TESTING=true;
const HOUR=(TESTING?5:60)*60*1000;
// Free time after a hand-in before the next task is offered, so a state takes days, not hours.
export const REST=(TESTING?1:2*60)*60*1000;
export const restLeft=(save,now=Date.now())=>Math.max(0,(save.restUntil||0)-now);
// Set by server.js when Chillverse is holding the timers.
export const hooks={server:null};
export const TASKS={
 wood:{giver:"Cobb",need:3,ms:HOUR,gold:40,lent:"Borrowed Axe",own:"Woodsman's Axe",
  title:"Cut firewood",unit:"trees",ask:"Bramblewick's winter stores are low. Fell 3 of the red-banded trees by the old cabin.",tip:"Take my axe."},
 hunt:{after:"wood",giver:"Arel",need:2,ms:HOUR,gold:60,item:"Loaf of Bread",lent:"Borrowed Spear",own:"Hunting Spear",
  title:"Hunt for the pot",unit:"deer",ask:"The larder is bare. Bring down 2 deer in the woods west of here.",tip:"Take my spear. Crouch, or they will hear you coming."},
 harvest:{after:"hunt",giver:"Nessa",need:6,ms:HOUR,gold:50,item:"Loaf of Bread",
  title:"Bring in the harvest",unit:"vegetables",ask:"The beds by the paddock are ready. Pull all 6 before they spoil.",tip:"Your hands will do."},
 water:{after:"harvest",giver:"Ilsa the Innkeeper",need:3,ms:HOUR,gold:60,
  title:"Water for the inn",unit:"buckets",ask:"My trough is dry. Carry 3 buckets up from the stream, east of the village road.",tip:"Fill at the wooden step, then pour into the trough by my door."},
 wolves:{after:"water",giver:"Borin the Smith",need:3,ms:HOUR,gold:100,item:"Borin's Whetstone",
  title:"Drive off the wolves",unit:"wolves",ask:"Wolves den across the stream, north-east. Put 3 of them down before they reach us.",tip:"Eat first. Watch your health."}
};
// The far villages, each chained on from the one before.
const LENT={chop:["Borrowed Axe","Woodsman's Axe"],mine:["Borrowed Pickaxe","Miner's Pickaxe"],hunt:["Borrowed Spear","Hunting Spear"]};
let last="wolves";
for(const [village,list] of Object.entries(FAR_TASKS))for(const {id,spots,from,to,...task} of list){
 const [lent,own]=LENT[task.kind]||[];
 TASKS[id]={...task,village,after:last,ms:HOUR,lent,own};last=id;
}
// Glassmere's five regions, unlocked in order as in the app.
const MIN=60*1000;
Object.assign(TASKS,{
 arch:{map:"lake",giver:"Keeper Ione",need:3,ms:2*MIN,gold:80,item:"Loaf of Bread",lent:"Borrowed Rod",own:"Angler's Rod",title:"Ember Arch: the catch",unit:"fish",ask:"Nobody has fished since the fire came down. Land 3 fish from the glowing rings.",tip:"Take my rod. Cast, then pull when it bites."},
 hall:{map:"lake",after:"arch",giver:"Warden Brannoc",need:4,ms:2*MIN,gold:100,lent:"Borrowed Pickaxe",own:"Miner's Pickaxe",title:"Cinder Hall: crystals",unit:"crystals",ask:"The hall's lamps are dead. Break out 4 of the lake crystals.",tip:"Take my pickaxe."},
 court:{map:"lake",after:"hall",giver:"Scholar Vey",need:3,ms:2*MIN,gold:120,title:"Obsidian Court: the flames",unit:"braziers",ask:"Three braziers once held the dark back. Light them again.",tip:"Your hands will do."},
 keep:{map:"lake",after:"court",giver:"Captain Rusk",need:4,ms:3*MIN,gold:160,title:"The Ashen Keep: clear it",unit:"foes",ask:"Raiders hold my keep. Put 4 of them down.",tip:"Watch your health."},
 vault:{map:"lake",after:"keep",giver:"Seer Aluin",need:1,ms:3*MIN,gold:300,item:"Moonstone",title:"Pyroclast Vault: the brute",unit:"brute",ask:"Something huge guards the vault door. End it.",tip:"Bring every draught you own."}
});
export const clockText=ms=>{const s=Math.max(0,Math.ceil(ms/1000));if(s>=3600)return `${Math.floor(s/3600)}:${String(Math.floor(s/60)%60).padStart(2,"0")}:${String(s%60).padStart(2,"0")}`;return `${Math.floor(s/60)}:${String(s%60).padStart(2,"0")}`;};
export const taskOf=name=>Object.keys(TASKS).find(id=>TASKS[id].giver===name);
export function status(save,id,now=Date.now()){
 const t=save[id];if(!t)return {state:"none",count:0,left:0};
 const left=Math.max(0,t.ends-now),done=t.felled.length>=TASKS[id].need;
 return {state:!done?"working":left?"waiting":"ready",count:t.felled.length,left};
}
// Puts the right tool in your hand, lending one if you have none. Returns its name.
export function takeTool(save,id){
 const task=TASKS[id];if(!task.own)return null;let tool=save.items.includes(task.own)?task.own:task.lent;
 if(!save.items.includes(tool))save.items.push(tool);
 save.equip??={};save.equip.weapon=tool;return tool;
}
export function dropTool(save,id){
 const task=TASKS[id];save.items=save.items.filter(i=>i!==task.lent);
 if([task.lent,task.own].includes(save.equip?.weapon))delete save.equip.weapon;
}
function handIn(save,id){
 const task=TASKS[id];if(status(save,id).state!=="ready")return;
 delete save[id];(save.done??={})[id]=true;if(!task.map)save.restUntil=Date.now()+REST;save.gold+=task.gold;if(task.item)save.items.push(task.item);
 dropTool(save,id);
}
// A task not finished before the sand runs out is lost. It is offered again after the usual wait.
export function expire(save,now=Date.now()){
 for(const id in TASKS){const t=save[id],task=TASKS[id];if(!t||status(save,id,now).state!=="working"||t.ends>now)continue;
  delete save[id];if(!task.map)save.restUntil=now+REST;
  dropTool(save,id);if(!task.map)hooks.server?.pull();
  return id;}
 return null;
}
export function talk(save,id,now=Date.now()){
 const task=TASKS[id],server=task.map?null:hooks.server;
 if(server&&!server.ready())return {lines:["Word from Chillverse has not reached us. Check you are signed in and online, then try again."]};
 // Finished work, or work not yet on offer, leaves people free for small talk.
 if(!task.map&&(save.done?.[id]||task.after&&!save.done?.[task.after]))return null;
 const s=status(save,id,now),of=`${s.count} of ${task.need} ${task.unit}`;
 if(!task.map&&s.state==="none"&&restLeft(save,now))return null;
 if(task.after&&!save.done?.[task.after])return {lines:[`Not yet. Finish with ${TASKS[task.after].giver} first.`]};
 if(s.state==="none")return {lines:[task.ask,`${task.tip} You have ${clockText(task.ms)} on the sand glass. Finish before the sand runs out or the task fails, then come back once it has run out.`,...(server?[`It takes ${task.energy} energy and pays ${task.xp} XP.`]:[])],done:()=>{if(server)return server.accept(id);save[id]={ends:Date.now()+task.ms,felled:[]};takeTool(save,id);}};
 if(s.state==="working")return {lines:[`${of} so far, ${clockText(s.left)} on the glass.`]};
 if(s.state==="waiting")return {lines:[`Good work. The glass still has ${clockText(s.left)} to run.`]};
 return {lines:["All accounted for. Here is your pay."],done:()=>server?server.handIn(id,()=>handIn(save,id)):handIn(save,id)};
}
export function progress(save,id,key){const t=save[id];if(!t||t.felled.includes(key)||t.felled.length>=TASKS[id].need)return false;t.felled.push(key);if(!TASKS[id].map)hooks.server?.progress(id,key);return true;}
export function objective(save,id,giver,target){
 const task=TASKS[id],s=status(save,id);
 // At the lake the trail leads to whoever has the next region's task.
 if(s.state==="none")return !save.done?.[id]&&(task.map||!restLeft(save))&&(!task.after||save.done?.[task.after])?{id,title:task.title,detail:`Speak to ${task.giver}`,...giver}:null;
 const time=s.left?`${clockText(s.left)} left`:"time is up";
 if(s.state==="working")return {id,title:task.title,detail:`${s.count} of ${task.need} ${task.unit}, ${time}`,...(target||giver)};
 if(s.state==="waiting")return {id,title:"Wait for the sand glass",detail:`Work done, ${time}`,...giver};
 return {id,title:`Hand in to ${task.giver}`,detail:"The work is done.",...giver};
}
