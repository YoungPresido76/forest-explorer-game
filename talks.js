// Branching conversations. Each topic: what you ask, what they answer, and optionally
// more (follow-ups) and when (what must be true before it can be asked).
const done=task=>s=>!!s.done?.[task], asked=id=>s=>!!s.asked?.[id];
const t=(id,ask,say,extra={})=>({id,ask,say,...extra});

export const TALKS={
 "Elder Maren":[
  t("maren_village","Tell me about Bramblewick.",["Nine households once. Fewer hearths now, but each one stubborn.","We were the first to settle this valley. The others came after, and went further."],{more:[
   t("maren_others","Where did the others go?",["North to Oakhollow Rise, among the pines. East to Mirefen. West to Gnarlwood, and south to Duskgorge.","Finish what is asked of you here, and the road to the next will open."]),
   t("maren_left","Why are there fewer hearths?",["Some left for easier ground. Some were taken by the things that walk at night.","We keep their doors unlocked. It seems the least we can do."])]}),
  t("maren_stones","What are the old stones?",["Ward stones. Four of them, one at each far edge of the valley.","My mother tended them, and hers before her. Find them, and you will understand why we still sleep."],{more:[
   t("maren_where","Where can I find them?",["Frostpine to the north, the Grove to the west, the Marsh to the east, and Sunfall to the south.","Do not go looking at night."])]}),
  t("maren_safe","Is it safe out there?",["Just outside the north gate, yes. No blade or fang does harm on that ground.","Past it, keep your eyes open. Not every traveller means you well."]),
  t("maren_trust","Do you think I belong here?",["You cut our wood, fed our table, watered our inn and drove the wolves off our doors.","Belonging is not something I grant, child. You have already done it."],{when:done("wolves")})
 ],
 "Borin the Smith":[
  t("borin_forge","What do you make here?",["Nails, mostly. Hinges. A blade when someone can pay for one.","Bring me tusks and pelts and I will pay fair."],{more:[
   t("borin_father","Who taught you?",["My father. That was his anvil, and this was his temper.","He said a smith who hurries makes work for the gravedigger."])]}),
  t("borin_wolves","What do you know about the wolves?",["They den across the stream, north-east. They used to keep to themselves.","Something has pushed them closer. I do not care for what could push a wolf."],{when:s=>!s.done?.wolves}),
  t("borin_after","Have the wolves stayed away?",["Not a howl near the gate. I slept till sunrise, first time in a month.","Keep that whetstone dry. I do not hand those out."],{when:done("wolves")}),
  t("borin_advice","Any advice for a fighter?",["Sharpen before you need to, not after.","And eat something. I have seen more folk felled by an empty belly than by orcs."])
 ],
 "Ilsa the Innkeeper":[
  t("ilsa_inn","How long have you run the inn?",["Since my mother's knees gave out. Her rule still stands: the door never locks.","You would be amazed who walks in at midnight."],{more:[
   t("ilsa_guest","Who was your strangest guest?",["A man who paid in moonstones. Lovely things. You cannot eat them.","He asked the road to Duskgorge and left before breakfast."])]}),
  t("ilsa_news","Heard anything lately?",["Tam swears the dead are restless by the marsh. Tam also swears his scales are honest.","Borin heard wolves close to the gate. Him I believe."]),
  t("ilsa_water","Is the trough holding up?",["Full to the brim, thanks to you. The stew has never been better.","Do not tell anyone it was only the water."],{when:done("water")}),
  t("ilsa_rest","Where can a traveller rest?",["North of the road stands the Players' Keep. Travellers gather there of an evening.","Some nights there is a fire. Especially after rain."])
 ],
 "Tam":[
  t("tam_trade","How is business?",["I count everything twice and gold three times. That should tell you.","Fresh stock at dawn, if you are the early sort."]),
  t("tam_potions","Do you sell anything unusual?",["Potions. Real ones, not Ilsa's cough syrup. They cost diamonds, not gold.","Health and strength that stay with you, and a shield that does not. Look under my wares."]),
  t("tam_borin","Do you get on with Borin?",["He snores through the wall. I have raised it. He has raised a hammer.","Best neighbour I ever had. If you tell him, I will raise my prices."],{more:[
   t("tam_secret","Your secret is safe.",["Good. There is no discount for that, mind."])]})
 ],
 "Sylwen":[
  t("sylwen_road","Where have you travelled?",["Every road in Verdanne, and back again. I carry salt, needles and news.","The news weighs the least and sells the best."],{more:[
   t("sylwen_marsh","What is Mirefen like?",["Reeds taller than you, lamps that must not go out, and water that remembers your face.","Wear boots you do not love."]),
   t("sylwen_gorge","What is Duskgorge like?",["Rock, ore and long shadows. The folk there speak little and dig much.","It is the last village for a reason."])]}),
  t("sylwen_stones","Do you know anything about the ward stones?",["They are older than my grandmother, and she is old.","When all four are tended, travellers sleep soundly. Draw your own conclusions."]),
  t("sylwen_buy","What do you look for?",["Old silver, torn maps, keys that open nothing you know of.","Things with a story. I sell the story twice."])
 ],
 "Ghol":[
  t("ghol_work","What are you carrying?",["Box. Heavy box. Do not know what is inside. Did not ask.","Light pay. Good day anyway."]),
  t("ghol_orcs","Are you with the orcs in the grove?",["No. They are not my people. They smell wrong.","Something in grove turned them sour. Ghol left before it turned Ghol."],{more:[
   t("ghol_sour","What turned them?",["Ghol does not know. Ghol heard humming under the roots.","Small folk should not go digging there alone."])]}),
  t("ghol_home","Do you like it here?",["Small doors. Ghol bumps head every day.","Yes. Ghol likes it here."])
 ],
 "Arel":[
  t("arel_hunt","Any hunting tips?",["Crouch. Deer hear your knees before they see your face.","Come from downwind and do not rush the throw."]),
  t("arel_road","What is up the north road?",["The gate, the safe ground beyond it, then the long climb to the pines.","Oakhollow folk fell trees and trap. Polite, but they will judge your axe."]),
  t("arel_fed","Is the larder full now?",["Fuller than it has been since the thaw. Nessa even smiled.","Do not expect that twice."],{when:done("hunt")})
 ],
 "Nessa":[
  t("nessa_herd","How are the animals?",["Two cows, two horses, no sleep. The brown mare bites.","Latch the gate if you go poking about."],{more:[
   t("nessa_mare","Why does the mare bite?",["She was a wagon horse on the west road. Came home without the wagon, or the driver.","I do not blame her for being careful."])]}),
  t("nessa_crop","How is the harvest?",["Beds by the paddock do well. Soil is kinder this side of the stream.","Pull them late and the slugs send their thanks."],{when:s=>!s.done?.harvest}),
  t("nessa_after","Did the harvest keep?",["Every one, stored and dry. We will not go hungry this season.","You have gentle hands for someone carrying a blade."],{when:done("harvest")})
 ],
 "Cobb":[
  t("cobb_river","Is the fishing good?",["Fish do not bite when watched. So stop watching.","I caught one this big. Ate it. No proof."]),
  t("cobb_cabin","Who lived in the old cabin?",["The watcher. Kept a lamp in the window and a log of who passed.","One morning the door stood open and the bed was cold."],{more:[
   t("cobb_watcher","What do you think happened?",["He left in a hurry, if you ask me. Left his boots, mind.","Who hurries off without boots?"])]}),
  t("cobb_boots","About those boots...",["You have been thinking too. Nobody has claimed them.","I will not be the one to try them on."],{when:asked("cobb_watcher")})
 ]
};
export const open=(list,save)=>list.filter(x=>!x.when||x.when(save));
