// The other explorers in your region, drawn in the world.
export function createOthers({scene,heroList,build,groundAt,peers}){
 const shown=new Map();
 const play=(c,name)=>{const next=c.actions[name];if(!next||c.current===name)return;next.reset().fadeIn(.2).play();c.actions[c.current]?.fadeOut(.2);c.current=name;};
 const drop=id=>{const o=shown.get(id);if(o?.char)scene.remove(o.char.root);shown.delete(id);};
 function spawn(p){
  const def=heroList().find(h=>h.id===p.hero)||heroList()[0];if(!def)return;
  const o={hero:p.hero,char:null,x:p.x,z:p.z};shown.set(p.id,o);
  build(def).then(char=>{if(shown.get(p.id)!==o)return;o.char=char;scene.add(char.root);}).catch(e=>console.warn(e));
 }
 return {
  swing(id){const o=shown.get(id);if(o?.char){o.until=performance.now()+600;o.char.current=null;play(o.char,"attack");}},
  update(dt){
   const here=new Set();
   for(const p of peers()){
    here.add(p.id);let o=shown.get(p.id);
    if(o&&o.hero!==p.hero){drop(p.id);o=null;}
    if(!o){spawn(p);continue;}
    const dx=p.x-o.x,dz=p.z-o.z,far=Math.hypot(dx,dz),k=far>20?1:Math.min(1,dt*5);
    o.x+=dx*k;o.z+=dz*k;
    if(!o.char)continue;
    const {root,mixer}=o.char;root.position.set(o.x,groundAt(o.x,o.z),o.z);
    if(far>.25)root.rotation.y=Math.atan2(dx,dz);
    if(p.down)play(o.char,"Death_A");else if(!(o.until>performance.now()))play(o.char,far>2.5?"Running_A":far>.25?"Walking_A":"Idle");mixer.update(dt);
   }
   for(const id of[...shown.keys()])if(!here.has(id))drop(id);
  },
  // For the crosshair, so a player's name shows the same way a villager's does.
  targets(){return peers().flatMap(p=>{const o=shown.get(p.id);return o?.char?[{name:p.name,x:o.x,y:o.char.root.position.y+1.2,z:o.z}]:[];});}
 };
}
