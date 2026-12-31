// Timed tasks. A task is complete only when the work is done AND its time has run out,
// and the reward is paid only when it is handed back to whoever gave it.
// Each giver lends the tool for the job; a bought one is better and stays yours.
export const TASKS={
 wood:{giver:"Cobb",need:3,ms:2*60*1000,gold:40,item:"Healing Draught",lent:"Borrowed Axe",own:"Woodsman's Axe",
  title:"Cut firewood",unit:"trees",ask:"Winter stores are low. Fell 3 of the red-banded trees west of here.",tip:"Take my axe."},
 hunt:{giver:"Arel",need:2,ms:3*60*1000,gold:60,item:"Loaf of Bread",lent:"Borrowed Spear",own:"Hunting Spear",
  title:"Hunt for the pot",unit:"deer",ask:"The larder is bare. Bring down 2 deer. They graze north in the pines and south in the meadow.",tip:"Take my spear. Crouch, or they will hear you coming."}
};
// Crystal Lake's five regions, unlocked in order as in the app.
const MIN=60*1000;
Object.assign(TASKS,{
 arch:{map:"lake",giver:"Keeper Ione",need:3,ms:2*MIN,gold:80,item:"Loaf of Bread",lent:"Borrowed Rod",own:"Angler's Rod",title:"Ember Arch: the catch",unit:"fish",ask:"Nobody has fished since the fire came down. Land 3 fish from the glowing rings.",tip:"Take my rod. Cast, then pull when it bites."},
 hall:{map:"lake",after:"arch",giver:"Warden Brannoc",need:4,ms:2*MIN,gold:100,item:"Healing Draught",lent:"Borrowed Pickaxe",own:"Miner's Pickaxe",title:"Cinder Hall: crystals",unit:"crystals",ask:"The hall's lamps are dead. Break out 4 of the lake crystals.",tip:"Take my pickaxe."},
 court:{map:"lake",after:"hall",giver:"Scholar Vey",need:3,ms:2*MIN,gold:120,item:"Healing Draught",title:"Obsidian Court: the flames",unit:"braziers",ask:"Three braziers once held the dark back. Light them again.",tip:"Your hands will do."},
 keep:{map:"lake",after:"court",giver:"Captain Rusk",need:4,ms:3*MIN,gold:160,item:"Healing Draught",title:"The Ashen Keep: clear it",unit:"foes",ask:"Raiders hold my keep. Put 4 of them down.",tip:"Watch your health."},
 vault:{map:"lake",after:"keep",giver:"Seer Aluin",need:1,ms:3*MIN,gold:300,item:"Moonstone",title:"Pyroclast Vault: the brute",unit:"brute",ask:"Something huge guards the vault door. End it.",tip:"Bring every draught you own."}
});
export const clockText=ms=>{const s=Math.max(0,Math.ceil(ms/1000));return `${Math.floor(s/60)}:${String(s%60).padStart(2,"0")}`;};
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
function handIn(save,id){
 const task=TASKS[id];if(status(save,id).state!=="ready")return;
 delete save[id];(save.done??={})[id]=true;save.gold+=task.gold;save.items.push(task.item);
 save.items=save.items.filter(i=>i!==task.lent);
 if([task.lent,task.own].includes(save.equip?.weapon))delete save.equip.weapon;
}
export function talk(save,id,now=Date.now()){
 const task=TASKS[id],s=status(save,id,now),of=`${s.count} of ${task.need} ${task.unit}`;
 if(task.after&&!save.done?.[task.after])return {lines:[`Not yet. Finish with ${TASKS[task.after].giver} first.`]};
 if(s.state==="none")return {lines:[task.ask,`${task.tip} You have ${clockText(task.ms)} on the sand glass. Come back when the work is done and the sand has run out.`],done:()=>{save[id]={ends:Date.now()+task.ms,felled:[]};takeTool(save,id);}};
 if(s.state==="working")return {lines:[s.left?`${of} so far, ${clockText(s.left)} on the glass.`:`The sand has run out, but only ${of}. Finish the job.`]};
 if(s.state==="waiting")return {lines:[`Good work. The glass still has ${clockText(s.left)} to run.`]};
 return {lines:["All accounted for. Here is your pay."],done:()=>handIn(save,id)};
}
export function progress(save,id,key){const t=save[id];if(!t||t.felled.includes(key)||t.felled.length>=TASKS[id].need)return false;t.felled.push(key);return true;}
export function objective(save,id,giver,target){
 const task=TASKS[id],s=status(save,id);
 // At the lake the trail leads to whoever has the next region's task.
 if(s.state==="none")return task.map==="lake"&&!save.done?.[id]&&(!task.after||save.done?.[task.after])?{id,title:task.title,detail:`Speak to ${task.giver}`,...giver}:null;
 const time=s.left?`${clockText(s.left)} left`:"time is up";
 if(s.state==="working")return {id,title:task.title,detail:`${s.count} of ${task.need} ${task.unit}, ${time}`,...(target||giver)};
 if(s.state==="waiting")return {id,title:"Wait for the sand glass",detail:`Work done, ${time}`,...giver};
 return {id,title:`Hand in to ${task.giver}`,detail:"The work is done.",...giver};
}
