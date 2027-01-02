// What you are carrying for a task, held in the left hand.
import * as THREE from "three";
export function createCarried(scene){
 const mat=c=>new THREE.MeshLambertMaterial({color:c,side:THREE.DoubleSide}),wood=mat(0x7a5230),iron=mat(0x3c3a3a);
 const add=(g,geo,m,y)=>{const o=new THREE.Mesh(geo,m);o.position.y=y;g.add(o);return o;};
 const bucket=new THREE.Group();
 add(bucket,new THREE.CylinderGeometry(.16,.12,.26,12,1,true),wood,-.24);add(bucket,new THREE.CircleGeometry(.12,12).rotateX(-Math.PI/2),wood,-.37);
 add(bucket,new THREE.CircleGeometry(.15,12).rotateX(-Math.PI/2),mat(0x4f9fb8),-.14);add(bucket,new THREE.TorusGeometry(.15,.01,6,16,Math.PI),iron,-.11);
 add(bucket,new THREE.TorusGeometry(.148,.012,6,16).rotateX(Math.PI/2),iron,-.18);
 const peat=new THREE.Group();for(let i=0;i<3;i++)add(peat,new THREE.BoxGeometry(.34,.09,.18),mat(0x3a2a1c),-.12-i*.095);
 scene.add(bucket,peat);
 const at=new THREE.Vector3();
 return (what,hero,view)=>{
  bucket.visible=what==="bucket";peat.visible=what==="peat";if(!what||!hero)return;
  const g=what==="peat"?peat:bucket;
  if(view.first){view.camera.updateMatrixWorld();view.camera.localToWorld(at.set(-.3,-.12,-.75));}
  else{hero.root.updateMatrixWorld(true);const hand=hero.root.getObjectByName("hand_l")||hero.root.getObjectByName("handl");if(!hand)return;hand.getWorldPosition(at);}
  g.position.copy(at);g.rotation.y=view.yaw;
 };
}
