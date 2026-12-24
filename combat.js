// Foes, attacks and health.
import * as THREE from "three";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import { collides } from "./world.js";
import { groundAt } from "./nature.js";

export const HEROES={
 knight:{hp:130,damage:24,range:2.6,cooldown:.85,hit:.35,clip:"1H_Melee_Attack_Slice_Horizontal"},
 mage:{hp:85,damage:22,range:15,cooldown:1.1,hit:.45,clip:"Spellcast_Shoot",bolt:true},
 rogue:{hp:100,damage:15,range:2.4,cooldown:.55,hit:.22,clip:"Dualwield_Melee_Attack_Stab"}
};
// height: top of the head, for the health bar. reach: how close it must be to bite or swing.
const KINDS={
 dead_man:{hp:50,damage:8,speed:2.1,walk:.9,gold:6,dead:true,scale:1.1,height:2.2},
 dead_woman:{hp:40,damage:7,speed:2.7,walk:.9,gold:7,dead:true,scale:1.08,height:2.1},
 orc_raider:{hp:80,damage:12,speed:3.4,walk:1.4,gold:13,scale:1.18,height:2.35},
 orc_brute:{hp:150,damage:19,speed:2.7,walk:1.3,gold:28,scale:1.42,height:2.8},
 wolf:{hp:42,damage:8,speed:5.2,walk:1.6,gold:4,size:1.6,height:1.9,sight:16}
};
// The wolf's clips use other names.
const ALIAS={Gallop:"Run",Idle_HitReact1:"Hit"};
// The dead hold the marsh, orcs have taken the grove and wolves hunt the far woods and meadow.
const SPAWNS=[["dead_man",62,-30],["dead_woman",70,-17],["dead_man",82,-38],["dead_woman",90,-10],["dead_man",97,-27],["dead_man",86,2],["dead_woman",108,-14],
 ["orc_raider",-78,20],["orc_raider",-94,-8],["orc_brute",-104,18],["orc_raider",-99,26],["orc_raider",-88,4],
 ["wolf",-14,-78],["wolf",-19,-82],["wolf",-30,-104],["wolf",-6,96],["wolf",-11,101],["wolf",54,70]];
const angle=(dx,dz)=>Math.atan2(dx,dz);
const turn=(from,to,k)=>from+Math.atan2(Math.sin(to-from),Math.cos(to-from))*k;

export function createCombat(scene,{reward,damageBonus,onHit=()=>{}}){
 const foes=[],bolts=[];
 let health=1,maxHealth=130,span=1,cooldown=0,swing=0,pending=null,sinceHurt=99,down=0,flash=0;
 const bar=(color,w,h,order)=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({color,depthTest:false}));s.scale.set(w,h,1);s.renderOrder=order;return s;};

 function play(f,name,once,length){
  if(f.current===name&&!once)return;const a=f.actions[name];if(!a)return;
  f.actions[f.current]?.fadeOut(.15);a.reset();a.timeScale=length?a.getClip().duration/length:1;a.setLoop(once?THREE.LoopOnce:THREE.LoopRepeat);a.clampWhenFinished=!!once;a.fadeIn(.15).play();f.current=name;
 }
 function rise(f){
  f.hp=f.kind.hp;f.state="rise";f.clock=f.actions.Rise?2.2:.5;f.x=f.home.x;f.z=f.home.z;f.root.position.set(f.x,groundAt(f.x,f.z),f.z);
  f.current=null;f.mixer.stopAllAction();if(f.actions.Rise)play(f,"Rise",true,2.2);else play(f,"Idle");
 }
 function strike(f,amount){
  f.hp-=amount;f.alert=true;onHit(f.x,f.root.position.y+f.kind.height-.3,f.z,Math.round(amount),false);
  if(f.hp<=0){f.state="dead";f.clock=45;f.back.visible=f.fill.visible=false;play(f,"Death",true);reward(f.kind.gold,!!f.kind.dead);return;}
  if(f.state!=="swing"){f.state="hurt";f.clock=.35;play(f,"Hit",true,.35);}
 }

 return {
  get down(){return down>0;},
  get swinging(){return swing>0;},
  get health(){return health;},
  get maxHealth(){return maxHealth;},
  get ready(){return 1-Math.max(0,cooldown)/span;},
  get hurting(){return down?1:flash;},
  get foes(){return foes.filter(f=>f.state!=="dead").map(f=>({x:f.x,z:f.z,alert:f.alert}));},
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
    const f={kind,root,mixer,actions,back,fill,home:{x,z},alert:false,current:null,cool:0};rise(f);foes.push(f);
   }
  },
  // Start an attack. Returns the direction the hero should face, or null if not ready.
  attack(hero,player,aim){
   if(down||cooldown>0||!hero)return null;const spec=HEROES[hero];
   let best=null,score=1e9;
   for(const f of foes){if(f.state==="dead"||f.state==="rise")continue;const dx=f.x-player.x,dz=f.z-player.z,d=Math.hypot(dx,dz);if(d>spec.range+1)continue;
    const off=Math.abs(Math.atan2(Math.sin(angle(dx,dz)-aim.facing),Math.cos(angle(dx,dz)-aim.facing)));
    if(aim.strict&&off>.6)continue;if(d+off<score){score=d+off;best=f;}}
   cooldown=span=spec.cooldown;swing=Math.min(spec.cooldown,.7);pending={spec,target:best,clock:spec.hit};
   return best?angle(best.x-player.x,best.z-player.z):aim.facing;
  },
  update(dt,player,hero){
   const spec=HEROES[hero]||HEROES.knight;cooldown-=dt;swing-=dt;sinceHurt+=dt;flash=Math.max(0,flash-dt*2.5);
   if(down>0){down-=dt;if(down<=0){down=0;health=1;flash=0;return {respawn:true};}}
   else if(sinceHurt>6)health=Math.min(1,health+dt*.06);
   if(pending&&(pending.clock-=dt)<=0){
    const {spec:s,target}=pending;pending=null;
    if(target&&target.state!=="dead"&&!down){
     const damage=s.damage*damageBonus();
     if(s.bolt){const orb=new THREE.Mesh(new THREE.OctahedronGeometry(.28),new THREE.MeshBasicMaterial({color:0x9fd8ff}));orb.position.set(player.x,player.y+1.4,player.z);scene.add(orb);bolts.push({orb,target,damage});}
     else if(Math.hypot(target.x-player.x,target.z-player.z)<s.range+.4)strike(target,damage);
    }
   }
   for(let i=bolts.length-1;i>=0;i--){const b=bolts[i],aim=new THREE.Vector3(b.target.x,b.target.root.position.y+1.1,b.target.z),gap=aim.sub(b.orb.position),step=dt*22;
    b.orb.rotation.y+=dt*9;
    if(gap.length()<=step||b.target.state==="dead"){if(b.target.state!=="dead")strike(b.target,b.damage);scene.remove(b.orb);b.orb.geometry.dispose();b.orb.material.dispose();bolts.splice(i,1);}
    else b.orb.position.addScaledVector(gap.normalize(),step);}
   for(const f of foes){
    const dx=player.x-f.x,dz=player.z-f.z,d=Math.hypot(dx,dz);
    f.root.visible=d<55;
    if(f.state==="dead"){if((f.clock-=dt)<=0&&d>18)rise(f);else if(f.root.visible)f.mixer.update(dt);f.back.visible=f.fill.visible=false;continue;}
    if(!f.root.visible){f.back.visible=f.fill.visible=false;continue;}
    f.clock-=dt;f.cool-=dt;
    if(f.state==="rise"||f.state==="hurt"){if(f.clock<=0)f.state="roam";}
    else if(f.state==="swing"){
     if(f.landed===false&&f.clock<=.55){f.landed=true;if(d<2.2&&!down){health-=f.kind.damage/spec.hp;sinceHurt=0;flash=1;onHit(player.x,player.y+2,player.z,f.kind.damage,true);if(health<=0){health=0;down=3;pending=null;}}}
     if(f.clock<=0)f.state="roam";
    }else{
     const far=Math.hypot(f.x-f.home.x,f.z-f.home.z);
     if(d<(f.kind.sight||13))f.alert=true;if(far>30||d>26||down)f.alert=false;
     const goal=f.alert?player:f.home,gx=goal.x-f.x,gz=goal.z-f.z,gap=Math.hypot(gx,gz);
     if(gap>(f.alert?1.7:.6)){
      const speed=f.alert?f.kind.speed:f.kind.walk,nx=f.x+gx/gap*speed*dt,nz=f.z+gz/gap*speed*dt;
      if(!collides(nx,f.z))f.x=nx;if(!collides(f.x,nz))f.z=nz;
      play(f,f.alert?"Run":"Walk");f.root.rotation.y=turn(f.root.rotation.y,angle(gx,gz),Math.min(1,dt*8));
     }else{
      play(f,"Idle");
      if(f.alert){f.root.rotation.y=turn(f.root.rotation.y,angle(dx,dz),Math.min(1,dt*10));if(f.cool<=0){f.state="swing";f.clock=1.1;f.cool=1.8;f.landed=false;play(f,"Attack",true,1.1);}}
     }
    }
    f.root.position.set(f.x,groundAt(f.x,f.z),f.z);f.mixer.update(dt);
    const show=f.alert||f.hp<f.kind.hp;f.back.visible=f.fill.visible=show;
    f.back.position.set(f.x,f.root.position.y+f.kind.height,f.z);f.fill.position.copy(f.back.position);f.fill.scale.x=.86*Math.max(0,f.hp/f.kind.hp);
   }
   maxHealth=spec.hp;
   return {};
  }
 };
}
