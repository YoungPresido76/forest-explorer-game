// Living details: wind, dense grass, flowing rivers, bridges, drifting particles and ambient sound.
import * as THREE from "three";
import { RIVERS, PATHS, SIZE, WATER, heightAt, groundColor, pathDist, riverDist, zoneAt } from "./world.js";
import { VILLAGE, HOUSES } from "./village.js";
import { CENTRES } from "./verdanne.js";
import { LAKE } from "./realm.js";

export const time={value:0};
export const windPower={value:1};

// Sway anything instanced: the higher the vertex, the further it moves.
export function addWind(material,amount){
 material.onBeforeCompile=s=>{s.uniforms.windTime=time;s.uniforms.windPower=windPower;
  s.vertexShader="uniform float windTime,windPower;\n"+s.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
  #ifdef USE_INSTANCING
  float phase=instanceMatrix[3].x*.21+instanceMatrix[3].z*.17;
  float gust=.65+.35*sin(windTime*.5+phase*.3);
  float bend=${amount.toFixed(5)}*position.y*position.y*gust*windPower;
  transformed.x+=sin(windTime*1.6+phase)*bend;
  transformed.z+=cos(windTime*1.2+phase*1.3)*bend*.6;
  #endif`);};
 material.customProgramCacheKey=()=>"wind"+amount.toFixed(5);
}

const smooth=(a,b,v)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t);};
const LUSH={arch:[.5,.8],hall:[.2,.7],court:[.25,.7],keep:[.6,.8],vault:[.15,.6],hollow:[1,1],pines:[.6,.8],twisted:[.7,1.1],marsh:[.45,1.2],meadow:[1,1.45]}; // [density, height]

// One texture pair tells the grass shader where the ground is, what colour it is and where not to grow.
function groundMaps(){
 const N=512,data=new Uint16Array(N*N*4),tint=new Uint8Array(N*N*4),c=new THREE.Color(),half=THREE.DataUtils.toHalfFloat;
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){
  const x=((i+.5)/N-.5)*SIZE,z=((j+.5)/N-.5)*SIZE,h=heightAt(x,z),k=(j*N+i)*4;
  let [density,tall]=LUSH[zoneAt(x,z).id];
  density*=smooth(1.4,2.8,pathDist(x,z))*smooth(5,6.8,riverDist(x,z))*(1-smooth(5,9,h));
  if(!LAKE&&Math.hypot(x-VILLAGE.x,z-VILLAGE.z)<24){tall=.55;density*=smooth(5,11,Math.hypot(x-VILLAGE.x,z-VILLAGE.z));}
  if(!LAKE)for(const v of Object.values(CENTRES)){const d=Math.hypot(x-v.x,z-v.z);if(d<22){tall=.55;density*=smooth(4,10,d);}}
  if(!LAKE&&HOUSES.some(o=>Math.abs(x-o.x)<(o.rot%2?o.d:o.w)/2+.5&&Math.abs(z-o.z)<(o.rot%2?o.w:o.d)/2+.5))density=0;
  data[k]=half(h);data[k+1]=half(density);data[k+2]=half(tall);data[k+3]=half(1);
  groundColor(x,z,h,c).convertLinearToSRGB();tint.set([c.r*255,c.g*255,c.b*255,255],k);
 }
 const make=(d,type)=>{const t=new THREE.DataTexture(d,N,N,THREE.RGBAFormat,type);t.magFilter=t.minFilter=THREE.LinearFilter;t.needsUpdate=true;return t;};
 const colour=make(tint,THREE.UnsignedByteType);colour.colorSpace=THREE.SRGBColorSpace;
 return {info:make(data,THREE.HalfFloatType),colour};
}

const PATCH=42,TUFTS=15000;
function tuft(){
 const p=[],u=[],idx=[];let r=7;const rnd=()=>(r=(r*16807)%2147483647)/2147483647;
 for(let b=0;b<6;b++){
  const a=rnd()*6.28,ox=(rnd()-.5)*.55,oz=(rnd()-.5)*.55,h=.4+rnd()*.4,w=.055,lean=.08+rnd()*.2,cx=Math.cos(a),cz=Math.sin(a),n=p.length/3;
  for(const [t,width] of [[0,w],[.55,w*.75]])for(const s of[-1,1]){p.push(ox+cx*width*s-cz*lean*t*t,h*t,oz+cz*width*s+cx*lean*t*t);u.push(s,t);}
  p.push(ox-cz*lean,h,oz+cx*lean);u.push(0,1);
  idx.push(n,n+1,n+2,n+1,n+3,n+2,n+2,n+3,n+4);
 }
 const g=new THREE.InstancedBufferGeometry();
 g.setAttribute("position",new THREE.Float32BufferAttribute(p,3));g.setAttribute("uv",new THREE.Float32BufferAttribute(u,2));
 g.setAttribute("normal",new THREE.Float32BufferAttribute(p.map((_,i)=>i%3===1?1:0),3));g.setIndex(idx);
 // Jittered grid so tufts cover the patch evenly.
 const side=Math.ceil(Math.sqrt(TUFTS)),spot=new Float32Array(TUFTS*4);
 const order=[...Array(side*side).keys()];for(let i=order.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[order[i],order[j]]=[order[j],order[i]];}
 for(let i=0;i<TUFTS;i++){const n=order[i];spot.set([(n%side+rnd())/side*PATCH,(Math.floor(n/side)+rnd())/side*PATCH,rnd(),rnd()*6.28],i*4);}
 g.setAttribute("spot",new THREE.InstancedBufferAttribute(spot,4));g.instanceCount=TUFTS;
 return g;
}

export function createGrass(scene){
 const maps=groundMaps(),uniforms={windTime:time,windPower,player:{value:new THREE.Vector3()},info:{value:maps.info},tint:{value:maps.colour}};
 const material=new THREE.MeshLambertMaterial({side:THREE.DoubleSide});
 material.onBeforeCompile=s=>{Object.assign(s.uniforms,uniforms);
  s.vertexShader="attribute vec4 spot;uniform float windTime,windPower;uniform vec3 player;uniform sampler2D info,tint;varying vec3 vBlade;\n"+s.vertexShader.replace("#include <begin_vertex>",`
  vec2 at=mod(spot.xy-player.xz+${PATCH/2}.,${PATCH}.)+player.xz-${PATCH/2}.;
  vec2 st=at/${SIZE}.+.5;vec4 g=texture2D(info,st);
  float fade=1.-smoothstep(${PATCH*.34},${PATCH*.49},distance(at,player.xz));
  float size=step(spot.z,g.g)*fade*g.b*(.75+spot.z*.6);
  float c=cos(spot.w),s=sin(spot.w);
  vec3 transformed=vec3(position.x*c-position.z*s,position.y,position.x*s+position.z*c)*size;
  float t2=uv.y*uv.y;
  float wave=sin(windTime*1.9-at.x*.22-at.y*.16)+.45*sin(windTime*3.7+at.x*.9+at.y*.7);
  transformed.x+=wave*.16*windPower*t2*size;transformed.z+=wave*.09*windPower*t2*size;
  vec2 away=at-player.xz;float near=1.-smoothstep(.2,1.1,length(away));
  transformed.xz+=normalize(away+.001)*near*.45*uv.y;transformed.y*=1.-near*.4;
  transformed.xz+=at;transformed.y+=g.r-.03;
  float patchy=.9+.2*sin(at.x*.17)*sin(at.y*.13);
  vBlade=texture2D(tint,st).rgb*mix(.8,1.75,uv.y)*patchy*vec3(1.+.18*t2*spot.z,1.+.08*t2,1.);`);
  s.fragmentShader="varying vec3 vBlade;\n"+s.fragmentShader
   .replace("#include <color_fragment>","diffuseColor.rgb=vBlade;")
   .replace("#include <normal_fragment_begin>","#include <normal_fragment_begin>\nnormal=normalize(vNormal);");
 };
 const geometry=tuft(),mesh=new THREE.Mesh(geometry,material);mesh.frustumCulled=false;scene.add(mesh);
 let frames=0,elapsed=0;
 return (position,dt)=>{uniforms.player.value.copy(position);
  // Thin the grass on phones that cannot keep up.
  if(document.visibilityState==="visible"){frames++;elapsed+=dt;if(elapsed>4){if(frames/elapsed<27&&geometry.instanceCount>4000)geometry.instanceCount=Math.floor(geometry.instanceCount*.75);frames=elapsed=0;}}
 };
}

export const riverLight={value:1};
export function createRivers(scene){
 const material=new THREE.ShaderMaterial({fog:true,side:THREE.DoubleSide,uniforms:THREE.UniformsUtils.merge([THREE.UniformsLib.fog,{}]),
  vertexShader:`varying vec2 vUv;
  #include <fog_pars_vertex>
  void main(){vUv=uv;vec4 mvPosition=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mvPosition;
  #include <fog_vertex>
  }`,
  fragmentShader:`uniform float windTime,light;varying vec2 vUv;
  #include <fog_pars_fragment>
  float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
  void main(){
   float u=vUv.x,v=vUv.y,edge=abs(u);
   float a=noise(vec2(u*5.,v*.55-windTime*1.3)),b=noise(vec2(u*11.+3.,v*1.3-windTime*2.6));
   vec3 col=mix(vec3(.015,.09,.13),vec3(.08,.27,.3),smoothstep(.15,.8,edge+(a-.5)*.3));
   col+=vec3(.35,.5,.55)*smoothstep(.68,.9,b*.6+a*.4);
   float foam=smoothstep(.62,.8,edge+(b-.5)*.22);
   col=mix(col,vec3(.62,.74,.72),foam*.75);
   gl_FragColor=vec4(col*light,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   #include <fog_fragment>
  }`});
 material.uniforms.windTime=time;material.uniforms.light=riverLight;
 RIVERS.forEach((river,r)=>{
  const curve=new THREE.CatmullRomCurve3(river.map(([x,z])=>new THREE.Vector3(x,0,z))),pts=curve.getSpacedPoints(300),length=curve.getLength(),p=[],uv=[],idx=[];
  pts.forEach((s,i)=>{const a=pts[Math.max(0,i-1)],b=pts[Math.min(300,i+1)],dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz),y=WATER-r*.012,v=i/300*length;
   p.push(s.x-dz/l*6.5,y,s.z+dx/l*6.5,s.x+dz/l*6.5,y,s.z-dx/l*6.5);uv.push(-1,v,1,v);if(i<300){const n=i*2;idx.push(n,n+1,n+2,n+1,n+3,n+2);}});
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(p,3));g.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);
  scene.add(new THREE.Mesh(g,material));
 });
}

// Plank bridges wherever a trail meets a river.
const bridges=[];
export function createBridges(scene){
 const wood=new THREE.MeshLambertMaterial({color:0x7a5535}),dark=new THREE.MeshLambertMaterial({color:0x4d3422});
 for(const path of PATHS)for(let i=1;i<path.length;i++)for(const river of RIVERS)for(let j=1;j<river.length;j++){
  const [ax,az]=path[i-1],[bx,bz]=path[i],[cx,cz]=river[j-1],[dx,dz]=river[j],den=(bx-ax)*(dz-cz)-(bz-az)*(dx-cx);if(!den)continue;
  const t=((cx-ax)*(dz-cz)-(cz-az)*(dx-cx))/den,u=((cx-ax)*(bz-az)-(cz-az)*(bx-ax))/den;if(t<0||t>1||u<0||u>1)continue;
  const x=ax+(bx-ax)*t,z=az+(bz-az)*t,len=Math.hypot(bx-ax,bz-az),ux=(bx-ax)/len,uz=(bz-az)/len,bridge={x,z,ux,uz,half:7.5};bridges.push(bridge);
  const group=new THREE.Group();group.position.set(x,0,z);group.rotation.y=Math.atan2(ux,uz);scene.add(group);
  const part=(mat,w,h,d,px,py,pz)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(px,py,pz);group.add(m);};
  for(let s=-7.25;s<=7.3;s+=.5){const y=arch(s);part(wood,3.2,.14,.46,0,y-.07,s);if(Math.round((s+7.25)*2)%4===0)for(const side of[-1.5,1.5]){part(dark,.16,1,.16,side,y+.45,s);}}
  for(let s=-7;s<7;s+=1)for(const side of[-1.5,1.5])part(dark,.12,.12,1.05,side,arch(s+.5)+.9,s+.5);
 }
}
export const BRIDGES=bridges;
const arch=s=>.08+.75*Math.cos(s/7.5*Math.PI/2);
export function groundAt(x,z){
 for(const b of bridges){const dx=x-b.x,dz=z-b.z,s=dx*b.ux+dz*b.uz;if(Math.abs(s)<b.half&&Math.abs(dx*b.uz-dz*b.ux)<1.6)return Math.max(arch(s),heightAt(x,z));}
 return heightAt(x,z);
}

// Flagstones: every door in the village is joined to the road.
export function createFlags(scene){
 let r=91;const rnd=()=>(r=(r*16807)%2147483647)/2147483647;
 // [from, to, width in stones]
 const runs=[[[-45,31],[-45,53.9],2],[[-57.8,42],[-31.4,42],2],[[-58.2,41],[-55,41.7],2],[[-55,41.7],[-52,42],2],[[-31,43],[-34,42.3],2],
  [[-12,-12.8],[-11.6,-10],2],[[-11.6,-10],[-8,-8],2],[[-8,-8],[-3.5,-6],2],[[-3.5,-6],[-.2,-4],2]];
 const spots=[];
 for(const [[ax,az],[bx,bz],wide] of runs){
  const len=Math.hypot(bx-ax,bz-az),ux=(bx-ax)/len,uz=(bz-az)/len;
  for(let d=.3;d<len;d+=.62)for(let k=0;k<wide;k++){const side=(k-(wide-1)/2)*.66+(rnd()-.5)*.14,along=d+(k%2)*.3+(rnd()-.5)*.1;
   spots.push([ax+ux*along-uz*side,az+uz*along+ux*side,rnd()]);}
 }
 const geometry=new THREE.CylinderGeometry(.31,.34,.08,7),mesh=new THREE.InstancedMesh(geometry,new THREE.MeshLambertMaterial({color:0xffffff,flatShading:true}),spots.length);
 const m=new THREE.Matrix4(),q=new THREE.Quaternion(),up=new THREE.Vector3(0,1,0),c=new THREE.Color();
 spots.forEach(([x,z,k],i)=>{q.setFromAxisAngle(up,rnd()*6.28);
  m.compose(new THREE.Vector3(x,heightAt(x,z)+.015+rnd()*.02,z),q,new THREE.Vector3(.8+rnd()*.3,1,.75+rnd()*.3));
  mesh.setMatrixAt(i,m);mesh.setColorAt(i,c.setHex(0x958d7e).multiplyScalar(.82+k*.34));});
 scene.add(mesh);
}

// Pollen, snow and fireflies, chosen by zone.
const AIR={arch:[0xffb070,-.3,.14],hall:[0xaaaaaa,.3,.15],court:[0xc59bff,-.2,.17],keep:[0xffffff,.4,.12],vault:[0xff8a3a,-.5,.17],hollow:[0xfff2b0,.05,.13],pines:[0xffffff,.9,.14],twisted:[0xc59bff,-.2,.18],marsh:[0xbfff70,-.1,.2],meadow:[0xffd9e8,.25,.2]};
export function createAir(scene){
 const N=90,p=new Float32Array(N*3);for(let i=0;i<N*3;i++)p[i]=Math.random();
 const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.BufferAttribute(p,3));
 const u={windTime:time,player:{value:new THREE.Vector3()},color:{value:new THREE.Color()},fall:{value:0},size:{value:.1},fade:{value:0}};
 const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:u,
  vertexShader:`uniform float windTime,fall,size;uniform vec3 player;
  void main(){vec3 q=position*vec3(34.,7.,34.);
   q.x+=windTime*.7+sin(windTime*.8+position.z*40.);q.z+=cos(windTime*.6+position.x*40.);q.y-=windTime*fall;
   q.xz=mod(q.xz-player.xz+17.,34.)+player.xz-17.;q.y=mod(q.y,7.)+player.y+.2;
   vec4 mv=viewMatrix*vec4(q,1.);gl_Position=projectionMatrix*mv;gl_PointSize=min(9.,size*420./-mv.z);}`,
  fragmentShader:`uniform vec3 color;uniform float fade;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(color,fade*(1.-d*1.6));
   #include <colorspace_fragment>
  }`});
 const points=new THREE.Points(g,m);points.frustumCulled=false;scene.add(points);
 return (position,night)=>{const id=zoneAt(position.x,position.z).id,[c,fall,size]=AIR[id];u.player.value.copy(position);u.color.value.set(c);u.fall.value=fall;u.size.value=size*.6;
  // A few motes by day; fireflies come out after dark.
  u.fade.value=id==="pines"?.6*(1-night*.5):.12+.6*night;};
}

// Every sound is made in the browser, so there are no sound files to download.
export function createSound(){
 let ctx,windGain,windTone,waterGain,rainGain,cricketGain,master,on=false,nextCall=4,heard=0,noise;
 function start(){
  ctx=new (window.AudioContext||window.webkitAudioContext)();
  noise=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  master=ctx.createGain();master.connect(ctx.destination);
  const layer=(type,freq,q)=>{const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=noise;s.loop=true;f.type=type;f.frequency.value=freq;f.Q.value=q;g.gain.value=0;s.connect(f).connect(g).connect(master);s.start(0,Math.random()*3);return {g,f};};
  ({g:windGain,f:windTone}=layer("lowpass",420,.7));waterGain=layer("bandpass",1100,.6).g;rainGain=layer("highpass",1800,.3).g;
  // Crickets: a high tone chopped into quick chirps.
  const tone=ctx.createOscillator(),chop=ctx.createOscillator(),depth=ctx.createGain(),pulse=ctx.createGain();
  tone.frequency.value=4300;chop.type="square";chop.frequency.value=17;depth.gain.value=.5;pulse.gain.value=.5;
  cricketGain=ctx.createGain();cricketGain.gain.value=0;chop.connect(depth).connect(pulse.gain);tone.connect(pulse).connect(cricketGain).connect(master);tone.start();chop.start();
 }
 // One soft note that slides from one pitch to another.
 function note(from,to,at,length,level,type="sine"){
  const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+at;o.type=type;
  o.frequency.setValueAtTime(from,t);o.frequency.exponentialRampToValueAtTime(to,t+length);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(level,t+length*.2);g.gain.exponentialRampToValueAtTime(.001,t+length);
  o.connect(g).connect(master);o.start(t);o.stop(t+length+.05);
 }
 const owl=()=>{note(390,340,0,.45,.12);note(360,320,.6,.2,.09);note(360,310,.85,.55,.11);};
 const bird=()=>{const base=2200+Math.random()*1400;for(let i=0;i<2+Math.random()*4;i++)note(base,base*(1.15+Math.random()*.4),i*.13,.09,.05);};
 function thunder(){
  const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain(),t=ctx.currentTime+.8;s.buffer=noise;f.type="lowpass";f.frequency.value=170;
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.9,t+.15);g.gain.exponentialRampToValueAtTime(.001,t+3.2);s.connect(f).connect(g).connect(master);s.start(t);s.stop(t+3.3);
 }
 document.addEventListener("visibilitychange",()=>{if(ctx)document.visibilityState==="visible"&&on?ctx.resume():ctx.suspend();});
 return {
  toggle(){if(!ctx)start();on=!on;on?ctx.resume():ctx.suspend();return on;},
  update(position,dt,weather,night,indoors){if(!on)return;const now=ctx.currentTime,t=time.value,wall=indoors?.35:1;
   windGain.gain.setTargetAtTime(wall*(.04+.22*weather.wind)*(1+.45*Math.sin(t*.5)+.25*Math.sin(t*1.3)),now,.4);
   windTone.frequency.setTargetAtTime(280+520*weather.wind+90*Math.sin(t*.7),now,.5);
   waterGain.gain.setTargetAtTime(wall*.16*(1-smooth(4,24,riverDist(position.x,position.z))),now,.3);
   rainGain.gain.setTargetAtTime(weather.rain*(indoors?.06:.2),now,.6);
   cricketGain.gain.setTargetAtTime(night*(1-weather.rain)*wall*.012*(Math.sin(t*1.9)>-.3?1:0),now,.15);
   if((nextCall-=dt)<0){nextCall=5+Math.random()*9;if(weather.rain<.3&&!indoors)night>.6?owl():night<.3&&bird();}
   if(weather.thunder!==heard){heard=weather.thunder;thunder();}}
 };
}
