// The interface: the Ward Compass, world-anchored prompts, dialogue and the codex.
import * as THREE from "three";
import { ITEMS } from "./gear.js";
import { LIMIT, ZONES, worldImage, zoneAt } from "./world.js";
import { clockText } from "./tasks.js";
import { VILLAGES, villageAt, isOpen } from "./villages.js";
import { LAKE } from "./realm.js";

const $=s=>document.querySelector(s), el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;};
const store={get(k){try{return localStorage.getItem(k);}catch{return null;}},set(k,v){try{localStorage.setItem(k,v);}catch{}}};
const svg=d=>`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
export const ICONS={
 attack:'<path d="M5 19l3-3M4 15l5 5M8 16L19 5V3h-2L6 14"/>',
 talk:'<path d="M4 5h16v11H11l-5 4v-4H4z"/><path d="M8 10.5h.01M12 10.5h.01M16 10.5h.01"/>',
 open:'<path d="M4 11h16v8H4zM4 11c0-4 3-6 8-6s8 2 8 6M12 10v4"/>',
 inspect:'<path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="2.6"/>',
 jump:'<path d="M6 12l6-6 6 6M6 18l6-6 6 6"/>',
 flask:'<path d="M10 3h4M11 3v5l-5 9a3 3 0 003 4h6a3 3 0 003-4l-5-9V3M8 15h8"/>',
 codex:'<path d="M12 6C9 4 6 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zM12 6v14"/>',
 journey:'<path d="M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3z"/>',
 satchel:'<path d="M5 9h14l1 11H4zM9 9V6a3 3 0 016 0v3M10 13h4"/>',
 atlas:'<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14"/>',
 heroes:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 4-7 8-7s7 2 8 7"/>',
 settings:'<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
 ring:'<circle cx="12" cy="14" r="6"/><path d="M9 6l3-3 3 3-3 3z"/>',
 key:'<circle cx="8" cy="8" r="4"/><path d="M11 11l9 9M16 16l3-3"/>',
 charm:'<path d="M8 3l4 5 4-5M7 11l1 8 4 2 4-2 1-8-3 3-2-4-2 4z"/>',
 map:'<path d="M5 4h14l-2 4 2 5-2 7H6l1-6-2-4 2-3zM9 10l6 5M15 10l-6 5"/>',
 gem:'<path d="M7 4h10l4 6-9 11L3 10zM3 10h18M9 10l3 11 3-11-3-6z"/>',
 knife:'<path d="M4 20l5-5M7 13l4 4M10 14c6-3 9-7 10-11-4 1-8 4-11 10z"/>',
 token:'<path d="M12 2l8 5v10l-8 5-8-5V7z"/><path d="M12 7v10M8 10l4-3 4 3"/>',
 axe:'<path d="M5 21L16 7M12 5c3-3 7-2 8 1l-5 6c0-3-1-5-3-7z"/>',
 spear:'<path d="M4 20L15 9M14 5l7-2-2 7-3 1-3-3z"/>',
 stone:'<path d="M9 21l-2-14 5-5 5 5-2 14zM12 7v6"/>'
};
const HEROES={
 knight:["Sword and shield. Stands firm.",{Vigour:1,Strike:1,Reach:.18,Haste:.6}],
 mage:["Casts from a distance. Fragile.",{Vigour:.65,Strike:.9,Reach:1,Haste:.45}],
 rogue:["Twin blades. Quick to strike.",{Vigour:.77,Strike:.63,Reach:.16,Haste:1}],
 warden:["Sword in hand. Stands firm.",{Vigour:1,Strike:1,Reach:.18,Haste:.6}],
 seer:["Casts from a distance. Fragile.",{Vigour:.65,Strike:.9,Reach:1,Haste:.45}],
 stalker:["Ranger in green. Quick to strike.",{Vigour:.77,Strike:.63,Reach:.16,Haste:1}]
};
const GRID=24;
const title=name=>name.toLowerCase().replace(/(^|\s)\w/g,c=>c.toUpperCase());

export function createUI({story,combat,poi,heroes,onHero,onUse,onView,peers=()=>[]}){
 // ---- explored land (the atlas stays dark until you have walked there) ----
 const fogKey=LAKE?"forest-fog-lake":"forest-fog";let fog=store.get(fogKey);if(!fog||fog.length!==GRID*GRID)fog="0".repeat(GRID*GRID);
 const seen=[...fog];let fogDirty=false;
 function explore(x,z){
  const cell=2*LIMIT/GRID;
  for(let i=0;i<GRID;i++)for(let j=0;j<GRID;j++){if(seen[i*GRID+j]==="1")continue;if(Math.hypot((i+.5)*cell-LIMIT-x,(j+.5)*cell-LIMIT-z)<30){seen[i*GRID+j]="1";fogDirty=true;}}
  if(fogDirty){store.set(fogKey,seen.join(""));fogDirty=false;}
 }

 // ---- goals ----
 let mark=null;try{mark=JSON.parse(store.get("forest-mark"));}catch{}
 let followed=store.get("forest-follow"),waylightOn=store.get("forest-waylight")!=="off";
 const setMark=m=>{mark=m;store.set("forest-mark",JSON.stringify(m));};
 function goal(x,z){
  if(mark)return {id:"mark",title:"Your waymark",detail:"Set in the atlas",...mark};
  const list=story.objectives(x,z);return list.find(o=>o.id===followed)||list[0]||null;
 }

 // ---- toasts, zone names, rewards ----
 let toastTimer,bannerTimer,revealTimer;
 function toast(text,big){const t=$("#toast");t.textContent=text;t.classList.toggle("big",!!big);t.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove("show"),big?3600:2600);}
 function banner(name,sub){$("#bannerName").textContent=name;$("#bannerSub").textContent=sub||"";const b=$("#banner");b.classList.remove("show");void b.offsetWidth;b.classList.add("show");clearTimeout(bannerTimer);bannerTimer=setTimeout(()=>b.classList.remove("show"),3400);}
 function reveal(item,gold){
  $("#revealIcon").innerHTML=svg(ICONS[ITEMS[item]?.icon||"gem"]);$("#revealName").textContent=item;$("#revealGold").textContent=`and ${gold} gold`;
  const r=$("#reveal");r.classList.remove("show");void r.offsetWidth;r.classList.add("show");clearTimeout(revealTimer);revealTimer=setTimeout(()=>r.classList.remove("show"),3000);
 }
 $("#reveal").addEventListener("click",()=>$("#reveal").classList.remove("show"));

 // ---- dialogue ----
 let talk=null,typer;
 const box=el("div");box.id="dialogueChoices";$("#dialogue .speech-foot").before(box);
 function line(){
  const {lines,i,choices}=talk,full=lines[i],p=$("#dialogueText"),last=i===lines.length-1;let n=0;clearInterval(typer);
  p.setAttribute("aria-label",full);p.textContent="";talk.typing=true;
  typer=setInterval(()=>{p.textContent=full.slice(0,n+=2);if(n>=full.length){clearInterval(typer);talk.typing=false;}},24);
  $("#dialogueNext").textContent=last?"Farewell":"Continue";
  $("#dialoguePips").replaceChildren(...lines.map((_,k)=>el("i",k<=i?"on":"")));
  box.replaceChildren(...(last&&choices?choices:[]).map((c,k)=>{const b=el("button",c.seen?"seen":"");b.type="button";b.textContent=c.label;b.addEventListener("click",e=>{e.stopPropagation();choose(k);});return b;}));
  // A mouse held for looking around is let go, so a reply can be clicked.
  if(box.childElementCount)document.exitPointerLock?.();
 }
 function finish(wares){const {done}=talk;talk=null;box.replaceChildren();document.body.classList.remove("talking");done(wares);}
 function choose(k){
  const picked=talk?.choices?.[k];if(!picked||talk.i<talk.lines.length-1)return;
  const next=picked.pick();if(next.wares)return finish(next.wares);
  talk.lines=next.lines;talk.choices=next.choices;talk.i=0;line();
 }
 function converse(name,lines,done,choices=null){talk={lines,done,choices,i:0};$("#dialogueName").textContent=name;document.body.classList.add("talking");line();}
 $("#dialogue").addEventListener("click",e=>{
  if(!talk)return;
  if(talk.typing){clearInterval(typer);talk.typing=false;$("#dialogueText").textContent=talk.lines[talk.i];return;}
  if(talk.i<talk.lines.length-1){talk.i++;return line();}
  // With replies on screen, only the Farewell button leaves.
  if(!talk.choices||e.target.id==="dialogueNext")finish();
 });
 // Keys 1 to 9 pick a reply, Escape says farewell.
 addEventListener("keydown",e=>{if(!talk)return;if(/^Digit[1-9]$/.test(e.code))choose(Number(e.code.slice(5))-1);else if(e.code==="Escape"&&talk.choices&&talk.i===talk.lines.length-1)finish();});

 // ---- the Ward Compass ----
 const dial=$("#dial"),d=dial.getContext("2d"),S=320,C=S/2;dial.width=dial.height=S;
 function diamond(x,y,r,fill,strokeColor){d.beginPath();d.moveTo(x,y-r);d.lineTo(x+r*.72,y);d.lineTo(x,y+r);d.lineTo(x-r*.72,y);d.closePath();d.fillStyle=fill;d.fill();d.lineWidth=3;d.strokeStyle=strokeColor;d.stroke();}
 function drawDial(player,yaw,target,time){
  const world=worldImage(),k=world.width/(2*LIMIT),lens=104,range=38,scale=lens/range;
  d.clearRect(0,0,S,S);
  // Lens: the land around you, turned so that ahead is up.
  d.save();d.beginPath();d.arc(C,C,lens,0,7);d.clip();d.fillStyle="#0e1322";d.fillRect(0,0,S,S);
  d.translate(C,C);d.rotate(yaw);d.scale(scale/k,scale/k);d.drawImage(world,-(player.x+LIMIT)*k,-(player.z+LIMIT)*k);d.restore();
  const shade=d.createRadialGradient(C,C,lens*.45,C,C,lens);shade.addColorStop(0,"#0c0c1200");shade.addColorStop(1,"#0c0c12cc");d.fillStyle=shade;d.beginPath();d.arc(C,C,lens,0,7);d.fill();
  const rel=(x,z)=>{const dx=(x-player.x)*scale,dz=(z-player.z)*scale;return [dx*Math.cos(yaw)-dz*Math.sin(yaw),dx*Math.sin(yaw)+dz*Math.cos(yaw)];};
  const dot=(x,z,color,r)=>{const [a,b]=rel(x,z);if(Math.hypot(a,b)>lens-6)return;d.beginPath();d.arc(C+a,C+b,r,0,7);d.fillStyle=color;d.fill();};
  for(const p of poi)dot(p.x,p.z,"#ece3cc",4);for(const p of story.people)dot(p.x,p.z,"#ff9a3c",6);
  for(const f of combat.foes)dot(f.x,f.z,"#f0685a",f.alert?7:5);
  // You.
  d.fillStyle="#fff";d.strokeStyle="#0c0c12";d.lineWidth=3;d.beginPath();d.moveTo(C,C-13);d.lineTo(C+9,C+9);d.lineTo(C,C+4);d.lineTo(C-9,C+9);d.closePath();d.stroke();d.fill();
  // Health: the ring empties as you are wounded.
  const hp=combat.health,low=hp<.3;
  d.lineCap="round";d.lineWidth=13;d.strokeStyle="#0c0c12e6";d.beginPath();d.arc(C,C,lens+11,0,7);d.stroke();
  d.lineWidth=low?9+2*Math.sin(time*8):9;d.strokeStyle=low?"#ff6a55":"#e25b4a";d.beginPath();d.arc(C,C,lens+11,-Math.PI/2,-Math.PI/2+Math.PI*2*Math.max(.001,hp));d.stroke();
  d.lineWidth=2;d.strokeStyle="#ff9a3c";d.beginPath();d.arc(C,C,lens+19,0,7);d.stroke();d.beginPath();d.arc(C,C,lens+2,0,7);d.stroke();
  // Around the rim: north, the four ward stones at their true bearings, and your goal.
  const rim=(x,z,r)=>{const [a,b]=rel(x,z),len=Math.hypot(a,b)||1;return [C+a/len*r,C+b/len*r];};
  const [nx,ny]=rim(player.x,player.z-10,lens+32);d.font="700 24px Fira, sans-serif";d.textAlign="center";d.textBaseline="middle";d.lineWidth=5;d.strokeStyle="#0c0c12";d.strokeText("N",nx,ny);d.fillStyle="#ece3cc";d.fillText("N",nx,ny);
  for(const s of story.stones){const [x,y]=rim(s.x,s.z,lens+19),lit=story.state.seen.includes(s.id);
   if(lit){d.shadowColor="#7ff0d2";d.shadowBlur=18;}diamond(x,y,15,lit?"#7ff0d2":"#2a3248","#ff9a3c");d.shadowBlur=0;}
  if(target){const [a,b]=rel(target.x,target.z),inside=Math.hypot(a,b)<lens-10;
   const [x,y]=inside?[C+a,C+b]:rim(target.x,target.z,lens-3),pulse=1+.15*Math.sin(time*5);
   d.shadowColor="#7ff0d2";d.shadowBlur=16;diamond(x,y,14*pulse,"#7ff0d2","#0c0c12");d.shadowBlur=0;}
 }

 // ---- things pinned to the world ----
 const pins=$("#pins"),marks=new Map(),v=new THREE.Vector3();
 function place(node,camera,x,y,z){v.set(x,y,z).project(camera);const vis=v.z<1&&Math.abs(v.x)<1.1&&Math.abs(v.y)<1.1;node.hidden=!vis;if(vis)node.style.transform=`translate(${(v.x+1)/2*innerWidth}px,${(1-v.y)/2*innerHeight}px)`;}
 const tag=el("div","tag");tag.hidden=true;const tagBody=el("span"),tagName=el("b");tagBody.append(tagName);tag.append(tagBody);pins.append(tag);
 function damage(camera,x,y,z,amount,mine){const n=el("div","hit"+(mine?" mine":""));n.append(el("span","",(mine?"-":"")+amount));pins.append(n);place(n,camera,x+(Math.random()-.5)*.6,y,z);setTimeout(()=>n.remove(),800);}

 // ---- the action sigil ----
 const act=$("#actBtn");let mode="";
 function setMode(next,label){if(mode===next+label)return;mode=next+label;act.dataset.mode=next;$("#actIcon").innerHTML=svg(ICONS[next]);$("#actLabel").textContent=label;}

 // ---- the codex ----
 const codex=$("#codex");let tab="journey",open=false,chosen=null,here={x:0,z:0};
 const TITLES={journey:"Journey",satchel:"Satchel",atlas:"Atlas",heroes:"Heroes",settings:"Settings"};
 for(const b of codex.querySelectorAll("nav button")){b.innerHTML=svg(ICONS[b.dataset.tab])+`<span>${TITLES[b.dataset.tab]}</span>`;b.addEventListener("click",()=>show(b.dataset.tab));}
 function show(next){
  tab=next;$("#codexTitle").textContent=TITLES[tab];
  for(const b of codex.querySelectorAll("nav button"))b.setAttribute("aria-current",b.dataset.tab===tab);
  for(const p of codex.querySelectorAll(".pane"))p.hidden=p.dataset.pane!==tab;
  ({journey,satchel,atlas,heroes:roster,settings:()=>{}})[tab]();
 }
 function openCodex(next){if(talk)return;open=true;codex.classList.add("open");codex.setAttribute("aria-hidden","false");codex.inert=false;show(next||tab);$("#codexClose").focus({preventScroll:true});}
 function closeCodex(){open=false;codex.classList.remove("open");codex.setAttribute("aria-hidden","true");codex.inert=true;}
 codex.inert=true;
 $("#codexClose").addEventListener("click",closeCodex);$("#codexBtn").addEventListener("click",()=>openCodex());dial.addEventListener("click",()=>openCodex("atlas"));$("#objective").addEventListener("click",()=>openCodex("journey"));

 function journey(){
  const found=story.state.seen;
  for(const s of story.stones)$(`#ward-${s.id}`).classList.toggle("lit",found.includes(s.id));
  $("#wardCount").textContent=found.length;
  const current=goal(here.x,here.z),list=story.objectives(here.x,here.z).map(o=>{
   const b=el("button","task");b.setAttribute("aria-pressed",current?.id===o.id);
   b.append(el("b","",o.title),el("span","",o.detail),el("em","",current?.id===o.id?"Following":"Follow"));
   b.addEventListener("click",()=>{followed=o.id;store.set("forest-follow",o.id);setMark(null);journey();});return b;});
  if(mark){const b=el("button","task");b.setAttribute("aria-pressed","true");b.append(el("b","","Your waymark"),el("span","","Set in the atlas"),el("em","","Remove"));b.addEventListener("click",()=>{setMark(null);journey();});list.unshift(b);}
  for(const name of story.finished()){const p=el("p","done",name);list.push(p);}
  if(!list.length)list.push(el("p","empty","No tasks right now. Walk the trails and talk to people."));
  $("#tasks").replaceChildren(...list);
 }

 const WEAPON={warden:"Your sword",seer:"Your staff",stalker:"Your blade"};
 const label=name=>name==="Own Weapon"?WEAPON[heroes.current()]||"Your weapon":name;
 const KINDS={All:()=>true,Gear:i=>!!i.slot,Food:i=>!!i.use,Goods:i=>!i.slot&&!i.use};let filter="All";
 function satchel(){
  const counts={};for(const i of ["Own Weapon",...story.state.items])counts[i]=(counts[i]||0)+1;
  const held=story.worn(),worn=Object.values(held),names=Object.keys(counts).filter(n=>KINDS[filter](ITEMS[n]||{}));
  if(!names.includes(chosen))chosen=names[0];
  $("#purse").textContent=`${story.state.gold} gold`;
  $("#worn").replaceChildren(...[["Weapon",held.weapon],["Left hand",held.hand],["Charm",held.charm]].map(([slot,n])=>{const d=el("div","",n?label(n):"Empty");d.prepend(el("small","",slot));return d;}));
  $("#filters").replaceChildren(...Object.keys(KINDS).map(k=>{const b=el("button","",k);b.setAttribute("aria-pressed",k===filter);b.addEventListener("click",()=>{filter=k;satchel();});return b;}));
  $("#bag").replaceChildren(...names.map(name=>{const b=el("button","slot"+(worn.includes(name)?" worn":""));
   b.innerHTML=svg(ICONS[ITEMS[name]?.icon||"gem"]);b.append(el("span","",label(name)));if(counts[name]>1)b.append(el("small","",counts[name]));
   b.setAttribute("aria-pressed",name===chosen);b.addEventListener("click",()=>{chosen=name;satchel();});return b;}));
  if(!names.length)$("#bag").append(el("p","empty","Nothing here yet."));
  $("#detail").hidden=!chosen;if(!chosen)return;
  const item=ITEMS[chosen]||{},on=worn.includes(chosen);
  $("#itemName").textContent=label(chosen);
  $("#itemText").textContent=(on?"Equipped. ":"")+(item.text||"");
  const button=$("#useItem");button.hidden=!item.use&&!item.slot;button.textContent=item.use==="drink"?"Drink":item.use==="eat"?"Eat":on?"Unequip":"Equip";
 }
 $("#useItem").addEventListener("click",()=>{const item=ITEMS[chosen];if(item?.use)onUse(chosen);else story.toggle(chosen);satchel();});

 const atlasCanvas=$("#atlasMap"),a=atlasCanvas.getContext("2d");atlasCanvas.width=atlasCanvas.height=600;
 const to=n=>(n+LIMIT)/(2*LIMIT)*600;
 function atlas(){
  a.drawImage(worldImage(),0,0,600,600);
  const cell=600/GRID;
  for(let i=0;i<GRID;i++)for(let j=0;j<GRID;j++)if(seen[i*GRID+j]!=="1"){a.fillStyle="#0c0c12c4";a.fillRect(i*cell,j*cell,cell,cell);}
  a.font="italic 27px Cardo, serif";a.textAlign="center";a.textBaseline="middle";a.lineJoin="round";
  for(const zone of ZONES){const at={arch:[-80,28],hall:[-20,-100],court:[78,-84],keep:[92,58],vault:[0,120],hollow:[-2,-42],pines:[-4,-98],twisted:[-106,-18],marsh:[98,30],meadow:[2,92]}[zone.id],words=title(zone.name).split(" "),last=words.pop(),lines=[words.join(" "),last,...(!LAKE&&!isOpen(story.state,zone.id)?["(closed)"]:[])].filter(Boolean);
   lines.forEach((text,k)=>{const x=to(at[0]),y=to(at[1])+(k-(lines.length-1)/2)*28;a.lineWidth=5;a.strokeStyle="#0c0c12";a.strokeText(text,x,y);a.fillStyle="#ece3cc";a.fillText(text,x,y);});}
  const pin=(x,z,fill,r)=>{a.beginPath();a.moveTo(to(x),to(z)-r);a.lineTo(to(x)+r*.72,to(z));a.lineTo(to(x),to(z)+r);a.lineTo(to(x)-r*.72,to(z));a.closePath();a.fillStyle=fill;a.fill();a.lineWidth=3;a.strokeStyle="#0c0c12";a.stroke();};
  if(!LAKE)pin(-45,40,"#ff9a3c",14);
  const g=goal(here.x,here.z);if(g){pin(g.x,g.z,"#7ff0d2",12);a.beginPath();a.arc(to(g.x),to(g.z),20,0,7);a.lineWidth=3;a.strokeStyle="#7ff0d2";a.stroke();}
  a.beginPath();a.arc(to(here.x),to(here.z),9,0,7);a.fillStyle="#fff";a.fill();a.lineWidth=4;a.strokeStyle="#e25b4a";a.stroke();
  for(const p of peers())pin(p.x,p.z,"#ff6b00",11);
  $("#atlasYou").textContent=`You: ${Math.round(here.x)}, ${Math.round(here.z)}`;
  $("#atlasTap").textContent=mark?`Waymark: ${Math.round(mark.x)}, ${Math.round(mark.z)}`:"Tap to set a waymark";
  $("#clearMark").hidden=!mark;
 }
 atlasCanvas.addEventListener("click",e=>{const r=atlasCanvas.getBoundingClientRect(),n=v=>Math.round(v*2*LIMIT-LIMIT);setMark({x:n((e.clientX-r.left)/r.width),z:n((e.clientY-r.top)/r.height)});atlas();});
 $("#clearMark").addEventListener("click",()=>{setMark(null);atlas();});

 function roster(){
  const current=heroes.current();
  $("#roster").replaceChildren(...heroes.list().map(h=>{
   const [text,stats]=HEROES[h.id]||["",{}],b=el("button","hero");b.setAttribute("aria-pressed",h.id===current);
   b.append(el("b","",h.name),el("span","",text));
   const bars=el("dl");for(const [k,n] of Object.entries(stats)){const dd=el("dd"),i=el("i");i.style.width=n*100+"%";dd.append(i);bars.append(el("dt","",k),dd);}
   b.append(bars);b.addEventListener("click",async()=>{await onHero(h.id);roster();});return b;}));
 }

 $("#viewBtn").addEventListener("click",onView);
 const trail=$("#trailBtn"),trailLabel=()=>trail.textContent=waylightOn?"On":"Off";trailLabel();
 trail.addEventListener("click",()=>{waylightOn=!waylightOn;store.set("forest-waylight",waylightOn?"on":"off");trailLabel();});
 addEventListener("keydown",e=>{if(e.code==="Escape")closeCodex();if(e.code==="KeyM"||e.code==="Tab"&&!open){e.preventDefault();open?closeCodex():openCodex();}});
 $("#jumpBtn").innerHTML=svg(ICONS.jump);$("#healBtn").insertAdjacentHTML("afterbegin",svg(ICONS.flask));$("#codexBtn").innerHTML=svg(ICONS.codex);

 let place_="",slow=0,current=null,fallen=false;
 return {
  get open(){return open;},
  get goal(){return current;},
  get waylight(){return waylightOn;},
  toast,banner,reveal,converse,damage,closeCodex,
  waymark(x,z){setMark({x:Math.round(x),z:Math.round(z)});},
  update(dt,{player,yaw,camera,action,inside,time}){
   here={x:player.x,z:player.z};current=goal(player.x,player.z);
   if(mark&&Math.hypot(player.x-mark.x,player.z-mark.z)<5){setMark(null);toast("You reached your waymark.");}
   drawDial(player,yaw,current,time);
   const spot=`X ${Math.round(player.x)} · Z ${Math.round(player.z)}`;if($("#coords").textContent!==spot)$("#coords").textContent=spot;
   // Name the place when you arrive somewhere new.
   const z=zoneAt(player.x,player.z),name=inside?inside.name:LAKE?z.name:VILLAGES[villageAt(player.x,player.z)].toUpperCase();
   if(name!==place_){place_=name;$("#placeName").textContent=title(name);if(!inside&&!talk)banner(title(name));}
   const dist=current?Math.round(Math.hypot(current.x-player.x,current.z-player.z)):0;
   $("#goalTitle").textContent=current?.title||(story.resting?"Free time":"Wander freely");$("#goalDetail").textContent=current?current.detail:story.resting?`Next task in ${clockText(story.resting)}`:"";$("#goalDist").textContent=current&&dist>5?`${dist} paces`:"";
   // One button, many uses: fight when foes are close, otherwise do what is in reach.
   const danger=combat.foes.some(f=>Math.hypot(f.x-player.x,f.z-player.z)<6);
   let near=null;if(!action&&!danger)near=poi.find(p=>Math.hypot(player.x-p.x,player.z-p.z)<6);
   if(action&&!danger)setMode(action.kind,action.label);else if(near)setMode("inspect","Look");else setMode("attack","Attack");
   act.style.setProperty("--ready",combat.ready);
   if(action&&action.name&&!danger&&!talk){tagName.textContent=action.name;place(tag,camera,action.x,action.y,action.z);}else tag.hidden=true;
   for(const p of story.people){let m=marks.get(p.name);if(!m){m=el("div","news");m.append(el("span"));pins.append(m);marks.set(p.name,m);}
    if(story.hasNews(p.name)&&!talk&&action?.name!==p.name&&Math.hypot(player.x-p.x,player.z-p.z)<40)place(m,camera,p.x,p.root.position.y+2.7,p.z);else m.hidden=true;}
   const draughts=story.state.items.filter(i=>i==="Healing Draught").length,heal=$("#healBtn");heal.hidden=!draughts&&combat.health>=1;$("#healCount").textContent=draughts;
   $("#hurt").style.opacity=combat.down?.85:combat.hurting*.7;
   if(combat.down!==fallen){fallen=combat.down;document.body.classList.toggle("fallen",fallen);}
   if(fallen)$("#fallen span").textContent=`You will return in ${combat.respawnIn} s.`;
   dial.setAttribute("aria-label",`Health ${Math.ceil(combat.health*combat.maxHealth)} of ${combat.maxHealth}. Open atlas`);
   $("#healthText").textContent=`${Math.ceil(combat.health*combat.maxHealth)}`;
   if((slow+=dt)>.3){slow=0;explore(player.x,player.z);}
  },
  refresh(){if(open)show(tab);},
  nearPoi:(x,z)=>poi.find(p=>Math.hypot(x-p.x,z-p.z)<7)
 };
}
