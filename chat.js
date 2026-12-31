// Region chat: only people exploring the same region right now can hear each other.
// Transport is BroadcastChannel (tabs of one browser) until a server is connected;
// swap `open` for a realtime channel to take it online.
const open=room=>typeof BroadcastChannel==="function"?new BroadcastChannel("forest-region-"+room):{postMessage(){},close(){}};
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
const QUICK=["Hello!","Over here","Follow me","Need a hand?","Good hunting"];
const num=v=>Number.isFinite(v)&&Math.abs(v)<=1000;

export function createChat({onWaymark,toast}){
 const me=Math.random().toString(36).slice(2,8),name="Traveller "+me.slice(0,4).toUpperCase();
 const peers=new Map(),muted=new Set();
 let channel=null,room=null,label="",pos={x:0,z:0},beat=0,unread=0,last=0,shown=false;

 const button=el("button","round");button.id="chatBtn";button.setAttribute("aria-label","Region chat");
 button.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M4 5h16v11H11l-5 4v-4H4z"/></svg><small hidden></small>';
 document.querySelector("#hud").append(button);
 const sheet=el("section");sheet.id="chat";sheet.hidden=true;
 const head=el("header"),title=el("h2","","Chat"),count=el("small"),close=el("button","x","×");close.setAttribute("aria-label","Close chat");head.append(title,count,close);
 const here=el("div","peers"),log=el("div","log"),quick=el("div","quick"),form=el("form"),input=el("input"),send=el("button","send","Send"),share=el("button","share","Share position");
 input.maxLength=140;input.placeholder="Say something to this region";input.setAttribute("aria-label","Message");share.type="button";
 form.append(input,send);sheet.append(head,here,log,quick,share,form);document.body.append(sheet);
 const empty=()=>el("p","empty","Only explorers in this region can see these messages. For now that means other tabs on this device.");

 const badge=()=>{const b=button.querySelector("small");b.hidden=!unread;b.textContent=unread>9?"9+":unread;};
 function roster(){
  count.textContent=`${label} · ${peers.size} other${peers.size===1?"":"s"} here`;
  here.replaceChildren(...[...peers].map(([id,p])=>{
   const row=el("div","peer"),find=el("button","find",`${p.name} · ${Math.round(p.x)}, ${Math.round(p.z)}`),mute=el("button","mute",muted.has(id)?"Unmute":"Mute");
   find.addEventListener("click",()=>{onWaymark(p.x,p.z);toggle(false);});
   mute.addEventListener("click",()=>{muted.has(id)?muted.delete(id):muted.add(id);roster();});
   row.append(find,mute);return row;}));
 }
 function add(who,text,at,mine){
  log.querySelector(".empty")?.remove();
  const m=el("div","msg"+(mine?" me":""));m.append(el("b","",who),el("span","",text));
  if(at){const go=el("button","at",`Go to ${Math.round(at.x)}, ${Math.round(at.z)}`);go.addEventListener("click",()=>{onWaymark(at.x,at.z);toggle(false);});m.append(go);}
  log.append(m);while(log.children.length>60)log.firstChild.remove();log.scrollTop=log.scrollHeight;
 }
 const post=data=>channel?.postMessage({...data,id:me,name});
 function hear({data}){
  if(!data||typeof data.id!=="string"||typeof data.name!=="string")return;
  const who=data.name.slice(0,20);
  if(data.type==="bye"){peers.delete(data.id);return roster();}
  if(data.type==="here"&&num(data.x)&&num(data.z)){const fresh=!peers.has(data.id);peers.set(data.id,{name:who,x:data.x,z:data.z,seen:Date.now()});roster();if(fresh)post({type:"here",...pos});return;}
  if(data.type==="say"&&typeof data.text==="string"&&!muted.has(data.id)){
   const at=data.at&&num(data.at.x)&&num(data.at.z)?data.at:null;
   add(who,data.text.slice(0,140),at);if(!shown){unread++;badge();toast(`${who}: ${data.text.slice(0,60)}`);}}
 }
 function leave(){post({type:"bye"});channel?.close();channel=null;room=null;peers.clear();}
 function join(zone){
  leave();room=zone.id;label=zone.label;channel=open(room);channel.onmessage=hear;
  log.replaceChildren(empty());unread=0;badge();post({type:"here",...pos});roster();
 }
 function say(text,at){
  text=text.trim().slice(0,140);if(!text||!channel)return;
  if(Date.now()-last<1200)return toast("Slow down a moment.");
  last=Date.now();post({type:"say",text,at});add("You",text,at,true);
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
  // Call every frame with the region you are standing in.
  update(x,z,zone){
   pos={x:Math.round(x),z:Math.round(z)};
   if(document.hidden)return;
   if(zone.id!==room)join(zone);
   const now=Date.now();if(now-beat<2000)return;beat=now;
   for(const [id,p] of peers)if(now-p.seen>6000)peers.delete(id);
   post({type:"here",...pos});if(shown)roster();
  }
 };
}
