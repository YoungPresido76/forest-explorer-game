// Region chat: only people exploring the same region right now can hear each other.
// Transport lives in online.js: realtime inside Chillverse, browser tabs elsewhere.
import { openRoom, identity, hosted } from "./online.js";
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
const QUICK=["Hello!","Over here","Follow me","Need a hand?","Good hunting"];
const num=v=>Number.isFinite(v)&&Math.abs(v)<=1000;
const face=(url,name)=>{if(typeof url==="string"&&url.startsWith("https://")){const i=el("img","pfp");i.src=url;i.alt="";i.referrerPolicy="no-referrer";return i;}return el("span","pfp",(name||"?").slice(0,1).toUpperCase());};

export function createChat({onWaymark,toast,onCombat=()=>{}}){
 const me=Math.random().toString(36).slice(2,8);let name="Traveller "+me.slice(0,4).toUpperCase(),avatar=null,hero="";
 identity().then(who=>{if(who?.name)name=who.name.slice(0,20);avatar=who?.avatar||null;});
 const peers=new Map(),muted=new Set();
 let channel=null,room=null,label="",pos={x:0,z:0},state={d:0,h:0},sent="",beat=0,unread=0,last=0,shown=false;

 const button=el("button","round");button.id="chatBtn";button.setAttribute("aria-label","Region chat");
 button.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M4 5h16v11H11l-5 4v-4H4z"/></svg><small hidden></small>';
 document.querySelector("#hud").append(button);
 const sheet=el("section");sheet.id="chat";sheet.hidden=true;
 const head=el("header"),title=el("h2","","Chat"),count=el("small"),close=el("button","x","×");close.setAttribute("aria-label","Close chat");head.append(title,count,close);
 const here=el("div","peers"),log=el("div","log"),quick=el("div","quick"),form=el("form"),input=el("input"),send=el("button","send","Send"),share=el("button","share","Share position");
 input.maxLength=140;input.placeholder="Say something to this region";input.setAttribute("aria-label","Message");share.type="button";
 form.append(input,send);sheet.append(head,here,log,quick,share,form);document.body.append(sheet);
 const empty=()=>el("p","empty",hosted?"Only explorers in this region can see these messages.":"Only explorers in this region can see these messages. Here that means other tabs on this device.");

 const badge=()=>{const b=button.querySelector("small");b.hidden=!unread;b.textContent=unread>9?"9+":unread;};
 function roster(){
  count.textContent=`${label} · ${peers.size} other${peers.size===1?"":"s"} here`;
  here.replaceChildren(...[...peers].map(([id,p])=>{
   const row=el("div","peer"),find=el("button","find",`${p.name} · ${Math.round(p.x)}, ${Math.round(p.z)}`),mute=el("button","mute",muted.has(id)?"Unmute":"Mute");find.prepend(face(p.avatar,p.name));
   find.addEventListener("click",()=>{onWaymark(p.x,p.z);toggle(false);});
   mute.addEventListener("click",()=>{muted.has(id)?muted.delete(id):muted.add(id);roster();});
   row.append(find,mute);return row;}));
 }
 function add(who,text,at,mine,pic){
  log.querySelector(".empty")?.remove();
  const m=el("div","msg"+(mine?" me":""));const head=el("b","",mine?`${who} (you)`:who);head.prepend(face(pic,who));m.append(head,el("span","",text));
  if(at){const go=el("button","at",`Go to ${Math.round(at.x)}, ${Math.round(at.z)}`);go.addEventListener("click",()=>{onWaymark(at.x,at.z);toggle(false);});m.append(go);}
  log.append(m);while(log.children.length>60)log.firstChild.remove();log.scrollTop=log.scrollHeight;
 }
 const post=data=>channel?.postMessage({...data,id:me,name,avatar,hero});
 function hear({data}){
  if(!data||typeof data.id!=="string"||typeof data.name!=="string")return;
  const who=data.name.slice(0,20);
  if(data.type==="bye"){peers.delete(data.id);return roster();}
  if(data.type==="here"&&num(data.x)&&num(data.z)){const fresh=!peers.has(data.id);peers.set(data.id,{id:data.id,name:who,avatar:data.avatar,hero:String(data.hero||"").slice(0,30),x:data.x,z:data.z,down:!!data.d,indoors:!!data.h,seen:Date.now()});if(shown)roster();if(fresh)post({type:"here",...pos,...state});return;}
  if(data.type==="hit"||data.type==="hurt"){const from=peers.get(data.id);if(from&&typeof data.to==="string"&&Number.isFinite(data.amount)&&data.amount>0)onCombat(data,from,data.to===me);return;}
  if(data.type==="say"&&typeof data.text==="string"&&!muted.has(data.id)){
   const at=data.at&&num(data.at.x)&&num(data.at.z)?data.at:null;
   add(who,data.text.slice(0,140),at,false,data.avatar);if(!shown){unread++;badge();toast(`${who}: ${data.text.slice(0,60)}`);}}
 }
 function leave(){post({type:"bye"});channel?.close();channel=null;room=null;peers.clear();}
 function join(zone){
  leave();room=zone.id;label=zone.label;channel=openRoom(room);channel.onmessage=hear;
  log.replaceChildren(empty());unread=0;badge();post({type:"here",...pos,...state});roster();
 }
 function say(text,at){
  text=text.trim().slice(0,140);if(!text||!channel)return;
  if(Date.now()-last<1200)return toast("Slow down a moment.");
  last=Date.now();post({type:"say",text,at});add(name,text,at,true,avatar);
 }
 function toggle(next=!shown){shown=next;sheet.hidden=!shown;document.body.classList.toggle("chatting",shown);if(shown){unread=0;badge();roster();}else input.blur();}

 button.addEventListener("click",()=>toggle());close.addEventListener("click",()=>toggle(false));
 form.addEventListener("submit",e=>{e.preventDefault();say(input.value);input.value="";});
 for(const type of["keydown","keyup"])input.addEventListener(type,e=>e.stopPropagation());
 share.addEventListener("click",()=>say("I am here.",{x:Math.round(pos.x),z:Math.round(pos.z)}));
 for(const q of QUICK){const b=el("button","",q);b.addEventListener("click",()=>say(q));quick.append(b);}
 addEventListener("pagehide",leave);

 return {
  get peers(){return [...peers.values()];},
  send:(type,data)=>post({type,...data}),
  // Call every frame with the region you are standing in.
  update(x,z,zone,heroId,status={d:0,h:0}){
   hero=heroId||"";
   pos={x:Math.round(x),z:Math.round(z)};state=status;
   if(document.hidden)return;
   if(zone.id!==room)join(zone);
   // Alone, a rare heartbeat is enough: a newcomer announces itself and is answered.
   // With company, every second while moving and every five while still, and quicker up close.
   const now=Date.now(),spot=pos.x+","+pos.z+hero+state.d+state.h,close=[...peers.values()].some(p=>Math.hypot(p.x-pos.x,p.z-pos.z)<12);if(now-beat<(!peers.size?15000:spot===sent?5000:close?400:1000))return;beat=now;sent=spot;
   for(const [id,p] of peers)if(now-p.seen>16000)peers.delete(id);
   post({type:"here",...pos,...state});if(shown)roster();
  }
 };
}
