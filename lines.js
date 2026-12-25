// Everything people say. Each pool is shuffled and used up before any line comes round again.
const bags=new Map();
export function draw(key,list){
 let bag=bags.get(key);
 if(!bag?.left.length){const left=list.map((_,i)=>i).sort(()=>Math.random()-.5);
  // Don't open the new round with the line that closed the last one.
  if(left.length>1&&left[left.length-1]===bag?.last)left.unshift(left.pop());
  bags.set(key,bag={left,last:bag?.last});}
 bag.last=bag.left.pop();return list[bag.last];
}
export const BARKS={
 excuse:["Excuse me.","Pardon, coming through.","Mind if I pass?","By your leave.","Room for one more?"],
 cross:["Move, will you!","Are you made of stone?","I haven't got all day!","Out of my road!"],
 bump:["Hey! Watch yourself.","Oi, careful!","That was my foot.","Easy there!"],
 linger:["Did you need something?","You're standing rather close.","Staring is rude, you know.","If you want to talk, talk."],
 blade:["Put that thing away!","Careful with that!","Not in the village!","You'll have someone's eye out."],
 drink:["Ahh. That's good.","To the old stones.","Better than last week's.","One more, then bed.","Your health."],
 sleep:["Zzz...","Mm... five more minutes.","Zzz... iron... zzz."]
};
// Short exchanges between neighbours: they take turns.
export const CHATS=[
 ["Morning.","Is it? So it is."],
 ["Any iron come through?","Not a nail."],
 ["The grove was loud last night.","I heard it too."],
 ["Seen the new traveller?","Armed to the teeth, that one."],
 ["River's running high.","Mind the bridge, then."],
 ["Bread's gone hard.","Dip it. It'll live."],
 ["My back is killing me.","You said that yesterday."],
 ["Wolves were close again.","Shut the gate after dusk."],
 ["Rain before long.","Your knee told you?"],
 ["You owe me an ale.","I owe half the valley."],
 ["Sleep well?","With that wind? No."],
 ["The stall's looking bare.","Buy something, then."]
];
// What each person has to say when there is no business pending.
export const CHATTER={
 "Elder Maren":{
  any:["The valley remembers who walks kindly in it.","My mother tended the stones before me. Her mother before her.","Listen at the grove's edge sometime. Don't go in.","There were nine households here once.","A closed door is not always unfriendly. Sometimes it's only night."],
  night:["You should be abed. So should I.","The dark is older than the stones. Keep a light."],
  rain:["Rain is good. The dead dislike wet ground."]},
 "Borin the Smith":{
  any:["Steel doesn't care who holds it. I do.","Sharpen before you need to, not after.","Orcs in the grove forge badly. Still cuts, mind.","Bring me tusks and pelts. I pay fair.","My anvil was my father's. So was my temper."],
  night:["Forge is banked. Talk is cheap, so talk.","An ale, a chair, and nobody asking for horseshoes."],
  rain:["Damp is the enemy. Oil your blade."]},
 "Ilsa the Innkeeper":{
  any:["Sit anywhere that isn't wet.","Ale's back. Don't ask where I got the barley.","The inn's door never locks. My mother's rule.","A man once paid me in moonstones. Lovely. Useless.","Eat something. You look like the marsh."],
  night:["Late one, is it? The stew's still warm.","Keep your voice down, some of us are drinking."],
  rain:["Shake off outside, love. Floors!"]},
 "Sylwen":{
  any:["I carry salt, needles and news. Mostly news.","Your valley smells of rain and old iron.","Elves don't haggle. We wait until you give up.","The stones here are older than my grandmother, and she is old."],
  night:["Sit by the fire. It costs nothing.","I sleep lightly. The wolves know it."]},
 "Ghol":{
 any:["I carry. I don't raid. Tell your friends.","The grove orcs are not my people. They smell wrong.","Heavy box. Light pay. Good day anyway.","You small folk build nice doors."],
  night:["Fire good. Ale better.","Ghol sings now. You may leave."]},
 "Arel":{
  any:["I walk the north road. Someone ought to.","Deer are skittish. Come slow.","Wolves past the second bend. Mind yourself.","The pines go quiet before snow."],
  night:["My feet are done for the day.","Keep your back to the fire and your eyes out."]},
 "Nessa":{
  any:["Two cows, two horses, no sleep.","The brown mare bites. She likes you, probably.","Latch the gate, if you're poking about.","Grass is good this year."],
  night:["The herd's settled. So am I.","Listen. Nothing. Lovely."]},
 "Cobb":{
  any:["Fish don't bite when watched. Stop watching.","Old watcher left in a hurry, if you ask me.","River took my best hat.","The bridge creaks. It's allowed to."],
  night:["Caught one this big. Ate it. No proof.","Stars are out. Clear tomorrow."]},
 "Tam":{
  any:["Buying? Selling? Staring? All welcome.","I count everything twice. Gold three times.","Sunfall flowers smell like honey.","I'd trade the whole stall for a dry pair of boots.","Stock comes in fresh at dawn."],
  night:["Stall's shut. My mouth isn't, apparently.","Borin snores. Don't tell him."],
  rain:["Everything's half price. Everything's also wet."]}
};
export const REACT={
 hurt:["You're bleeding on my floor. Sit, drink something.","Those wounds want tending before you wander off."],
 slayer:["Word is the dead are fewer. That's your doing?","You've been busy with that blade."],
 token:["Maren's token. She doesn't give those lightly."]
};
export const DOOR={
 "THE SMITHY":["Borin: Shoo! The forge is shut.","Borin: It's night. Break your own anvil.","Borin: Knock again and I bring the hammer."],
 "WEAVER'S COTTAGE":["Tam: No trade after dark. Go away!","Tam: I'm asleep. Very asleep.","Tam: Try the inn, they never close."],
 "ELDER'S HOUSE":["Maren: Come back with the sun, traveller.","Maren: Old bones need their rest.","Maren: Not tonight. Off you go."]
};
