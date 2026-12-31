// Which map you are on. Travelling saves the choice and reloads the world.
// Crystal Lake stays closed until Greenfields is finished.
export const REALM="forest";
export const LAKE=REALM==="lake";
export const MAPS={forest:"Greenfields",lake:"Crystal Lake"};
export const SPAWN=LAKE?{x:-62,z:62}:null;
export const WATERS={x:0,z:0,r:36};
