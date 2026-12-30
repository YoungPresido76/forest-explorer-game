// Timed tasks. A task is complete only when the work is done AND its time has run out,
// and the reward is paid only when it is handed back to whoever gave it.
export const WOOD={giver:"Cobb",need:3,ms:2*60*1000,gold:40,item:"Healing Draught"};
export const clockText=ms=>{const s=Math.max(0,Math.ceil(ms/1000));return `${Math.floor(s/60)}:${String(s%60).padStart(2,"0")}`;};
export function woodStatus(save,now=Date.now()){
 const t=save.wood;if(!t)return {state:"none",felled:0,left:0};
 const left=Math.max(0,t.ends-now),done=t.felled.length>=WOOD.need;
 return {state:!done?"working":left?"waiting":"ready",felled:t.felled.length,left};
}
export function woodTalk(save,now=Date.now()){
 const s=woodStatus(save,now),of=`${s.felled} of ${WOOD.need}`;
 if(s.state==="none")return {lines:[`Winter stores are low. Fell ${WOOD.need} of the red-banded trees west of here.`,`Take ${clockText(WOOD.ms)} on the sand glass. Come back when the wood is cut and the sand has run out.`],done:()=>{save.wood={ends:Date.now()+WOOD.ms,felled:[]};}};
 if(s.state==="working")return {lines:[s.left?`${of} trees down, ${clockText(s.left)} on the glass.`:`The sand has run out, but only ${of} trees are down. Finish the job.`]};
 if(s.state==="waiting")return {lines:[`All cut. Good. The glass still has ${clockText(s.left)} to run.`]};
 return {lines:["Every log accounted for. Here is your pay."],done:()=>{if(woodStatus(save).state!=="ready")return;delete save.wood;save.gold+=WOOD.gold;save.items.push(WOOD.item);}};
}
export function fell(save,id){const t=save.wood;if(!t||t.felled.includes(id)||t.felled.length>=WOOD.need)return false;t.felled.push(id);return true;}
export function woodObjective(save,giver,tree){
 const s=woodStatus(save);if(s.state==="none")return null;
 const time=s.left?`${clockText(s.left)} left`:"time is up";
 if(s.state==="working")return {id:"wood",title:"Cut firewood",detail:`${s.felled} of ${WOOD.need} trees, ${time}`,...(tree||giver)};
 if(s.state==="waiting")return {id:"wood",title:"Wait for the sand glass",detail:`Wood cut, ${time}`,...giver};
 return {id:"wood",title:"Hand in to Cobb",detail:"The work is done.",...giver};
}
