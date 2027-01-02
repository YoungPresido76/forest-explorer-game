// Which map you are on. Travelling saves the choice and reloads the world.
// Glassmere stays closed until Verdanne is finished.
export const REALM="forest";
export const LAKE=REALM==="lake";
export const MAPS={forest:"Verdanne",lake:"Glassmere"};
export const SPAWN=LAKE?{x:-62,z:62}:null;
export const WATERS={x:0,z:0,r:36};
