// Served by Chillverse, the server holds tasks, timers, rest, energy and XP; the
// satchel here only mirrors it. Played anywhere else, everything stays on the device.
import { session, hosted } from "./online.js";
import { TASKS, hooks, takeTool, dropTool } from "./tasks.js";

const WHY={
 insufficient_energy:"Not enough energy for this yet.",
 resting:"It is still free time. Come back later.",
 task_active:"Finish the task you already have.",
 out_of_order:"There is other work to finish first.",
 no_access:"Verdanne is not open to you yet.",
 not_ready:"That task is not ready to hand in.",
 insufficient_funds:"Not enough diamonds.",
 you_are_sealed:"Your account cannot spend diamonds right now.",
 nothing_here:"There is nothing left to find here.",
 already_dug:"You have dug here today. Try again tomorrow.",
 potion_cap:"You have had all ten of that potion.",
 shield_active:"Your shield is still holding."
};
const OFFLINE="Could not reach Chillverse. Try again.";

export function connect(save,commit,toast){
 if(!hosted)return;
 let db=null,loaded=false,busy=false,chain=Promise.resolve(),run=null,asked=0,retry=0,energy=0,energyAt=0,digs={},stats={health:0,damage:0},diamonds=0,shieldEnds=0,here="",hereAt=0,told=Promise.resolve(),onHit=()=>{};const sent=new Set();
 // Same refill rate as Chillverse: full in 53 hours. Saves asking just to be refused.
 const energyNow=()=>Math.min(200,energy+(Date.now()-energyAt)/1000*200/(53*3600));
 // One call at a time, so answers are applied in the order they were asked for.
 const queue=job=>(chain=chain.then(job).catch(e=>{console.warn("Verdanne",e);toast(WHY[e?.message]||OFFLINE,true);}));
 async function call(name,args){
  const {data,error}=await db.rpc(name,args);if(error)throw error;
  for(const key of data?.run?.felled||[])sent.add(data.run.id+JSON.stringify(key));
  return data;
 }
 function apply(data){
  const offset=Date.now()-Date.parse(data.now),live=data.run,done=new Set(data.done);
  save.done??={};run=live?{id:live.id,task:live.task}:null;
  for(const id in data.tasks||{}){
   const {seconds,energy:cost,xp}=data.tasks[id];if(TASKS[id])Object.assign(TASKS[id],{ms:seconds*1000,energy:cost,xp});
  }
  energy=Number(data.energy);energyAt=Date.now();
  stats=data.stats||stats;diamonds=Number(data.diamonds??diamonds);
  shieldEnds=stats.shield_until?Date.parse(stats.shield_until)+offset:0;
  digs=Object.fromEntries(Object.entries(data.dig||{}).map(([village,at])=>[village,Date.parse(at)+offset]));
  for(const id in TASKS){
   const task=TASKS[id];if(task.map)continue;
   if(done.has(id))save.done[id]=true;else delete save.done[id];
   if(live?.task!==id&&save[id]){delete save[id];dropTool(save,id);}
  }
  if(live){
   // The same object is kept while the run lasts: the world holds on to it.
   let held=save[live.task];
   if(!held||held.run!==live.id){held=save[live.task]={run:live.id,felled:[]};takeTool(save,live.task);}
   held.ends=Date.parse(live.ends_at)+offset;
   for(const key of live.felled)if(!held.felled.includes(key))held.felled.push(key);
  }
  save.restUntil=data.rest_until?Date.parse(data.rest_until)+offset:0;
  loaded=true;commit();
 }
 // Sends any work the server has not heard about, for instance after a lost signal.
 async function flush(){
  const held=run&&save[run.task];if(!held||held.run!==run.id)return;
  for(const key of held.felled){
   const mark=run.id+JSON.stringify(key);if(sent.has(mark))continue;
   await call("verdanne_progress",{p_task:run.task,p_key:key});sent.add(mark);
  }
 }
 // One more try if the signal dropped while work was being recorded.
 const record=()=>queue(async()=>{try{await flush();}catch(e){if(!retry)retry=setTimeout(()=>{retry=0;queue(flush);},30000);throw e;}});
 const pull=()=>queue(async()=>{if(!db)return;asked=Date.now();await flush();apply(await call("verdanne_state"));});

 hooks.server={
  ready:()=>loaded,
  pull,
  accept(id){
   if(busy)return;
   if(energyNow()<TASKS[id].energy)return toast(WHY.insufficient_energy,true);
   busy=true;
   queue(async()=>{apply(await call("verdanne_accept",{p_task:id}));toast(`${TASKS[id].title}: ${TASKS[id].energy} energy used.`,true);}).then(()=>{busy=false;});
  },
  progress:record,
  stats:()=>stats,
  diamonds:()=>diamonds,
  buy(kind){
   if(busy)return Promise.resolve();busy=true;
   return queue(async()=>{apply(await call("verdanne_buy_potion",{p_kind:kind}));toast(kind==="shield"?"Shield up. Blows do half harm for 10 minutes.":`+1 ${kind}, for good. You now have +${stats[kind]}.`,true);}).then(()=>{busy=false;});
  },
  shield:()=>Math.max(0,shieldEnds-Date.now()),
  onHit:handler=>{onHit=handler;},
  // Says where you are, only while someone is near: at once on a change, else every 45 s.
  arena(region,hero,safe,charm){
   if(!db||!loaded)return;const key=[region,hero,safe,charm].join();if(key===here&&Date.now()-hereAt<45000)return;
   here=key;hereAt=Date.now();told=db.rpc("verdanne_arena",{p_region:region,p_hero:hero,p_safe:safe,p_charm:charm}).then(({error})=>{if(error)here="";},()=>{here="";});
  },
  // The server decides whether a blow lands; null is a miss.
  strike:(target,hero,bonus)=>db?told.then(()=>db.rpc("verdanne_strike",{p_target:target,p_hero:hero,p_bonus:bonus})).then(r=>r.data,()=>null):Promise.resolve(null),
  canDig:village=>digs[village]<=Date.now(),
  dig(village){
   if(busy)return;busy=true;
   queue(async()=>{const data=await call("verdanne_dig",{p_village:village});apply(data);
    toast(data.found?`You unearth the ${data.found.name}. +${data.found.xp} XP`:"Nothing but roots and soil. Try again tomorrow.",true);}).then(()=>{busy=false;});
  },
  handIn(id,reward){
   if(busy)return;busy=true;
   queue(async()=>{await flush();const data=await call("verdanne_hand_in",{p_task:id});reward();apply(data);toast(`+${TASKS[id].xp} XP`,true);}).then(()=>{busy=false;});
  }
 };

 // No polling: ask on opening, when the signal returns, and after a long time away.
 session.then(s=>{if(!s)return;db=s.db;pull();
  // Only the database can send on this channel, so a blow heard here is real.
  db.channel("verdanne:"+s.id,{config:{private:true}}).on("broadcast",{event:"hit"},({payload})=>onHit(payload)).subscribe();addEventListener("online",pull);
  document.addEventListener("visibilitychange",()=>{if(!document.hidden&&Date.now()-asked>300000)pull();});});
}
