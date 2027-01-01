// The four villages beyond Bramblewick: where they stand, who lives there and what they ask.
// Plain data only, so every other module can read it.
// Houses stand round a square, each door facing in: north, south, west, east.
const SIDES={n:[0,-13,0],s:[0,13,2],w:[-13,0,1],e:[13,0,3]};
const house=(v,side,name,w,d,wall,items,chimney=true)=>({village:v.id,side,name,x:v.x+SIDES[side][0],z:v.z+SIDES[side][1],rot:SIDES[side][2],w,d,wall,chimney,items,lanterns:[[0,-d/2+.2]]});
export const CENTRES={pines:{id:"pines",x:-28,z:-92},marsh:{id:"marsh",x:80,z:26},twisted:{id:"twisted",x:-91,z:-36},meadow:{id:"meadow",x:-30,z:114}};
const {pines:P,marsh:M,twisted:T,meadow:D}=CENTRES;

const table=(x,z)=>[["Table_Large",x,z],["Bench",x,z+.9],["Bench",x,z-.9],["CandleStick_Triple",x,z,.81]];
const bed=(x,z)=>[["Bed_Twin1",x,z],["Nightstand_Shelf",x+1.2,z-1.1]];
export const FAR_HOUSES=[
 house(P,"n","THE FORESTERS' HALL",6,8,"Plaster",[...table(-1.2,0),["Barrel",2.2,-3.2],["Barrel",1.3,-3.2],["Bookcase_2",-1.5,-3.6]]),
 house(P,"w","TRAPPER'S LODGE",4,6,"Plaster",[...bed(-.8,-1),["Crate_Wooden",1.2,-2.2],["Chair_1",1,1.2]]),
 house(P,"e","LAMPWRIGHT'S SHOP",4,4,"Plaster",[["Workbench",0,-1.4],["Stool",-1,.3],["CandleStick_Triple",1.2,.8]],false),
 house(P,"s","THE RISE COTTAGE",6,6,"Plaster",[...bed(-1.8,-1.6),...table(1,.8),["Cabinet",1.5,-2.5]]),
 house(M,"n","THE REEDHOUSE",6,6,"UnevenBrick",[...table(0,-.6),["Barrel",2.2,-2.2],["Pot_1",-2.2,-2.2],["Rope_1",-2.2,1]]),
 house(M,"w","THE FERRY HOUSE",4,6,"UnevenBrick",[...bed(-.8,-1.4),["Crate_Wooden",1.2,-2.2],["Bucket_Wooden_1",1.2,1.4]]),
 house(M,"e","PEATCUTTER'S HUT",4,4,"UnevenBrick",[...bed(-.8,-.5),["Stool",1,.6]],false),
 house(M,"s","THE QUIET CHAPEL",6,8,"UnevenBrick",[["Bench",-1.4,0],["Bench",1.4,0],["Bench",-1.4,1.6],["Bench",1.4,1.6],["CandleStick_Triple",-.8,-3],["CandleStick_Triple",.8,-3],["Banner_1",0,-3.6]],false),
 house(T,"n","HERBWIFE'S HOUSE",6,6,"UnevenBrick",[["Cauldron",0,-1.6],...table(-1.4,1),["Pot_1",2.2,-2.2],["Bookcase_2",1.2,-2.7]]),
 house(T,"w","CHARCOALER'S SHED",4,4,"UnevenBrick",[["Barrel",-1,-1.3],["Bag",.4,-1.4],["Crate_Wooden",1.1,-1.2],["Stool",0,.6]]),
 house(T,"e","MOTHER ILVA'S HOUSE",4,6,"Plaster",[...bed(-.8,-1.4),["Chair_1",1,1],["CandleStick_Triple",1.2,-1.8]]),
 house(T,"s","THE LAST LANTERN",6,8,"Plaster",[...table(-1.4,-1),...table(1.4,1.4),["Barrel",2.2,-3.2],["Barrel_Apples",1.2,-3.2],["Cabinet",-1.8,-3.5]]),
 house(D,"n","THE MINERS' HALL",6,8,"UnevenBrick",[...table(-1.4,0),...table(1.4,0),["Anvil_Log",-1.8,-3],["Crate_Wooden",2,-3.2]]),
 house(D,"w","SHEPHERD'S COTTAGE",4,6,"Plaster",[...bed(-.8,-1.4),["Bucket_Wooden_1",1.2,-1.5],["Stool",1,1]]),
 house(D,"e","BOWYER'S WORKSHOP",4,6,"Plaster",[["Workbench",0,-2.2],["WeaponStand",1.2,.4],["Barrel",-1.3,-1.8],["Stool",-1,.8]]),
 house(D,"s","GORGE WATCH HOUSE",6,6,"UnevenBrick",[...bed(-1.8,-1.6),...bed(1,-1.6),...table(0,1.2)])
];
export const FAR_PROPS=[
 ["Stall_Empty",P.x-4,P.z+1,1.57],["Prop_Wagon",P.x+4,P.z-2,.4],["Barrel",P.x+2,P.z-5,0],["Crate_Wooden",P.x-2,P.z-5,.3],
 ["Barrel",M.x-3,M.z-4,0],["Barrel",M.x-2.2,M.z-4.4,0],["Prop_Crate",M.x+4,M.z+3,.6],["Cauldron",M.x,M.z-2,0],
 ["Stall_Cart_Empty",T.x+3,T.z-3,.8],["Prop_Crate",T.x-4,T.z+2,0],["Barrel_Apples",T.x-3,T.z-4,0],
 ["Prop_Wagon",D.x-4,D.z-3,2.2],["Stall_Empty",D.x+4,D.z,-1.57],["Prop_Crate",D.x+1,D.z-5,.2],["FarmCrate_Apple",D.x+4,D.z+2,0]
];

// model: which character body; tint: their own colours. at: by day. home: after dark.
const who=(v,name,model,tint,dx,dz,hx,hz,chat)=>({village:v.id,name,model,tint,x:v.x+dx,z:v.z+dz,home:[v.x+hx,v.z+hz],chat});
export const FAR_PEOPLE=[
 who(P,"Hale the Forester","Cobb",0x9fd08a,-6,-6,-2,-8,["These oaks were old when my grandmother was young.","Listen before you fell one."]),
 who(P,"Wren the Trapper","Arel",0xe0b080,6,-6,-8,-1,["Deer on the south slope again.","Walk soft and you'll see more."]),
 who(P,"Old Bracken","Mage",0xc0d890,6,5,3,8,["Eat the brown ones. Never the white.","My knees say rain."]),
 who(P,"Sefa the Lampwright","Nessa",0xffd890,-6,5,8,1,["A lit path is a safe path.","Oil costs dearly this year."]),
 who(P,"Captain Orrin","Barbarian",0x9ab0e0,0,4,2,8,["The howling came closer last night.","Keep your blade dry."]),
 who(M,"Moll the Weaver","Nessa",0xb0c8a0,-6,-5,-2,-8,["Good reed bends. Bad reed snaps.","Mind the soft ground."]),
 who(M,"Dunn the Peatcutter","Barbarian",0xc09870,6,-5,8,1,["Peat burns slow and warm.","I've lost three boots to this bog."]),
 who(M,"Ysa the Ferrywoman","Sylwen",0x90c0d0,6,5,-8,2,["No lanterns, no crossing.","The mist keeps what it takes."]),
 who(M,"Garrick Bog-iron","Ghol",0xd0a890,-6,5,-8,-2,["Red water means iron.","Hit it like you mean it."]),
 who(M,"Sister Anwe","Mage",0xe8e8ff,0,4,1,8,["Not everything here rests.","Light a candle before you go."]),
 who(T,"Hesk the Herbwife","Rogue_Hooded",0x90d0b0,-6,-5,-2,-8,["The glowcaps hum if you listen.","Don't lick anything."]),
 who(T,"Tobin the Charcoaler","Cobb",0x9a8a80,6,-5,-8,1,["Dead wood makes the best coal.","Smoke gets into everything."]),
 who(T,"Mother Ilva","Mage",0xd0a0e0,6,5,8,1,["The stakes keep out more than beasts.","Your shadow looks tired."]),
 who(T,"Joss the Peddler","Rogue",0xe0c070,-6,5,2,8,["Everything has a price. Most have two.","My cart hates these roots."]),
 who(T,"Vora the Huntress","Arel",0xd08080,0,4,-2,8,["Orcs cook at dusk. Follow the smoke.","Never shoot what you can't find."]),
 who(D,"Brenna the Miner","Sylwen",0xd8a070,-6,-5,-2,-8,["The gorge sings when the vein is close.","Watch your footing."]),
 who(D,"Pim the Shepherd","Cobb",0xe8e0b0,6,-5,-8,1,["Counted my flock twice. Got two answers.","Sweet grass this side."]),
 who(D,"Rafe the Bowyer","Rogue",0x90b890,6,5,8,1,["Yew for the bow, ash for the arrow.","Patience strings it."]),
 who(D,"Old Cass","Mage",0xffb0a0,-6,5,1,8,["I've watched that gorge forty years.","Fires out means trouble in."]),
 who(D,"Warden Hollis","Barbarian",0xb8b8c8,0,4,3,8,["The pack leader is clever.","Nobody walks the gorge alone."])
];

// kind: pick, chop, mine, light, mend, collect (nodes) · carry (from one spot to another) · hunt · kill.
const corner=(v,cx,cz,list)=>list.map(([a,b])=>[v.x+cx+a,v.z+cz+b]);
const cluster=[[0,0],[2.4,.8],[-1.8,2],[1,-2.4],[-2.6,-1],[3,3]];
const ring=(v,r)=>[[r,-r],[-r,-r],[r,r],[-r,r]].map(([a,b])=>[v.x+a,v.z+b]);
export const FAR_TASKS={
 pines:[
  {id:"p_oak",giver:"Hale the Forester",kind:"chop",need:3,gold:60,item:"Healing Draught",title:"Fell the leaning oaks",unit:"oaks",noun:"Leaning oak",ask:"Welcome to Oakhollow Rise. Three oaks lean over our roofs. Bring them down.",tip:"Take my axe.",spots:corner(P,15,-15,cluster.slice(0,3))},
  {id:"p_deer",giver:"Wren the Trapper",kind:"hunt",need:2,gold:70,item:"Loaf of Bread",title:"Meat for the Rise",unit:"deer",ask:"The smoke racks are empty. Bring down 2 deer on our slopes.",tip:"Take my spear and stay low."},
  {id:"p_shroom",giver:"Old Bracken",kind:"pick",need:6,gold:60,item:"Loaf of Bread",title:"Mushrooms for the pot",unit:"mushrooms",noun:"Mushroom",ask:"My back won't bend. Pick 6 mushrooms from the north-west hollow.",tip:"Your hands will do.",spots:corner(P,-15,-15,cluster)},
  {id:"p_lamp",giver:"Sefa the Lampwright",kind:"light",need:4,gold:80,item:"Healing Draught",title:"Light the Rise",unit:"lamps",noun:"Path lamp",ask:"Four lamps mark the edges of the village. Light them all.",tip:"Your hands will do.",spots:ring(P,17)},
  {id:"p_wolf",giver:"Captain Orrin",kind:"kill",foes:["wolf"],need:3,gold:120,item:"Healing Draught",title:"Wolves on the ridge",unit:"wolves",noun:"Wolf",ask:"A pack hunts the ridge east of the road. Put 3 of them down.",tip:"Eat first."}],
 marsh:[
  {id:"m_reed",giver:"Moll the Weaver",kind:"pick",need:6,gold:70,item:"Loaf of Bread",title:"Cut the reeds",unit:"reeds",noun:"Reeds",ask:"Welcome to Mirefen. The roofs leak. Cut 6 bundles of reed.",tip:"Your hands will do.",spots:corner(M,15,-15,cluster)},
  {id:"m_peat",giver:"Dunn the Peatcutter",kind:"carry",need:3,gold:80,item:"Healing Draught",title:"Carry the peat",unit:"loads",noun:"Peat stack",ask:"Carry 3 loads from the north-west bank to the square before it soaks.",tip:"One load at a time.",from:[M.x-15,M.z-15],to:[M.x-3,M.z+1],drop:"Drying rack"},
  {id:"m_lamp",giver:"Ysa the Ferrywoman",kind:"light",need:4,gold:90,item:"Healing Draught",title:"Marsh lanterns",unit:"lanterns",noun:"Marsh lantern",ask:"Without lanterns nobody finds the way home. Light all 4.",tip:"Your hands will do.",spots:ring(M,17)},
  {id:"m_iron",giver:"Garrick Bog-iron",kind:"mine",need:4,gold:100,item:"Healing Draught",title:"Dig bog iron",unit:"lumps",noun:"Bog iron",ask:"Break out 4 lumps of bog iron from the south-east bank.",tip:"Take my pickaxe.",spots:corner(M,15,15,cluster.slice(0,4))},
  {id:"m_dead",giver:"Sister Anwe",kind:"kill",foes:["dead_man","dead_woman"],need:3,gold:160,item:"Healing Draught",title:"Lay them to rest",unit:"restless dead",noun:"Restless dead",ask:"The drowned walk north of here. Lay 3 of them to rest.",tip:"Watch your health."}],
 twisted:[
  {id:"t_cap",giver:"Hesk the Herbwife",kind:"pick",need:6,gold:80,item:"Healing Draught",title:"Gather glowcaps",unit:"glowcaps",noun:"Glowcap",ask:"Welcome to Gnarlwood. I need 6 glowcaps for the winter tonic.",tip:"Gently does it.",spots:corner(T,15,-15,cluster)},
  {id:"t_dead",giver:"Tobin the Charcoaler",kind:"chop",need:3,gold:90,item:"Loaf of Bread",title:"Feed the kiln",unit:"dead trees",noun:"Dead tree",ask:"Fell 3 of the dead trees for my kiln.",tip:"Take my axe.",spots:corner(T,-15,-15,cluster.slice(0,3))},
  {id:"t_ward",giver:"Mother Ilva",kind:"mend",need:4,gold:100,item:"Healing Draught",title:"Mend the ward stakes",unit:"stakes",noun:"Broken ward stake",ask:"Four ward stakes have fallen. Stand them up again.",tip:"Your hands will do.",spots:corner(T,-15,15,cluster.slice(0,4))},
  {id:"t_crate",giver:"Joss the Peddler",kind:"collect",need:4,gold:120,item:"Healing Draught",title:"The spilled cart",unit:"crates",noun:"Lost crate",ask:"My cart tipped among the roots. Find my 4 crates.",tip:"Look south-east.",spots:corner(T,15,15,cluster.slice(0,4))},
  {id:"t_orc",giver:"Vora the Huntress",kind:"kill",foes:["orc_raider","orc_brute"],need:3,gold:200,item:"Healing Draught",title:"Break the war camp",unit:"orcs",noun:"Orc",ask:"Orcs camp to the west. Put 3 of them down.",tip:"Bring every draught you own."}],
 meadow:[
  {id:"d_ore",giver:"Brenna the Miner",kind:"mine",need:5,gold:120,item:"Healing Draught",title:"Work the vein",unit:"ore",noun:"Ore vein",ask:"Welcome to Duskgorge. Break 5 pieces of ore from the north-east face.",tip:"Take my pickaxe.",spots:corner(D,15,-15,cluster.slice(0,5))},
  {id:"d_water",giver:"Pim the Shepherd",kind:"carry",need:3,gold:100,item:"Loaf of Bread",title:"Water for the flock",unit:"buckets",noun:"Spring",ask:"The trough is dry. Carry 3 buckets from the spring.",tip:"The spring is north-west.",from:[D.x-15,D.z-15],to:[D.x-3,D.z+1],drop:"Sheep trough"},
  {id:"d_deer",giver:"Rafe the Bowyer",kind:"hunt",need:3,gold:140,item:"Healing Draught",title:"Sinew and hide",unit:"deer",ask:"I need sinew for bowstrings. Bring down 3 deer.",tip:"Take my spear."},
  {id:"d_fire",giver:"Old Cass",kind:"light",need:4,gold:140,item:"Healing Draught",title:"The watchfires",unit:"watchfires",noun:"Watchfire",ask:"Light the 4 watchfires before the gorge goes dark.",tip:"Your hands will do.",spots:ring(D,17)},
  {id:"d_wolf",giver:"Warden Hollis",kind:"kill",foes:["wolf"],need:5,gold:300,item:"Moonstone",title:"The gorge pack",unit:"wolves",noun:"Wolf",ask:"The last and worst of it: 5 wolves in the eastern gorge.",tip:"Go well fed."}]
};
export const FAR_PATHS=[[[-8,-77.5],[-18,-83],[P.x,P.z]],[[60,-26],[68,14],[M.x,M.z]],[[-50,-2],[-76,-22],[T.x,T.z]],[[0,112],[-19,125],[D.x,D.z]]];
