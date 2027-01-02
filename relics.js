// Which villages hide an artifact, matching Chillverse's own exploration list.
// The roll here is only for testing: on Chillverse the server must decide it.
import { cleared } from "./villages.js";
import { hooks } from "./tasks.js";
const TESTING=true;
export const ARTIFACTS={hollow:false,pines:true,marsh:false,twisted:true,meadow:true};
export const CHANCE={pines:.3,twisted:.3,meadow:.45};
// Bramblewick hides none in the real rules; while testing it does, so the search can be tried.
const has=id=>ARTIFACTS[id]||TESTING&&id==="hollow";
export const hasRelic=(save,id)=>hooks.server?hooks.server.canDig(id):has(id)&&cleared(save,id)&&!save.searched?.[id];
export function takeRelic(save,id,roll=Math.random()){if(!hasRelic(save,id))return false;(save.searched??={})[id]=true;return roll<(TESTING&&id==="hollow"?1:CHANCE[id]);}
