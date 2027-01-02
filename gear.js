// What you have equipped, and how it looks in your hands.
import * as THREE from "three";
import { tipOf } from "./firstperson.js";

// slot: where it goes. use: eaten or drunk. text: what the satchel says.
export const ITEMS={
 "Healing Draught":{icon:"flask",use:"drink",heal:.6,text:"Restores a good part of your health."},
 "Loaf of Bread":{icon:"gem",use:"eat",heal:.3,text:"Filling. Beasts like it too."},
 "Carrot":{icon:"knife",use:"eat",heal:.08,text:"For you, or for a cow, horse or dog."},
 "Own Weapon":{icon:"attack",slot:"weapon",text:"The arms you set out with."},
 "Hunter's Knife":{icon:"knife",slot:"weapon",text:"Quick and light. Hits softer than a sword."},
 "Borrowed Axe":{icon:"axe",slot:"weapon",text:"Lent for the firewood task. Three blows a tree."},
 "Woodsman's Axe":{icon:"axe",slot:"weapon",text:"Your own. Fells a tree in two blows."},
 "Borrowed Spear":{icon:"spear",slot:"weapon",text:"Lent for the hunt. Get close before you strike."},
 "Hunting Spear":{icon:"spear",slot:"weapon",text:"Your own. Longer and reaches further."},
 "Borrowed Rod":{icon:"spear",slot:"weapon",text:"Lent for fishing."},
 "Angler's Rod":{icon:"spear",slot:"weapon",text:"Your own. Fish bite sooner."},
 "Borrowed Pickaxe":{icon:"axe",slot:"weapon",text:"Lent for the crystals. Three blows each."},
 "Miner's Pickaxe":{icon:"axe",slot:"weapon",text:"Your own. Breaks a crystal in two blows."},
 "Lantern":{icon:"token",slot:"hand",text:"Carried in your left hand. Lights your way."},
 "Borin's Whetstone":{icon:"stone",slot:"stone",text:"Your blows hit 25% harder."},
 "Wolf Charm":{icon:"charm",slot:"charm",text:"Worn: wounds hurt you a fifth less."},
 "Old Silver Ring":{icon:"ring",slot:"charm",text:"Worn: foes drop a quarter more gold."},
 "Moonstone":{icon:"gem",slot:"charm",text:"Worn: a cool light around you."},
 "Warden's Token":{icon:"token",text:"Elder Maren's thanks for seeing the four stones."},
 "Iron Key":{icon:"key",text:"No lock you have found takes it yet."},
 "Faded Map Scrap":{icon:"map",text:"Too faded to read."},
 "Wolf Pelt":{icon:"charm",text:"Traders pay for these."},
 "Orc Tusk":{icon:"charm",text:"Borin and Tam buy these."}
};

export function createGear(scene,story){
 const lamp=new THREE.PointLight(0xffc77a,0,13,1.3);scene.add(lamp);
 const lantern=new THREE.Group();
 {const iron=new THREE.MeshLambertMaterial({color:0x33302c}),glass=new THREE.MeshBasicMaterial({color:0xffd58a});
  const part=(geo,mat,y)=>{const m=new THREE.Mesh(geo,mat);m.position.y=y;lantern.add(m);};
  part(new THREE.CylinderGeometry(.055,.055,.12,6),glass,-.15);part(new THREE.ConeGeometry(.085,.06,6),iron,-.06);part(new THREE.CylinderGeometry(.07,.07,.025,6),iron,-.22);part(new THREE.TorusGeometry(.045,.008,6,12),iron,0);}
 scene.add(lantern);
 const knives=new WeakMap(),at=new THREE.Vector3();
 function knifeFor(hero){
  if(knives.has(hero))return knives.get(hero);
  const hand=hero.root.getObjectByName("hand_r"),own=hero.root.getObjectByName("Sword")||hero.root.getObjectByName("Staff");if(!hand||!own)return null;
  const knife=new THREE.Group();knife.name="Knife_Held";
  const part=(w,h,d,color,y)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshLambertMaterial({color}));m.position.y=y;m.frustumCulled=false;knife.add(m);};
  part(.022,.09,.022,0x4a3020,0);part(.065,.015,.028,0x8a7a50,.052);part(.026,.15,.008,0x737b84,.135);
  const tip=new THREE.Mesh(new THREE.ConeGeometry(.0184,.05,4),new THREE.MeshLambertMaterial({color:0x737b84}));tip.geometry.rotateY(Math.PI/4);tip.scale.z=.31;tip.position.y=.235;tip.frustumCulled=false;knife.add(tip);
  knife.position.copy(own.position);knife.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),tipOf(hand,own));hand.add(knife);knives.set(hero,knife);return knife;
 }
 const tools=new WeakMap();
 function toolFor(hero,name){
  let set=tools.get(hero);if(!set)tools.set(hero,set={});if(!name||set[name])return set;
  const hand=hero.root.getObjectByName("hand_r"),own=hero.root.getObjectByName("Sword")||hero.root.getObjectByName("Staff");if(!hand||!own)return set;
  const tool=new THREE.Group(),wood=0x6b4a2f,iron=0x8a929b;
  const part=(geo,color,x,y)=>{const m=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({color}));m.position.set(x,y,0);m.frustumCulled=false;tool.add(m);return m;};
  if(name.endsWith("Rod")){part(new THREE.CylinderGeometry(.006,.016,1.4,5),wood,0,.6);}
  else if(name.endsWith("Axe")){part(new THREE.CylinderGeometry(.016,.018,.55,6),wood,0,.2);part(new THREE.BoxGeometry(.14,.1,.025),iron,.06,.43);}
  else{part(new THREE.CylinderGeometry(.014,.016,1.1,6),wood,0,.25);part(new THREE.ConeGeometry(.04,.16,6),iron,0,.88);}
  tool.position.copy(own.position);tool.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),tipOf(hand,own));hand.add(tool);set[name]=tool;return set;
 }
 return {
  // Show the right thing in the right hand, and light what should be lit.
  update(hero,player,hidden,view){
   const worn=story.worn();
   if(hero){const own=hero.root.getObjectByName("Sword")||hero.root.getObjectByName("Staff"),knife=worn.weapon==="Hunter's Knife"?knifeFor(hero):knives.get(hero);
    if(own)own.visible=worn.weapon==="Own Weapon";if(knife)knife.visible=worn.weapon==="Hunter's Knife";
    const held=/(Axe|Spear|Rod)$/.test(worn.weapon||"")?worn.weapon:null;for(const [n,t] of Object.entries(toolFor(hero,held)))t.visible=n===held;}
   const carried=worn.hand==="Lantern"&&hero&&!hidden;lantern.visible=!!carried;
   if(carried){hero.root.updateMatrixWorld(true);hero.root.getObjectByName("hand_l")?.getWorldPosition(lantern.position);}
   // Through your own eyes, your arm would hide the lantern: hang it just beside the hand.
   lantern.scale.setScalar(view?.first?.55:1);
   if(carried&&view?.first){view.camera.updateMatrixWorld();view.camera.localToWorld(lantern.position.set(-.085,-.045,-.55));}
   const moon=worn.charm==="Moonstone";
   lamp.color.set(carried?0xffc77a:0x9fc4ff);lamp.intensity=carried?7:moon?3:0;
   lamp.position.copy(carried?lantern.position:at.set(player.x,player.y+2.2,player.z));
   // Right by the eye it would bleach your own hands, so throw the light ahead.
   if(carried&&view?.first){at.set(0,.25,-1.1).applyQuaternion(view.camera.quaternion);lamp.position.add(at);}
  }
 };
}
