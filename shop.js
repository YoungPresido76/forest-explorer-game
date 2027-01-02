import { hooks } from "./tasks.js";
// Trading: what each neighbour sells, what they pay, and the counter you deal across.
export const GOODS={
 "Pell":{title:"Pell's Jetty",buys:["Wolf Pelt","Orc Tusk","Moonstone"],sells:[["Healing Draught",24,"keep",4],["Loaf of Bread",5,"keep",8],["Angler's Rod",60,"keep",1],["Miner's Pickaxe",70,"keep",1]]},
 "Ilsa the Innkeeper":{title:"The Bramble Inn",buys:["Wolf Pelt","Moonstone"],sells:[["Mug of Ale",4,"drink",12],["Hot Stew",9,"eat",5],["Healing Draught",22,"keep",2]]},
 "Borin the Smith":{title:"Borin's Forge",buys:["Orc Tusk","Wolf Pelt","Hunter's Knife","Iron Key"],sells:[["Healing Draught",26,"keep",1],["Hunter's Knife",40,"keep",1]]},
 "Old Bracken":{title:"Bracken's Basket",buys:["Wolf Pelt","Orc Tusk","Moonstone"],sells:[["Healing Draught",22,"keep",4],["Loaf of Bread",5,"keep",8]]},
 "Sister Anwe":{title:"The Chapel Shelf",buys:["Wolf Pelt","Orc Tusk","Moonstone"],sells:[["Healing Draught",24,"keep",4],["Loaf of Bread",5,"keep",8]]},
 "Hesk the Herbwife":{title:"Hesk's Remedies",buys:["Wolf Pelt","Orc Tusk","Moonstone"],sells:[["Healing Draught",24,"keep",4],["Loaf of Bread",5,"keep",8]]},
 "Pim the Shepherd":{title:"Pim's Saddlebag",buys:["Wolf Pelt","Orc Tusk","Moonstone"],sells:[["Healing Draught",26,"keep",4],["Loaf of Bread",5,"keep",8]]},
 "Sylwen":{title:"Sylwen's Pack",buys:["Old Silver Ring","Faded Map Scrap","Iron Key"],sells:[["Moonstone",80,"keep",1],["Healing Draught",24,"keep",2]]},
 "Tam":{title:"Tam's Stall",buys:["Old Silver Ring","Wolf Charm","Faded Map Scrap","Moonstone","Wolf Pelt","Orc Tusk"],sells:[["Loaf of Bread",5,"keep",8],["Carrot",2,"keep",12],["Lantern",30,"keep",1],["Healing Draught",20,"keep",3],["Woodsman's Axe",30,"keep",1],["Hunting Spear",45,"keep",1],["Wolf Charm",35,"keep",1]]}
};
export const PRICE={"Wolf Pelt":9,"Orc Tusk":16,"Old Silver Ring":30,"Iron Key":12,"Wolf Charm":18,"Faded Map Scrap":8,"Moonstone":45,"Hunter's Knife":20};

// Sold by one trader in every village, for Chillverse diamonds.
const POTION_SELLERS=["Tam","Old Bracken","Sister Anwe","Hesk the Herbwife","Pim the Shepherd"],POTION_PRICE=1000,POTION_CAP=10,SHIELD_PRICE=1000;
export function createShop({story,consume,toast}){
 const box=document.createElement("div");box.id="shop";box.setAttribute("role","dialog");box.hidden=true;document.body.append(box);
 const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
 let name=null,done=null,sure=null;
 function row(label,note,action,off,run){
  const r=el("div","trade"),what=el("span");what.append(el("b","",label),el("em","",note));
  const b=el("button","",action);b.disabled=off;b.addEventListener("click",()=>{run();render();});r.append(what,b);return r;
 }
 function render(){
  const g=GOODS[name],save=story.state,sheet=el("div","counter");
  const head=el("header");head.append(el("h2","",g.title),el("span","",`${save.gold} gold`));sheet.append(head,el("h3","","For sale"));
  for(const [item,price,use,stock] of g.sells){
   const left=story.stock(name,item,stock);
   sheet.append(row(item,left?`${price} gold, ${left} left`:"Sold out until dawn","Buy",!left||save.gold<price,()=>{
    if(!story.buy(name,item,price,use==="keep",stock))return;
    if(use==="keep")toast(`${item} added to your satchel.`);else consume(use,item);}));
  }
  const server=POTION_SELLERS.includes(name)&&hooks.server?.ready()?hooks.server:null;
  if(server){
   sheet.append(el("h3","",`Potions · ${server.diamonds()} diamonds`));
   const left=server.shield();
   for(const [kind,label,price] of[["health","Health potion",POTION_PRICE],["damage","Damage potion",POTION_PRICE],["shield","Shield potion",SHIELD_PRICE]]){
    const held=kind!=="shield"?server.stats()[kind]>=POTION_CAP:left>0;
    const note=kind==="shield"?(left?`Holding for ${Math.ceil(left/60000)} more min`:`${price} diamonds. Half harm for 10 minutes`):`${price} diamonds. +1 ${kind} for good (${server.stats()[kind]} of ${POTION_CAP})`;
    // Diamonds are real, so buying takes two taps.
    sheet.append(row(label,note,held?(kind==="shield"?"Active":"Max"):sure===kind?"Confirm":"Buy",held||server.diamonds()<price,()=>{
     if(sure!==kind){sure=kind;return;}sure=null;server.buy(kind).then(()=>{if(done)render();});}));}
  }
  sheet.append(el("h3","","They'll buy"));
  const mine=g.buys.filter(i=>save.items.includes(i));
  for(const item of mine){const n=save.items.filter(i=>i===item).length;sheet.append(row(item,`${PRICE[item]} gold, you have ${n}`,"Sell",false,()=>{story.sell(item,PRICE[item]);}));}
  if(!mine.length)sheet.append(el("p","",`Nothing of yours yet. They want: ${g.buys.join(", ")}.`));
  const leave=el("button","leave","Leave");leave.addEventListener("click",close);sheet.append(leave);
  box.replaceChildren(sheet);
 }
 function close(){sure=null;box.hidden=true;document.body.classList.remove("trading");const d=done;done=null;d?.();}
 addEventListener("keydown",e=>{if(e.code==="Escape"&&done)close();});
 return {open(who,after){name=who;done=after;render();box.hidden=false;document.body.classList.add("trading");},get busy(){return !!done;}};
}
