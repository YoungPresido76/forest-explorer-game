// Your own body: hands, weapon and legs seen through your eyes, and what your hands do.
import * as THREE from "three";

const V=(x,y,z)=>new THREE.Vector3(x,y,z);
// Poses are in view space: x right, y up, z forward. [hand position, way the weapon points]
const REST={knight:[V(.06,-.23,.68),V(-.16,.68,.72)],mage:[V(.07,-.27,.66),V(-.08,.93,.36)],rogue:[V(.06,-.21,.66),V(-.2,.45,.87)]};
const SWINGS={
 knight:[[.3,V(.2,-.12,.6),V(.35,.92,.1)],[.6,V(-.12,-.3,.66),V(-.85,.1,.52)]],
 mage:[[.3,V(.14,-.26,.56),V(0,.98,.1)],[.55,V(.05,-.24,.76),V(-.1,.45,.9)]],
 rogue:[[.3,V(.17,-.27,.5),V(-.1,.25,.96)],[.55,V(.02,-.19,.8),V(-.05,.08,1)]]
};
const smooth=t=>t*t*(3-2*t);

const delta0=new THREE.Quaternion(),none=new THREE.Quaternion(),ja=V(0,0,0),jb=V(0,0,0),jc=V(0,0,0),jq=new THREE.Quaternion(),jr=new THREE.Quaternion();
// Turn a bone by a rotation given in world space.
export function twist(bone,delta){
 bone.getWorldQuaternion(jq);bone.parent.getWorldQuaternion(jr);
 bone.quaternion.copy(jr.invert().multiply(delta).multiply(jq));bone.updateMatrixWorld(true);
}
// Bend an arm until the hand reaches the target.
export function reach([upper,lower,hand],target,weight){
 if(!hand||weight<=0)return;
 for(let i=0;i<10;i++)for(const joint of[lower,upper]){
  joint.getWorldPosition(ja);hand.getWorldPosition(jb).sub(ja).normalize();jc.copy(target).sub(ja).normalize();
  delta0.setFromUnitVectors(jb,jc);if(weight<1)delta0.slerp(none,1-weight*.6);twist(joint,delta0);
 }
}

// Which way does the blade or staff run, seen from the hand?
export function tipOf(hand,weapon){
 hand.updateWorldMatrix(true,true);
 const box=new THREE.Box3(),inverse=new THREE.Matrix4().copy(hand.matrixWorld).invert();
 weapon.traverse(o=>{if(!o.isMesh)return;o.geometry.computeBoundingBox();box.union(o.geometry.boundingBox.clone().applyMatrix4(inverse.clone().multiply(o.matrixWorld)));});
 const size=box.getSize(new THREE.Vector3()),axis=size.x>size.y&&size.x>size.z?"x":size.y>size.z?"y":"z",tip=new THREE.Vector3();
 tip[axis]=Math.abs(box.max[axis])>Math.abs(box.min[axis])?1:-1;return tip;
}

export function createFirstPerson(){
 let rigged=null,rig=null,sip=0,grab=0,swingClock=0,wasSwinging=false,bob=0;
 const saved=[],a=V(0,0,0),b=V(0,0,0),q=new THREE.Quaternion(),delta=new THREE.Quaternion();
 const bottle=new THREE.Group();
 {const glass=new THREE.MeshLambertMaterial({color:0xc8362f,emissive:0x40100c}),cork=new THREE.MeshLambertMaterial({color:0x8a6a42});
  const belly=new THREE.Mesh(new THREE.SphereGeometry(.055,10,8),glass),neck=new THREE.Mesh(new THREE.CylinderGeometry(.018,.022,.07,8),glass),stop=new THREE.Mesh(new THREE.CylinderGeometry(.022,.02,.03,8),cork);
  neck.position.y=.07;stop.position.y=.115;bottle.add(belly,neck,stop);}

 function setup(hero){
  const get=n=>hero.root.getObjectByName(n);
  rigged=hero;rig={head:get("Head"),right:["upperarm_r","lowerarm_r","hand_r"].map(get),left:["upperarm_l","lowerarm_l","hand_l"].map(get),weapon:get("Sword")||get("Staff"),tip:null,eye:1.6};
  hero.root.updateMatrixWorld(true);
  if(rig.head){rig.head.getWorldPosition(a);hero.root.getWorldPosition(b);rig.eye=a.y-b.y+.1;}
  const hand=rig.right[2];
  if(rig.weapon&&hand){
   rig.tip=tipOf(hand,rig.weapon);rig.size=rig.weapon.scale.clone();
  }
 }
 function keep(bones){for(const o of bones)if(o)saved.push([o,o.quaternion.clone()]);}

 return {
  drink(){sip=1.3;},
  grab(){grab=.7;},
  eye(hero){if(!hero)return 1.6;if(hero!==rigged){this.restore();setup(hero);}return rig.eye;},
  // Call before the animation runs, so it starts from a clean pose.
  restore(){for(const [o,quat] of saved)o.quaternion.copy(quat);saved.length=0;rig?.head?.scale.setScalar(1);if(rig?.size)rig.weapon.scale.copy(rig.size);},
  pose({hero,kind,camera,player,yaw,first,swinging,duration,moving,down,dt,lying,armed=true,lantern}){
   if(!hero)return;if(hero!==rigged)setup(hero);
   sip=Math.max(0,sip-dt);grab=Math.max(0,grab-dt);
   if(swinging&&!wasSwinging)swingClock=0;wasSwinging=swinging;swingClock+=dt;
   if(first&&rig.head)rig.head.scale.setScalar(.001);
   // Held close to the eye, a full-size blade would fill a phone screen.
   if(first&&rig.size)rig.weapon.scale.copy(rig.size).multiplyScalar(.68);
   if(bottle.parent)bottle.removeFromParent();
   if(down)return;
   // The hand may be holding something other than what you set out with.
   const held=hero.root.getObjectByName("Knife_Held");const blade=held?.visible?held:rig.weapon;
   if(lying)return;
   hero.root.updateMatrixWorld(true);
   // The view the hands follow: where you look, or where the body faces.
   const tilt=first?camera.rotation.x:0;
   const view=new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.max(-.45,tilt),yaw,0,"YXZ"));
   const eye=first?camera.position:V(player.x,player.y+rig.eye,player.z);
   const world=p=>V(p.x,p.y,-p.z).applyQuaternion(view).add(eye),aim=p=>V(p.x,p.y,-p.z).normalize().applyQuaternion(view);
   // Look right down and your arms hang by your sides, out of the way of your legs.
   const look=first?THREE.MathUtils.clamp((tilt+.95)/.35,0,1):0;
   const rest=REST[kind]||REST.knight,swing=SWINGS[kind]||SWINGS.knight;
   const progress=Math.min(1,swingClock/Math.max(.3,duration));
   const attacking=swinging&&progress<1;
   if((first&&look>0)||(first&&attacking)){
    let pos=rest[0],dir=rest[1];
    if(attacking){
     const keys=[[0,rest[0],rest[1]],...swing,[1,rest[0],rest[1]]];
     let i=0;while(progress>keys[i+1][0])i++;
     const t=smooth((progress-keys[i][0])/(keys[i+1][0]-keys[i][0]));
     pos=keys[i][1].clone().lerp(keys[i+1][1],t);dir=keys[i][2].clone().lerp(keys[i+1][2],t);
    }
    bob+=dt*(moving?9:1.6);
    pos=pos.clone();pos.y+=Math.sin(bob)*(moving?.018:.006);pos.x+=Math.cos(bob*.5)*(moving?.012:0);
    if(grab>0){const k=Math.sin(Math.PI*(1-grab/.7));pos.lerp(V(.06,-.22,.78),k);}
    const weight=attacking?1:look;
    keep(rig.right);reach(rig.right,world(pos),weight);
    if(armed&&blade&&rig.tip){const hand=rig.right[2];hand.getWorldQuaternion(q);a.copy(rig.tip).applyQuaternion(q);delta.setFromUnitVectors(a,aim(dir));if(weight<1)delta.slerp(none,1-weight);twist(hand,delta);}
   }else if(grab>0&&!first){keep(rig.right);reach(rig.right,world(V(.15,-.55,.6)),Math.sin(Math.PI*(1-grab/.7)));}
   // A lantern is carried up and out, where it can light the way.
   if(lantern&&sip<=0){const up=first?look:1;keep(rig.left);reach(rig.left,world(V(-.14,first?.02:-.55,first?.8:.35)),up);}
   // Drinking: the free hand lifts the flask to your lips.
   if(sip>0){
    const k=Math.min(1,(1.3-sip)*3.5,sip*4);
    keep(rig.left);reach(rig.left,world(V(-.04,first?-.17:-.13,first?.34:.2)),k);
    const hand=rig.left[2];if(hand){hand.getWorldPosition(a);hero.root.parent?.parent?.add(bottle);bottle.position.copy(a);bottle.position.y+=.05;bottle.quaternion.copy(view);bottle.rotateX(k*.9);}
   }
  }
 };
}
