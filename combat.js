// Foes, attacks and health.
import * as THREE from "three";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import { collides, riverDist } from "./world.js";
import { groundAt } from "./nature.js";
import { LAKE } from "./realm.js";

export const HEROES={
 knight:{hp:130,damage:24,range:2.6,cooldown:.85,hit:.35,clip:"1H_Melee_Attack_Slice_Horizontal"},
 mage:{hp:85,damage:22,range:15,cooldown:1.1,hit:.45,clip:"Spellcast_Shoot",bolt:true},
 rogue:{hp:100,damage:15,range:2.4,cooldown:.55,hit:.22,clip:"Dualwield_Melee_Attack_Stab"}
};
// height: top of the head, for the health bar. reach: how close it must be to bite or swing.
const KINDS={
 dead_man:{hp:50,damage:8,speed:2.1,walk:.9,gold:6,dead:true,scale:1.1,height:2.2},
 dead_woman:{hp:40,damage:7,speed:2.7,walk:.9,gold:7,dead:true,scale:1.08,height:2.1},
 orc_raider:{hp:80,damage:12,speed:3.4,walk:1.4,gold:13,loot:"Orc Tusk",scale:1.18,height:2.35},
 orc_brute:{hp:150,damage:19,speed:2.7,walk:1.3,gold:28,loot:"Orc Tusk",scale:1.42,height:2.8},
 wolf:{hp:42,damage:8,speed:5.2,walk:1.6,gold:4,loot:"Wolf Pelt",size:1.6,height:1.9,sight:16}
};
// The wolf's clips use other names.
const ALIAS={Gallop:"Run",Idle_HitReact1:"Hit"};
// The dead hold the marsh, orcs have taken the grove and wolves hunt the far woods and meadow.
const LAKE_SPAWNS=[["orc_raider",64,56],["orc_raider",74,54],["dead_man",70,62],["dead_woman",77,62],["orc_raider",68,38],["orc_brute",0,94],["wolf",-48,-44],["wolf",44,-76]];
const SPAWNS=LAKE?LAKE_SPAWNS:[["dead_man",62,-30],["dead_woman",70,-17],["dead_man",82,-38],["dead_woman",90,-10],["dead_man",97,-27],["dead_man",86,2],["dead_woman",108,-14],
 ["orc_raider",-78,20],["orc_raider",-94,-8],["orc_brute",-104,18],["orc_raider",-99,26],["orc_raider",-88,4],
 ["wolf",12,-92],["wolf",18,-100],["wolf",8,-106],["wolf",38,104],["wolf",46,110],["wolf",34,112],["wolf",50,100],["wolf",42,120],
 // Bramblewick's own pack, across the stream.
 ["wolf",40,-38],["wolf",38,-28],["wolf",36,-45]];
const angle=(dx,dz)=>Math.atan2(dx,dz);
const turn=(from,to,k)=>from+Math.atan2(Math.sin(to-from),Math.cos(to-from))*k;

// Nothing and nobody can do harm on the ground just outside Bramblewick's north gate.
export const HAVEN={x:-4.1,z:-49.4,r:12};
export const sheltered=(x,z)=>!LAKE&&Math.hypot(x-HAVEN.x,z-HAVEN.z)<=HAVEN.r;

const DOWN_MS=60000,SAFE_MS=5000,DOWN_KEY="forest-down";
export function createCombat(scene,{reward,damageBonus,guard=()=>1,onHit=()=>{},rivals=()=>[],strikeRival=()=>{},potions=()=>({health:0,damage:0})}){
 const foes=[],bolts=[];
 let health=1,maxHealth=130,span=1,cooldown=0,swing=0,pending=null,sinceHurt=99,down=0,flash=0,safeUntil=0;
 // Kept on the device, so reopening the game does not skip the wait.
 let downUntil=0;try{downUntil=Math.min(Number(localStorage.getItem(DOWN_KEY))||0,Date.now()+DOWN_MS);}catch{}
 if(downUntil){down=Math.max(.001,(downUntil-Date.now())/1000);health=0;}
 const remember=()=>{try{downUntil?localStorage.setItem(DOWN_KEY,downUntil):localStorage.removeItem(DOWN_KEY);}catch{}};
 const fall=()=>{health=0;downUntil=Date.now()+DOWN_MS;down=DOWN_MS/1000;pending=null;remember();};
 const safe=()=>Date.now()<safeUntil;
 const bar=(color,w,h,order)=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({color,depthTest:false}));s.scale.set(w,h,1);s.renderOrder=order;return s;};

 function play(f,name,once,length){
  if(f.current===name&&!once)return;const a=f.actions[name];if(!a)return;
  f.actions[f.current]?.fadeOut(.15);a.reset();a.timeScale=length?a.getClip().duration/length:1;a.setLoop(once?THREE.LoopOnce:THREE.LoopRepeat);a.clampWhenFinished=!!once;a.fadeIn(.15).play();f.current=name;
 }
 function rise(f){
  f.hp=f.kind.hp;f.state="rise";f.clock=f.actions.Rise?2.2:.5;f.x=f.home.x;f.z=f.home.z;f.root.position.set(f.x,groundAt(f.x,f.z),f.z);
  f.current=null;f.alert=f.returning=false;f.stuck=0;f.avoid=0;f.mixer.stopAllAction();if(f.actions.Rise)play(f,"Rise",true,2.2);else play(f,"Idle");
 }
 function strike(f,amount){
  f.hp-=amount;f.alert=true;f.returning=false;onHit(f.x,f.root.position.y+f.kind.height-.3,f.z,Math.round(amount),false);
  if(f.hp<=0){f.state="dead";f.clock=45;f.back.visible=f.fill.visible=false;play(f,"Death",true);reward(f.kind.gold,!!f.kind.dead,f.kind.loot,f);return;}
  if(f.state!=="swing"){f.state="hurt";f.clock=.35;play(f,"Hit",true,.35);}
 }

 return {
  get down(){return down>0;},
  get respawnIn(){return Math.max(0,Math.ceil((downUntil-Date.now())/1000));},
  // A blow from another player, already judged and measured by the server.
  struck({dealt,slain,hp},at){
   if(down||safe())return false;
   health=slain?0:Math.min(health-dealt/maxHealth,hp);sinceHurt=0;flash=1;onHit(at.x,at.y+2,at.z,dealt,true);
   if(health<=0)fall();
   return true;
  },
  get swinging(){return swing>0;},
  get health(){return health;},
  get maxHealth(){return maxHealth;},
  get ready(){return 1-Math.max(0,cooldown)/span;},
  get hurting(){return down?1:flash;},
  get foes(){return foes.filter(f=>f.state!=="dead").map(f=>({type:f.type,x:f.x,z:f.z,alert:f.alert}));},
  heal(amount){health=Math.min(1,health+amount);},
  async load(loadModel){
   const models=Object.fromEntries(await Promise.all(Object.keys(KINDS).map(async id=>[id,await loadModel("enemy:"+id)])));
   for(const [id,x,z] of SPAWNS){
    const kind=KINDS[id],gltf=models[id],root=clone(gltf.scene);
    // Animals come in their own units, so size them by height.
    root.scale.setScalar(kind.scale||kind.size/new THREE.Box3().setFromObject(gltf.scene).getSize(new THREE.Vector3()).y);
    root.traverse(o=>{if(o.isMesh)o.frustumCulled=false;});
    const mixer=new THREE.AnimationMixer(root),actions={};for(const clip of gltf.animations){const name=clip.name.split("|").pop();actions[ALIAS[name]||name]=mixer.clipAction(clip);}
    const back=bar(0x1a0f0f,.9,.09,10),fill=bar(0xd9534f,.86,.06,11);scene.add(root,back,fill);
    const f={type:id,kind,root,mixer,actions,back,fill,home:{x,z},alert:false,current:null,cool:0};rise(f);foes.push(f);
   }
  },
  // Start an attack. Returns the direction the hero should face, or null if not ready.
  attack(hero,player,aim){
   if(down||cooldown>0||!hero)return null;const spec=HEROES[hero];
   let best=null,score=1e9;
   for(const f of foes){if(f.state==="dead"||f.state==="rise")continue;const dx=f.x-player.x,dz=f.z-player.z,d=Math.hypot(dx,dz);if(d>spec.range+1)continue;
    const off=Math.abs(Math.atan2(Math.sin(angle(dx,dz)-aim.facing),Math.cos(angle(dx,dz)-aim.facing)));
    if(aim.strict&&off>.6)continue;if(d+off<score){score=d+off;best=f;}}
   // Other players must be in front of you, so nobody is struck by accident.
   for(const r of rivals()){const dx=r.x-player.x,dz=r.z-player.z,d=Math.hypot(dx,dz);if(d>spec.range+1)continue;
    const off=Math.abs(Math.atan2(Math.sin(angle(dx,dz)-aim.facing),Math.cos(angle(dx,dz)-aim.facing)));
    if(off<=.6&&d+off<score){score=d+off;best={rival:true,id:r.id,x:r.x,z:r.z,state:"",root:{position:{y:groundAt(r.x,r.z)}}};}}
   cooldown=span=spec.cooldown;swing=Math.min(spec.cooldown,.7);pending={spec,target:best,clock:spec.hit};
   return best?angle(best.x-player.x,best.z-player.z):aim.facing;
  },
  update(dt,player,hero,sneaking=false){
   const spec=HEROES[hero]||HEROES.knight;cooldown-=dt;swing-=dt;sinceHurt+=dt;flash=Math.max(0,flash-dt*2.5);
   maxHealth=spec.hp+potions().health;
   if(down>0){down=Math.max(0,(downUntil-Date.now())/1000);if(!down){downUntil=0;remember();health=1;flash=0;safeUntil=Date.now()+SAFE_MS;return {respawn:true};}}
   else if(sinceHurt>6)health=Math.min(1,health+dt*.06);
   if(pending&&(pending.clock-=dt)<=0){
    const {spec:s,target}=pending;pending=null;
    if(target&&target.state!=="dead"&&!down){
     const damage=s.damage*damageBonus()+potions().damage;
     if(s.bolt){const orb=new THREE.Mesh(new THREE.OctahedronGeometry(.28),new THREE.MeshBasicMaterial({color:0x9fd8ff}));orb.position.set(player.x,player.y+1.4,player.z);scene.add(orb);bolts.push({orb,target,damage,spec:s});}
     else if(Math.hypot(target.x-player.x,target.z-player.z)<s.range+(target.rival?1.5:.4))target.rival?strikeRival(target.id,s):strike(target,damage);
    }
   }
   for(let i=bolts.length-1;i>=0;i--){const b=bolts[i],aim=new THREE.Vector3(b.target.x,b.target.root.position.y+1.1,b.target.z),gap=aim.sub(b.orb.position),step=dt*22;
    b.orb.rotation.y+=dt*9;
    if(gap.length()<=step||b.target.state==="dead"){if(b.target.state!=="dead")b.target.rival?strikeRival(b.target.id,b.spec):strike(b.target,b.damage);scene.remove(b.orb);b.orb.geometry.dispose();b.orb.material.dispose();bolts.splice(i,1);}
    else b.orb.position.addScaledVector(gap.normalize(),step);}
   for(const f of foes){
    const dx=player.x-f.x,dz=player.z-f.z,d=Math.hypot(dx,dz),haven=sheltered(player.x,player.z);
    f.root.visible=d<55;
    if(f.state==="dead"){if((f.clock-=dt)<=0&&d>18)rise(f);else if(f.root.visible)f.mixer.update(dt);f.back.visible=f.fill.visible=false;continue;}
    if(!f.root.visible){f.back.visible=f.fill.visible=false;continue;}
    f.clock-=dt;f.cool-=dt;
    if(f.state==="rise"||f.state==="hurt"){if(f.clock<=0)f.state="roam";}
    else if(f.state==="swing"){
     if(f.landed===false&&f.clock<=.55){f.landed=true;if(d<2.2&&!down&&!safe()&&!haven){health-=f.kind.damage*guard()/maxHealth;sinceHurt=0;flash=1;onHit(player.x,player.y+2,player.z,f.kind.damage,true);if(health<=0)fall();}}
     if(f.clock<=0)f.state="roam";
    }else{
     const far=Math.hypot(f.x-f.home.x,f.z-f.home.z);
     // Once it gives up, a foe goes all the way home before it looks for you again.
     if(f.returning){if(far<6)f.returning=false;}
     else if(far>30||(f.alert&&(d>(sneaking&&f.hp===f.kind.hp?9:26)||down||haven))){f.returning=true;f.alert=false;}
     // Creeping low, you are only noticed within a few paces.
     else if(d<(sneaking?3.5:f.kind.sight||13)&&!down&&!haven)f.alert=true;
     const goal=f.alert?player:f.home,gx=goal.x-f.x,gz=goal.z-f.z,gap=Math.hypot(gx,gz);
     if(gap>(f.alert?1.7:.6)){
      const speed=f.alert?f.kind.speed:f.kind.walk,heading=angle(gx,gz),wet=riverDist(f.x,f.z);
      f.side??=Math.random()<.5?-1:1;
      // Try straight ahead, then bear off to one side, so it rounds trees and keeps out of the river.
      let moved=null;
      for(const turnBy of [...(f.avoid>0?[f.avoid]:[]),0,.7,1.4,2.1,-.7,-1.4,-2.1]){
       const a=heading+turnBy*f.side,nx=f.x+Math.sin(a)*speed*dt,nz=f.z+Math.cos(a)*speed*dt;
       const water=riverDist(nx,nz);
       if(collides(nx,nz)||(water<4.6&&water<=wet))continue;
       moved=a;f.x=nx;f.z=nz;break;
      }
      f.avoid=Math.max(0,(f.avoid||0)-dt*1.5);
      if(moved===null){f.stuck+=dt;play(f,"Idle");}
      else{
       const off=Math.atan2(Math.sin(moved-heading),Math.cos(moved-heading));
       if(Math.abs(off)>.3){f.avoid=Math.abs(off);f.side=Math.sign(off);f.stuck+=dt*.3;}else f.stuck=Math.max(0,f.stuck-dt);
       play(f,f.alert?"Run":"Walk");f.root.rotation.y=turn(f.root.rotation.y,moved,Math.min(1,dt*9));
      }
      if(f.stuck>2.5){f.stuck=0;f.side=-f.side;if(f.alert){f.alert=false;f.returning=true;}}
     }else{
      play(f,"Idle");
      if(f.alert){f.root.rotation.y=turn(f.root.rotation.y,angle(dx,dz),Math.min(1,dt*10));if(f.cool<=0){f.state="swing";f.clock=1.1;f.cool=1.8;f.landed=false;play(f,"Attack",true,1.1);}}
     }
    }
    // Keep the pack from standing inside one another.
    for(const o of foes){if(o===f||o.state==="dead")continue;const ax=f.x-o.x,az=f.z-o.z,g=Math.hypot(ax,az);
     if(g<1.3&&g>.001){const push=(1.3-g)*Math.min(1,dt*5),nx=f.x+ax/g*push,nz=f.z+az/g*push;if(!collides(nx,nz)){f.x=nx;f.z=nz;}}}
    f.root.position.set(f.x,groundAt(f.x,f.z),f.z);f.mixer.update(dt);
    const show=f.alert||f.hp<f.kind.hp;f.back.visible=f.fill.visible=show;
    f.back.position.set(f.x,f.root.position.y+f.kind.height,f.z);f.fill.position.copy(f.back.position);f.fill.scale.x=.86*Math.max(0,f.hp/f.kind.hp);
   }
   return {};
  }
 };
}
