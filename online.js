// Takes region chat online when the game is served by Chillverse: same origin, so the
// player's existing login is already here. Anywhere else it stays between tabs.
const URL_="https://gnobzfxtxrtcxfhhfjni.supabase.co";
const KEY="sb_publishable_bW_sMNelNu6nviMIBWPiNQ_8ZiT4mLN"; // publishable: safe in the browser
export const hosted=location.pathname.includes("/exploration-3d/");

export const session=hosted?import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm").then(async({createClient})=>{
 const db=createClient(URL_,KEY);
 const {data}=await db.auth.getSession();if(!data.session)return null;
 const {data:row}=await db.from("profiles").select("username,avatar").eq("id",data.session.user.id).maybeSingle();
 await db.realtime.setAuth(data.session.access_token);
 db.auth.onAuthStateChange((_e,s)=>{if(s)db.realtime.setAuth(s.access_token);});
 return {db,id:data.session.user.id,name:row?.username||null,avatar:row?.avatar||null};
}).catch(e=>{console.warn("Online chat unavailable",e);return null;}):Promise.resolve(null);

export const identity=()=>session.then(s=>s&&{id:s.id,name:s.name,avatar:s.avatar});

// Same shape as a BroadcastChannel: postMessage, close, onmessage.
export function openRoom(region){
 let live=null,db=null,closed=false,joined=false,local=null;
 const room={onmessage:null,
  postMessage(data){if(local)local.postMessage(data);else if(joined)live.send({type:"broadcast",event:"m",payload:data});},
  close(){closed=true;joined=false;local?.close();if(live)db.removeChannel(live);}};
 session.then(s=>{
  if(closed)return;
  if(!s){if(typeof BroadcastChannel==="function"){local=new BroadcastChannel("forest-region-"+region);local.onmessage=e=>room.onmessage?.(e);}return;}
  db=s.db;live=db.channel("explore:"+region,{config:{private:true,broadcast:{self:false}}});
  live.on("broadcast",{event:"m"},({payload})=>room.onmessage?.({data:payload})).subscribe(status=>{joined=status==="SUBSCRIBED";});
 });
 return room;
}

// Shows "Exploring Verdanne" on the player's Chillverse profile while the game is on screen.
// Same presence channel the app uses; who may see it follows the player's privacy setting.
session.then(s=>{
 if(!s)return;
 const live=s.db.channel("user-activity:"+s.id,{config:{presence:{key:s.id}}}),since=Date.now();let joined=false;
 const show=()=>{if(joined)document.hidden?live.untrack():live.track({activity:"exploring",world:"Verdanne",since});};
 live.on("presence",{event:"sync"},()=>{}).subscribe(status=>{joined=status==="SUBSCRIBED";show();});
 document.addEventListener("visibilitychange",show);
});
