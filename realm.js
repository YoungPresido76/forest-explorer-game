// Which map you are on. Travelling saves the choice and reloads the world.
const read=()=>{try{return localStorage.getItem("forest-realm");}catch{return null;}};
export const REALM=read()==="lake"?"lake":"forest";
export const LAKE=REALM==="lake";
export const MAPS={forest:"Greenfields",lake:"Crystal Lake"};
export const SPAWN=LAKE?{x:-62,z:62}:null;
export const WATERS={x:0,z:0,r:36};
export function travel(to){try{localStorage.setItem("forest-realm",to);localStorage.removeItem("forest-mark");}catch{}location.reload();}
