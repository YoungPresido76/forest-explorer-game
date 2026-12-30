// Timed tasks. A task is complete only when the work is done AND its time has run out,
// and the reward is paid only when it is handed back to whoever gave it.
// Each giver lends the tool for the job; a bought one is better and stays yours.
export const TASKS={
 wood:{giver:"Cobb",need:3,ms:2*60*1000,gold:40,item:"Healing Draught",lent:"Borrowed Axe",own:"Woodsman's Axe",
  title:"Cut firewood",unit:"trees",ask:"Winter stores are low. Fell 3 of the red-banded trees west of here.",tip:"Take my axe."},
 hunt:{giver:"Arel",need:2,ms:3*60*1000,gold:60,item:"Loaf of Bread",lent:"Borrowed Spear",own:"Hunting Spear",
  title:"Hunt for the pot",unit:"deer",ask:"The larder is bare. Bring down 2 deer. They graze north in the pines and south in the meadow.",tip:"Take my spear. Crouch, or they will hear you coming."}
};
export const clockText=ms=>{const s=Math.max(0,Math.ceil(ms/1000));return `${Math.floor(s/60)}:${String(s%60).padStart(2,"0")}`;};
export const taskOf=name=>Object.keys(TASKS).find(id=>TASKS[id].giver===name);
export function status(save,id,now=Date.now()){
 const t=save[id];if(!t)return {state:"none",count:0,left:0};
 const left=Math.max(0,t.ends-now),done=t.felled.length>=TASKS[id].need;
 return {state:!done?"working":left?"waiting":"ready",count:t.felled.length,left};
}
// Puts the right tool in your hand, lending one if you have none. Returns its name.
export function takeTool(save,id){
 const task=TASKS[id];let tool=save.items.includes(task.own)?task.own:task.lent;
 if(!save.items.includes(tool))save.items.push(tool);
 save.equip??={};save.equip.weapon=tool;return tool;
}
function handIn(save,id){
 const task=TASKS[id];if(status(save,id).state!=="ready")return;
 delete save[id];save.gold+=task.gold;save.items.push(task.item);
 save.items=save.items.filter(i=>i!==task.lent);
 if([task.lent,task.own].includes(save.equip?.weapon))delete save.equip.weapon;
}
export function talk(save,id,now=Date.now()){
 const task=TASKS[id],s=status(save,id,now),of=`${s.count} of ${task.need} ${task.unit}`;
 if(s.state==="none")return {lines:[task.ask,`${task.tip} You have ${clockText(task.ms)} on the sand glass. Come back when the work is done and the sand has run out.`],done:()=>{save[id]={ends:Date.now()+task.ms,felled:[]};takeTool(save,id);}};
 if(s.state==="working")return {lines:[s.left?`${of} so far, ${clockText(s.left)} on the glass.`:`The sand has run out, but only ${of}. Finish the job.`]};
 if(s.state==="waiting")return {lines:[`Good work. The glass still has ${clockText(s.left)} to run.`]};
 return {lines:["All accounted for. Here is your pay."],done:()=>handIn(save,id)};
}
export function progress(save,id,key){const t=save[id];if(!t||t.felled.includes(key)||t.felled.length>=TASKS[id].need)return false;t.felled.push(key);return true;}
export function objective(save,id,giver,target){
 const task=TASKS[id],s=status(save,id);if(s.state==="none")return null;
 const time=s.left?`${clockText(s.left)} left`:"time is up";
 if(s.state==="working")return {id,title:task.title,detail:`${s.count} of ${task.need} ${task.unit}, ${time}`,...(target||giver)};
 if(s.state==="waiting")return {id,title:"Wait for the sand glass",detail:`Work done, ${time}`,...giver};
 return {id,title:`Hand in to ${task.giver}`,detail:"The work is done.",...giver};
}
