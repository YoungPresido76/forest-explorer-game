// Weather: clear spells, rising wind, mist and rain with the odd flash of lightning.
import * as THREE from "three";
import { zoneAt } from "./world.js";
import { time, windPower } from "./nature.js";

// rain, wind, fog, cloud: each from 0 to 1
export const SPELLS={clear:{rain:0,wind:.2,fog:0,cloud:0},windy:{rain:0,wind:1,fog:0,cloud:.35},fog:{rain:0,wind:.05,fog:1,cloud:.5},rain:{rain:1,wind:.7,fog:.3,cloud:1}};
const ORDER=["clear","windy","clear","rain","clear","fog"];
const DROPS=1400;

function rainfall(scene,houses){
 const p=new Float32Array(DROPS*6),end=new Float32Array(DROPS*2);
 for(let i=0;i<DROPS;i++){const q=[Math.random(),Math.random(),Math.random()];p.set([...q,...q],i*6);end[i*2+1]=1;}
 const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.BufferAttribute(p,3));g.setAttribute("end",new THREE.BufferAttribute(end,1));
 // Roofs keep the rain out: drops inside a house footprint are not drawn.
 const roofs=houses.map(h=>{const w=(h.rot%2?h.d:h.w)/2+.3,d=(h.rot%2?h.w:h.d)/2+.3;return new THREE.Vector4(h.x-w,h.z-d,h.x+w,h.z+d);});
 const u={windTime:time,player:{value:new THREE.Vector3()},amount:{value:0},slant:{value:0},light:{value:1},roofs:{value:roofs}};
 const lines=new THREE.LineSegments(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:u,
  vertexShader:`attribute float end;uniform float windTime,amount,slant;uniform vec3 player;uniform vec4 roofs[${roofs.length}];varying float a;
  void main(){
   float y=fract(position.y-windTime*(1.3+position.x*.4));
   vec2 at=mod(position.xz*26.+vec2(slant*-y*4.,0.)-player.xz+13.,26.)+player.xz-13.;
   vec3 q=vec3(at.x+end*slant*.18,player.y-1.+y*11.+end*.55,at.y);
   a=step(fract(position.x*91.7+position.z*47.3),amount);
   for(int i=0;i<${roofs.length};i++){vec4 r=roofs[i];if(at.x>r.x&&at.x<r.z&&at.y>r.y&&at.y<r.w&&q.y<player.y+6.)a=0.;}
   gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);
  }`,
  fragmentShader:`uniform float light;varying float a;void main(){if(a<.5)discard;gl_FragColor=vec4(vec3(.72,.8,.92)*light,.42);
   #include <colorspace_fragment>
  }`}));
 lines.frustumCulled=false;scene.add(lines);
 return (position,s,night)=>{lines.visible=s.rain>.02;u.player.value.copy(position);u.amount.value=s.rain;u.slant.value=s.wind*.8;u.light.value=1-.65*night;};
}

export function createWeather(scene,houses,mode="changing"){
 const rain=rainfall(scene,houses),now={...SPELLS.clear},state={rain:0,wind:.2,fog:0,cloud:0,flash:0,thunder:0};
 let spell=0,left=100,bolt=12;
 return {
  state,
  get mode(){return mode;},
  set mode(m){mode=m;},
  update(dt,player,{hour,night}){
   if(mode==="changing"&&(left-=dt)<0){spell=(spell+1)%ORDER.length;left=ORDER[spell]==="clear"?120+Math.random()*90:60+Math.random()*50;}
   const want={...SPELLS[mode==="changing"?ORDER[spell]:mode]};
   // Mist lies on the land at dawn, and never quite leaves the marsh.
   if(mode==="changing"){const dawn=Math.max(0,1-Math.abs(hour-.28)/.07),marsh=zoneAt(player.x,player.z).id==="marsh";want.fog=Math.max(want.fog,dawn*.7,marsh?.45:0);}
   const k=Math.min(1,dt*(mode==="changing"?.18:.9));
   for(const key in want){now[key]+=(want[key]-now[key])*k;state[key]=now[key];}
   windPower.value=.55+2.1*now.wind;
   state.flash=Math.max(0,state.flash-dt*4);
   if(now.rain>.6&&(bolt-=dt)<0){bolt=14+Math.random()*26;state.flash=1;state.thunder++;}
   rain(player,state,night);
  }
 };
}
