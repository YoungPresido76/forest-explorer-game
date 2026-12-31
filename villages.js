// Verdanne is one state with five villages. Each opens after the one before it.
import { zoneAt } from "./world.js";
export const VILLAGES={hollow:"Bramblewick",pines:"Oakhollow Rise",marsh:"Mirefen",twisted:"Gnarlwood",meadow:"Duskgorge"};
// Bramblewick's houses and fields reach past its patch of forest.
export const villageAt=(x,z)=>Math.hypot(x+45,z-41)<36?"hollow":zoneAt(x,z).id;
// Bramblewick's tasks, in the order they are given. An hour each, five for the village.
export const MOSSY=["wood","hunt","harvest","water","wolves"];
export const cleared=save=>MOSSY.every(id=>save.done?.[id]);
// Only Bramblewick is built so far. Oakhollow's gate opens once Bramblewick is finished.
export const isOpen=(save,id)=>id==="hollow"||(id==="pines"&&cleared(save));
