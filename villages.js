// Verdanne is one state with five villages. Each opens after the one before it.
import { zoneAt } from "./world.js";
import { FAR_TASKS } from "./verdanne.js";
export const VILLAGES={hollow:"Bramblewick",pines:"Oakhollow Rise",marsh:"Mirefen",twisted:"Gnarlwood",meadow:"Duskgorge"};
// Bramblewick's houses and fields reach past its patch of forest.
export const villageAt=(x,z)=>Math.hypot(x+45,z-41)<36?"hollow":zoneAt(x,z).id;
// Bramblewick's tasks, in the order they are given. An hour each, five for the village.
export const MOSSY=["wood","hunt","harvest","water","wolves"];
export const ORDER=["hollow","pines","marsh","twisted","meadow"];
export const TASKS_OF={hollow:MOSSY,...Object.fromEntries(Object.entries(FAR_TASKS).map(([v,list])=>[v,list.map(t=>t.id)]))};
export const cleared=(save,id="hollow")=>TASKS_OF[id].every(t=>save.done?.[t]);
// A village opens once the one before it is finished.
export const isOpen=(save,id)=>{const i=ORDER.indexOf(id);return i<=0||cleared(save,ORDER[i-1]);};
// The village whose work is in hand.
export const current=save=>ORDER.find(id=>!cleared(save,id))||null;
