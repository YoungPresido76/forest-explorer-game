// The sky: day and night, sun, moon, stars, drifting clouds, and lamps by the doors after dark.
import * as THREE from "three";
import { skyAt, heightAt } from "./world.js";
import { time } from "./nature.js";
import { LANTERNS, windowGlow } from "./village.js";

const DAY=600; // seconds for a full day and night
const PRESETS={flow:null,dawn:.265,day:.5,dusk:.735,night:0};
// hour (0..1), zenith, horizon, sun/moon light, its strength, ambient sky, ambient ground, ambient strength, night
const KEYS=[
 [0,   0x060c22,0x1f3055,0xaec4ff,1.15,0x8ba0e0,0x3c4356,1.6,1],
 [.21, 0x0b1430,0x2a3a62,0xaec4ff,.9, 0x8ba0e0,0x3c4356,1.6,1],
 [.265,0x3d5f9e,0xf0a478,0xffb27a,1.3,0xc4b4cc,0x55463c,1.5,.25],
 [.34, 0x3f86d8,0xbfdce8,0xfff0d4,2.0,0xdcecff,0x5c6440,1.9,0],
 [.5,  0x2f78d4,0xaed6ea,0xfff6e2,2.2,0xe4f2ff,0x5c6440,2.0,0],
 [.66, 0x3a7ccc,0xc4d8dc,0xffe9c0,2.0,0xdce8f4,0x5c6040,1.9,0],
 [.735,0x40427e,0xf28a50,0xff9a52,1.5,0xc8a0b4,0x503c34,1.5,.2],
 [.8,  0x101a40,0x3c3a66,0xaec4ff,.9, 0x8a94cc,0x3c4050,1.55,.95],
 [1,   0x060c22,0x1f3055,0xaec4ff,1.15,0x8ba0e0,0x3c4356,1.6,1]
];

export function createSky(scene,{hemi,sun,preset="flow"}){
 const c=()=>({value:new THREE.Color()});
 const u={windTime:time,zenith:c(),horizon:c(),glow:c(),sunDir:{value:new THREE.Vector3()},night:{value:0},cover:{value:.5}};
 const dome=new THREE.Mesh(new THREE.SphereGeometry(150,32,20),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:u,
  vertexShader:`varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform vec3 zenith,horizon,glow,sunDir;uniform float night,cover,windTime;varying vec3 d;
  float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
  float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*noise(p);p=p*2.03+17.1;a*=.5;}return v;}
  void main(){
   vec3 n=normalize(d);float up=max(n.y,0.);
   vec3 col=mix(horizon,zenith,pow(up,.6));
   float s=max(dot(n,sunDir),0.),m=max(dot(n,-sunDir),0.);
   col+=glow*(pow(s,10.)*.25*(1.-night)+smoothstep(.9990,.9994,s)*1.2);
   col+=vec3(.75,.8,.95)*(smoothstep(.9992,.9995,m)+pow(m,60.)*.18)*night;
   vec2 g=vec2(atan(n.z,n.x)*70.,n.y*110.),cell=floor(g);
   float star=step(.982,hash(cell))*smoothstep(.24,.04,length(fract(g)-.5))*(.6+.4*sin(windTime*2.+hash(cell+3.)*40.));
   col+=star*night*smoothstep(.02,.2,n.y);
   vec2 p=n.xz/(n.y+.18)*1.6+vec2(windTime*.012,windTime*.004);
   float f=fbm(p),cloud=smoothstep(1.-cover,1.-cover+.28,f)*smoothstep(.0,.12,n.y);
   vec3 white=mix(horizon*1.15+.12,vec3(1.),.55*(1.-night));white=mix(white,horizon*1.6+.03,night);
   white=mix(white,white*.78,smoothstep(.55,.85,f));
   col=mix(col,white,cloud*.92);
   gl_FragColor=vec4(col,1.);
   #include <colorspace_fragment>
  }`}));
 dome.renderOrder=-10;dome.frustumCulled=false;scene.add(dome);

 // Lamps: a glow by every door, and two real lights that move to the nearest ones.
 const glow=document.createElement("canvas");glow.width=glow.height=64;
 const g=glow.getContext("2d"),r=g.createRadialGradient(32,32,0,32,32,32);
 r.addColorStop(0,"rgba(255,235,180,1)");r.addColorStop(.18,"rgba(255,185,90,.85)");r.addColorStop(1,"rgba(255,140,50,0)");g.fillStyle=r;g.fillRect(0,0,64,64);
 const map=new THREE.CanvasTexture(glow),lamps=LANTERNS.map(({x,y,z})=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map,transparent:true,depthWrite:false,toneMapped:false,fog:false,blending:THREE.AdditiveBlending}));s.position.set(x,heightAt(x,z)+y,z);s.scale.setScalar(1.25);scene.add(s);return s;});
 const lights=[0,1].map(()=>{const l=new THREE.PointLight(0xffaa55,0,13,1.4);scene.add(l);return l;});

 let hour=+(localGet("forest-hour")??.36),mode=PRESETS[preset]===undefined?"flow":preset,since=0;
 const a=new THREE.Color(),b=new THREE.Color(),zone=new THREE.Color();
 const state={night:0,daylight:1,hour:.36,haze:new THREE.Color()};
 function localGet(k){try{return localStorage.getItem(k);}catch{return null;}}
 function mix(i,t,k,out){a.setHex(KEYS[i][k]);b.setHex(KEYS[i+1][k]);return out.copy(a).lerp(b,t);}
 return {
  state,
  get mode(){return mode;},
  set mode(m){mode=m;},
  // Sleep through the night. Does nothing by day, or when the hour is pinned.
  morning(){if(mode!=="flow"||(hour>=.27&&hour<=.755))return false;hour=.3;since=5;return true;},
  update(dt,camera,player,weather){
   if(mode==="flow"){hour=(hour+dt/DAY)%1;if((since+=dt)>5){since=0;try{localStorage.setItem("forest-hour",hour.toFixed(3));}catch{}}}
   const h=mode==="flow"?hour:PRESETS[mode];
   let i=0;while(h>KEYS[i+1][0])i++;
   const t=(h-KEYS[i][0])/(KEYS[i+1][0]-KEYS[i][0]),num=k=>KEYS[i][k]+(KEYS[i+1][k]-KEYS[i][k])*t,night=num(8);
   mix(i,t,1,u.zenith.value);mix(i,t,2,u.horizon.value);mix(i,t,3,sun.color);mix(i,t,3,u.glow.value);
   // Each land tints the horizon: violet over the grove, ashen over the marsh.
   skyAt(player.x,player.z,zone);const lum=.25+.75*(1-night);
   const eerie=Math.min(1,Math.max(0,(Math.hypot(player.x,player.z)-30)/50));
   u.horizon.value.lerp(zone.multiplyScalar(lum),eerie*.65);u.zenith.value.lerp(zone,eerie*.3);
   scene.fog.color.copy(u.horizon.value);state.haze.copy(u.horizon.value);state.hour=h;
   // You cannot see far in the dark.
   const {fog=0,rain=0,cloud=0,flash=0}=weather||{};
   // Cloud turns the sky grey; mist and rain close the view in.
   const lum2=.022+.6*(1-night),thick=1-.65*night; // mist adds less to an already dark nightzone.setRGB(lum2*.82,lum2*.9,lum2);
   const grey=Math.max(cloud*.7,fog*.85);
   u.horizon.value.lerp(zone,grey);u.zenith.value.lerp(zone.multiplyScalar(.7),grey);
   scene.fog.color.copy(u.horizon.value);state.haze.copy(u.horizon.value);
   scene.fog.near=(30-22*night)*(1-.85*fog*thick)*(1-.3*rain*thick);scene.fog.far=(88-54*night)*(1-.52*fog*thick)*(1-.22*rain*thick);
   sun.intensity=num(4)*(1-.6*grey);mix(i,t,5,hemi.color);mix(i,t,6,hemi.groundColor);hemi.intensity=num(7)*(1-.18*grey)+flash*flash*5;
   // Sun rises in the east (+x); the moon sits opposite and lights the night.
   const angle=(h-.25)*Math.PI*2;u.sunDir.value.set(Math.cos(angle),Math.sin(angle),.35).normalize();
   sun.position.copy(u.sunDir.value).multiplyScalar(60);if(sun.position.y<0)sun.position.multiplyScalar(-1);sun.position.y=Math.max(sun.position.y,12);
   u.night.value=state.night=night;state.daylight=(.3+.7*(1-night))*(1-.35*grey);
   u.cover.value=.47+.13*Math.sin(time.value*.011)+.4*Math.max(cloud,fog*.8);u.glow.value.multiplyScalar(1-grey);
   dome.position.copy(camera.position);
   lamps.forEach(s=>{s.visible=night>.15;s.material.opacity=night*(.85+.15*Math.sin(time.value*7+s.position.x));});
   windowGlow.opacity=night*.82;
   const near=[...LANTERNS].sort((p,q)=>Math.hypot(p.x-player.x,p.z-player.z)-Math.hypot(q.x-player.x,q.z-player.z));
   lights.forEach((l,k)=>{const {x,y,z}=near[k];l.position.set(x,heightAt(x,z)+y-.1,z);l.intensity=night*9;});
  }
 };
}
