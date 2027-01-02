// Who each villager is when you talk to them, and how they take what you say.
// Standing with a villager runs from -4 to 4: cold at -2 or lower, warm at 2 or higher.
// m(what you say, how it moves their standing, their answer, { then, need })
//   answer: lines, or { cold, ok, warm } lines picked by how they feel about you now
//   then: replies that follow · need: only offered once their standing reaches this
const m=(ask,shift,say,extra={})=>({ask,shift,say,...extra});
const p=(type,cold,warm,sorry,moves)=>({type,cold,warm,sorry,moves});

export const PERSONAS={
 // Bramblewick
 "Elder Maren":p("wise","You may speak. I may not answer.","There you are. Come, sit with an old woman.","Said and heard. The valley has room for second tries.",[
  m("You look tired, Elder. Are you well?",1,{ok:["Tired is what the old do instead of resting.","Thank you for asking. Few do."],warm:["My hands ache and I miss my mother. There, I have said it.","Keep that between us and the stones."]}),
  m("Were you ever young and foolish?",1,["I kissed a miller's son on a ward stone. It rained for nine days.","I do not say the two are connected."],{then:[
   m("Was he worth nine days of rain?",1,["Seven, perhaps.","Off with you, before I remember the other two."]),
   m("So the flood was your fault.",-1,["Mind your tongue. Your feet are still wet behind the ears."])]}),
  m("Spare me the riddles.",-2,["Then spare yourself my company.","Plain words: manners would not kill you."])]),
 "Borin the Smith":p("hot-tempered","You again. Touch nothing.","Ha! Pull up a crate. Mind the hot one.","Hmph. Fine. Don't make a song of it.",[
  m("That is fine work on the anvil.",1,{ok:["...It's a hinge.","A good hinge, mind. Thank you."],warm:["Want to know a thing? I'm making a lantern frame for Maren.","Tell her and I'll nail your boots to the floor."]}),
  m("You're all bark, aren't you?",-1,["Bark? BARK? I'll show you bark, you cheeky sod."],{then:[
   m("There it is. I knew you had it in you.",2,["...Ha! Nobody's poked me like that since my brother.","You've got some nerve. I like it."]),
   m("Easy, old man.",-2,["Old? OLD? Out from under my roof."])]}),
  m("Any chance you smile?",1,{cold:["Not at you."],ok:["Did once. Hurt my face."],warm:["Only when the shop's shut and the ale's open.","...You're getting one now. Don't stare."]})]),
 "Ilsa the Innkeeper":p("playful","Ale's off. For you, anyway.","Look what the road dragged in. I saved you the good stool.","Forgiven. You can carry a barrel for it some day.",[
  m("Is the stew as warm as the welcome?",1,{ok:["Warmer. The welcome costs nothing.","Careful, flattery gets you a second ladle."],warm:["For you the welcome's the hot part.","Eat, before I say something my mother wouldn't."]}),
  m("Do you flirt with every traveller?",1,["Only the ones who wipe their boots."],{then:[
   m("I wiped mine twice.",1,["Twice! Be still, my floorboards.","Keep that up and I'll learn your name."]),
   m("So I'm nothing special?",0,["Special enough to get teased. The dull ones just get soup."])]}),
  m("Come and watch the fire with me?",1,["After closing. Bring your own blanket, I'm not sharing the good one.","Well. Maybe a corner of it."],{need:2}),
  m("The ale here is dreadful.",-2,["Then drink from the trough, love. The horses never complain."])]),
 "Tam":p("smooth","Prices have gone up. Only yours.","My favourite customer. Don't tell the others, I tell them that.","Accepted. No charge, which pains me.",[
  m("You run a tidy counter.",1,["I do. A clean counter, and people forget to count their change.","A joke. Mostly."]),
  m("Those scales look crooked.",-1,["Crooked? These scales are honest to the grain."],{then:[
   m("Then why is your thumb on them?",1,["...Resting. It's a very tired thumb.","Sharp eyes. I can respect that."]),
   m("Thief.",-2,["Say that again and you'll buy your bread in Duskgorge."])]}),
  m("What's the one thing you'd never sell?",1,["My mother's thimble. Don't ask, and don't offer.","...You didn't offer. Good."],{need:2})]),
 "Sylwen":p("clever","I have heard better from a gate hinge.","Ah, my most interesting customer. Sit.","An apology. Rare goods. I'll keep it.",[
  m("Tell me something clever.",1,{ok:["The one who asks the price first has already agreed to buy."],warm:["People tell a stranger what they hide from a neighbour.","So which am I to you now?"]}),
  m("Your eyes are rather fine.",1,["I've been told. Usually just before someone asks for credit."],{then:[
   m("No credit. Only the compliment.",1,["Then I'll take it, and give nothing back.","...That was a smile. You may have it free."]),
   m("About that credit...",-1,["And there it is. Predictable, little traveller."])]}),
  m("You talk more than you know.",-2,["And you know less than you talk. We're not equal."])]),
 "Ghol":p("simple","Ghol busy. Ghol carry box away from you.","FRIEND! Ghol saved you a rock. Good rock.","Okay. Ghol forgets fast. Mostly.",[
  m("That's a very good box.",1,["Yes! Four corners. All of them work."]),
  m("What is two and two?",0,["Easy. Two box, two more box... is heavy."],{then:[
   m("Perfectly right.",2,["Ghol KNEW it. Ghol is scholar now."]),
   m("It's four, you lump.",-2,["...Ghol knows lump is not a nice word."])]}),
  m("Do you have someone special?",1,["Goat in Duskgorge. Did not write back.","Goat cannot write. Ghol still checks."],{need:2})]),
 "Arel":p("shy","Um. I should... go and check something.","Oh! Hello. I was hoping it'd be you. For the hunting. Yes.","It's fine. Really. I just went quiet.",[
  m("You move so quietly. I'm impressed.",1,{ok:["Oh. Um. Deer don't say that.","Thank you."],warm:["Do you want to see the fawn trail? I haven't shown anyone.","No spears. Just looking."]}),
  m("You're blushing.",0,["I'm NOT. It's... the wind. Red wind."],{then:[
   m("Of course. Terrible wind today.",1,["...Yes. Awful. Thank you."]),
   m("Bright as a beetroot!",-1,["I have to go and count arrows. Alone."])]}),
  m("I like talking with you.",1,["I like it too. I practise what to say after you leave.","I didn't mean to say that part."],{need:2}),
  m("Speak up, will you?",-2,["S-sorry. Never mind."])]),
 "Nessa":p("foul-mouthed","Piss off, I've got hooves to pick.","Well, if it isn't my least useless visitor.","Yeah, all right. I was being a cow about it too.",[
  m("You've a way with animals.",1,["Animals don't talk shit. Easy crowd.","...Ta, though."]),
  m("You smell of horse.",0,["No kidding? I've been up a mare's hoof since dawn, you daft sod."],{then:[
   m("It suits you.",2,["Ha! Bloody hell, that's the worst compliment I've had all year.","Do it again sometime."]),
   m("Have a wash, then.",-2,["Have a wash in the bloody trough yourself. Go on."])]}),
  m("Fancy a drink later?",1,{cold:["With you? I'd sooner drink with the mare. She bites less."],ok:["Maybe. You're buying."],warm:["Yeah. I'd like that, damn it. Don't get smug."]})]),
 "Cobb":p("dim","Shh. You're scaring the fish off on purpose.","Oi! My fishing pal! I think.","No bother. I'd forgot what we fell out over.",[
  m("You're the finest fisher in Verdanne.",1,["I've always said so! Never with any fish to hand."]),
  m("Which end of the rod do you hold?",0,["The dry one. Usually."],{then:[
   m("Expert answer.",1,["Forty years of learning, that."]),
   m("You're hopeless.",-2,["That's hurtful. The fish said it kinder."])]}),
  m("What do you dream about?",1,["A fish that says my name.","Is that strange? Don't answer."],{need:2})]),
 // Oakhollow Rise
 "Hale the Forester":p("professional","State your business, then let me work.","Good to see you. I'd take you on my crew any day.","Noted. We carry on.",[
  m("How do you judge a sound tree?",1,["Knock it. A dull note means rot at the heart.","Same test works on promises."]),
  m("Do you ever stop working?",1,["I stop at dusk. I sharpen at dusk. So, no."],{then:[
   m("Rest is part of the job.",1,["Fair point, well made. I'll sit. Briefly."]),
   m("How dull.",-1,["Dull keeps roofs on. Good day."])]}),
  m("Your trees can fall on you for all I care.",-2,["Then don't stand under mine. We're done here."])]),
 "Wren the Trapper":p("teasing","Step back. You smell like a warning.","There's my favourite noisy boots.","All right. You're off the snare list.",[
  m("Catch anything lately?",1,{ok:["A rabbit, a boot, and now your attention."],warm:["You. Took a while, you're slippery."]}),
  m("You're staring.",1,["Checking your footwork. It's shocking."],{then:[
   m("Teach me, then.",2,["Heel last, hips low... closer. No, quieter, not closer.","Well. A bit closer."]),
   m("My feet are perfect.",0,["Your feet announced you from the stream, sweetheart."])]}),
  m("Trapping is a coward's work.",-2,["Eating is, then. Go hungry and be brave."])]),
 "Old Bracken":p("crude","Sod off. My knees don't like you.","There's the little bugger! Sit your arse down.","Bah. I've forgiven worse, and they bit me.",[
  m("How are the knees?",1,["Buggered. Both of 'em. Left one's worse, right one's jealous."]),
  m("Any wisdom for the young?",1,["Never squat over a plant you can't name."],{then:[
   m("You learned that the hard way?",1,["Three days on my belly, arse to the sky. Laugh and I'll curse you.","...Go on, laugh. Everyone does."]),
   m("That's disgusting.",-1,["That's free advice, you prissy sprout."])]}),
  m("Marry me, Old Bracken.",1,["Ha! I've boots older than you and they behave better.","Ask again with cake."])]),
 "Sefa the Lampwright":p("shy","The shop is... closed. To talk. Sorry.","Oh, you came. I kept a lamp lit. Just in case.","That's all right. Thank you for saying it.",[
  m("Your lamps are beautiful.",1,{ok:["You looked at them? Most people only look by them."],warm:["I made one with your colours in the glass.","It's not for sale. It's... it's just there."]}),
  m("What are you afraid of?",0,["The dark. It's why I got good at this."],{then:[
   m("Then I'm glad you did.",2,["...Nobody has said that. Thank you."]),
   m("A grown lampwright, scared?",-2,["Yes. Please close the door behind you."])]}),
  m("Would you walk the lamps with me?",1,["Slowly? Then yes."],{need:2})]),
 "Captain Orrin":p("strict","Keep moving, recruit.","At ease. You've earned that much.","Accepted. Don't make me accept another.",[
  m("Reporting in, Captain.",1,["Posture's poor. Intent's good. Carry on."]),
  m("Do you ever relax, sir?",0,["I relaxed once. A Tuesday. Lost a goat."],{then:[
   m("A grave loss, sir.",1,["He was a fine goat. ...Are you mocking me? Well done. Quietly."]),
   m("It was one goat.",-2,["It was MY goat. Dismissed!"])]}),
  m("What keeps you awake?",1,["Names. The ones I sent out who didn't walk back.","Come home from my errands, understood?"],{need:2})]),
 // Mirefen
 "Moll the Weaver":p("gossip","I've heard about you. From me.","Sit, sit! I've been saving this one for you.","Water under the reeds. I'll only tell six people.",[
  m("Heard any good gossip?",1,{ok:["Dunn's lost another boot. He blames the bog. I blame the ale."],warm:["Garrick sings to his iron at night. Love songs.","You did not hear that from me."]}),
  m("You talk a lot.",0,["Somebody has to. Have you heard the frogs? Nothing to say."],{then:[
   m("I like listening to you.",2,["Oh! Well. Pull up a bundle, I've got till Thursday."]),
   m("Then tell the frogs.",-2,["Rude! That's going round the whole marsh by noon."])]}),
  m("What do they say about me?",1,["That you're handy, stubborn, and not bad to look at.","I may have started the last one."],{need:2})]),
 "Dunn the Peatcutter":p("crude","Bugger off, I'm up to my arse in it.","Oi oi! Here's the only one round here worth a damn.","Ah, forget it. I've a gob like a drain too.",[
  m("Hard day?",1,["Bog took my boot, my lunch and half my bloody dignity."]),
  m("Only half your dignity?",1,["Had half to start with, cheeky git."],{then:[
   m("I'm being generous.",1,["Ha! You're all right, you are."]),
   m("A quarter, then.",0,["Piss off. ...Fair, mind."])]}),
  m("You stink.",-2,["It's peat, you stuck-up sod. Go sniff somewhere else."])]),
 "Ysa the Ferrywoman":p("sharp","No crossing. Not even in conversation.","The mist likes you. So, it seems, do I.","The water forgets. I take a little longer.",[
  m("How do you find your way in mist?",1,["I listen for what's missing. No frogs means deep water."]),
  m("I'd cross any water to see you.",1,["Would you? Most won't cross it to pay me."],{then:[
   m("I'd even pay.",2,["Now that is romance. Sit on the dry side."]),
   m("Depends how deep.",1,["Honest. I prefer it to pretty."])]}),
  m("It's only a boat.",-2,["Then swim."])]),
 "Garrick Bog-iron":p("angry","WHAT. Make it quick.","HA! My hammer-friend!","GOOD. Done. Never liked sulking anyway.",[
  m("That's a mighty swing.",1,["FINALLY someone notices! Twenty years! Not one word!"]),
  m("Do you have to shout?",0,["I'M NOT SHOUTING."],{then:[
   m("MY MISTAKE!",2,["HAHA! That's the spirit! You speak MARSH!"]),
   m("You are. It's tiresome.",-2,["THEN TAKE YOUR TIRED EARS ELSEWHERE."])]}),
  m("What makes you so cross?",1,["...Iron's easy. People leave.","Hm. You're still here. Good."],{need:2})]),
 "Sister Anwe":p("gentle","I'll pray for your manners.","I lit a candle for you this morning.","Of course. It is already let go.",[
  m("Are you all right here alone?",1,["The dead are poor company. You are better."]),
  m("You have a lovely smile.",1,["Oh. I... the candles are very flattering."],{then:[
   m("It isn't the candles.",1,["Then I shall go and be flustered somewhere holy."]),
   m("Yes, probably the candles.",0,["Wicked. I nearly believed you the first time."])]}),
  m("Your prayers do nothing.",-2,["Perhaps. They cost you nothing either. Goodnight."])]),
 // Gnarlwood
 "Hesk the Herbwife":p("odd genius","The mushrooms said you'd be rude again.","My best specimen returns!","Apology received. I've dried it and labelled it.",[
  m("What are you studying?",1,["Why glowcaps hum in thirds. Either it's soil, or they're arguing."]),
  m("Do the mushrooms talk to you?",0,["Of course not. I talk. They disagree."],{then:[
   m("Who usually wins?",2,["Them. They have patience and no shame. Excellent question."]),
   m("You've gone mad.",-2,["Madness is a conclusion. You skipped your evidence."])]}),
  m("What would you study about me?",1,["Why you keep coming back. I have a theory. It's a warm one."],{need:2})]),
 "Tobin the Charcoaler":p("slow","Dunno you. Well, I do. Don't want to.","Yaaay. It's you.","S'alright. What were it again?",[
  m("How's the kiln?",1,["Hot. I checked. With my hand."]),
  m("Why is your face black?",0,["That's my face for weekdays."],{then:[
   m("Very handsome weekday face.",2,["Cor. Wait till you see Sunday."]),
   m("It's soot, you fool.",-2,["I know it's soot. I'm not THAT thick. ...Am I?"])]}),
  m("What's your big plan, Tobin?",1,["Make coal. Then more coal. Then a nap.","I've done the nap already. Working backwards."],{need:2})]),
 "Mother Ilva":p("cunning","Your shadow and I are not speaking to you.","Come in, child. I knew you'd knock twice.","Accepted. I'll take the knot out of your shadow.",[
  m("What do you see in me?",1,{ok:["Someone who picks up what others drop."],warm:["You are kinder than you let on, and lonelier than you say.","Come by more. That is my whole prophecy."]}),
  m("Is any of this real magic?",0,["Some. The rest is noticing your muddy left knee."],{then:[
   m("Noticing is magic enough.",2,["Clever. Most take sixty years to say that."]),
   m("So you're a fraud.",-2,["A fraud whose stakes keep you alive. Shut the door."])]}),
  m("Read my fortune in love.",1,["Someone will tease you near water. Try not to be dull about it."])]),
 "Joss the Peddler":p("charmer","Sorry, we're closed to grumps.","There's the face that sells itself.","Bygones! One careful owner, barely used.",[
  m("What's the best thing in your cart?",1,["Since you walked up? The view from it."]),
  m("Do those lines ever work?",1,["You're still standing here, aren't you?"],{then:[
   m("Touché.",1,["Ha. A good loser. Rarer than silk."]),
   m("I'm waiting for a better one.",1,["Demanding! I'll polish one up. Come back tomorrow."])]}),
  m("Ever mean any of it?",1,["...This one. It's good when someone stops to talk, not to haggle."],{need:2}),
  m("Your goods are junk.",-2,["And yet you'll want them at midnight. Price doubles then."])]),
 "Vora the Huntress":p("fierce","Walk on before I practise on your hat.","You. Good. I don't say that twice.","Fine. One more chance. I keep count.",[
  m("Teach me to fight orcs.",1,["Hit first, hit low, don't pose."]),
  m("You're not so frightening.",0,["Say that closer."],{then:[
   m("Gladly. Still not frightened.",2,["Hah. Bold. I might keep you."]),
   m("I was only joking!",-1,["Then joke louder. I can't hear you from behind that tree."])]}),
  m("Who do you hunt for?",1,["A sister. The camp took her bow. I'm taking it back."],{need:2}),
  m("Anyone could do your job.",-2,["Then do it. Unarmed. Off you go."])]),
 // Duskgorge
 "Brenna the Miner":p("bold","Shift. You're blocking my light and my mood.","Here's trouble. Good-looking trouble.","Done and buried. I bury things for a living.",[
  m("Nice arms.",1,["Bloody right they are. Ten years of rock."],{then:[
   m("Arm wrestle me.",2,["Ha! I'll be gentle. No I won't."]),
   m("I meant it kindly.",1,["I know, love. Look all you like, just hold the lamp."])]}),
  m("What's it like down there?",1,["Dark, damp, and the canary's got a filthy temper."]),
  m("Mining is for people who can't do better.",-2,["Say that down the shaft, you soft-handed git. Echo'll agree with me."])]),
 "Pim the Shepherd":p("dim","The sheep don't like you. I asked.","It's you! I counted you with the flock.","Baa. That means yes.",[
  m("How many sheep today?",1,["Twelve. Or a dozen. Could be both."]),
  m("Do you name them?",1,["All of them. Dave."],{then:[
   m("Dave is a fine name.",2,["Dave thinks so. And Dave. Dave's not sure."]),
   m("That's idiotic.",-2,["Don't say it in front of Dave."])]}),
  m("Ever get lonely out here?",1,["Bit. Sheep don't laugh at my jokes.","You nearly did once."],{need:2})]),
 "Rafe the Bowyer":p("shy","...","Oh. Good. I, um, made a second stool.","...Thank you. I didn't sleep well over it.",[
  m("This bow is wonderful.",1,{ok:["It's... not finished. Thank you."],warm:["It's yours in my head. I measured by how you stand.","Not that I was watching. Much."]}),
  m("You can talk to me, you know.",1,["I know. I'm working up to it."],{then:[
   m("Take your time.",2,["Most people don't give it. Right. Today I liked... this."]),
   m("Work faster.",-2,["..."])]}),
  m("Has anyone told you you're sweet?",1,["My aunt. It was less alarming."],{need:2})]),
 "Old Cass":p("grumpy","Go away. Further. Further than that.","About time. I've had nobody to complain to.","Hmph. You took long enough.",[
  m("What have you seen up here?",1,["Forty years of fools walking in without a torch. Don't be forty-one."]),
  m("Cheer up, it's a lovely day.",-1,["A lovely day is how it gets you."],{then:[
   m("You're right. Dreadful day.",2,["Finally, sense! Sit down and hate it with me."]),
   m("Miserable old goat.",-2,["And proud of it. Clear off."])]}),
  m("Why do you keep watching?",1,["My boy went in. I still look.","...Don't go soft on me. Watch the ridge."],{need:2})]),
 "Warden Hollis":p("professional","I have nothing for you beyond duty.","Walk with me. I value your judgement.","Understood. We'll put it behind us.",[
  m("What's the situation, Warden?",1,["Pack's testing the eastern fence. I'm testing it back."]),
  m("You'd look good off duty.",1,["I'm told that's only a rumour. The off duty, I mean."],{then:[
   m("Prove it. Supper?",1,{ok:["...I'll consider it. Formally."],warm:["Yes. Don't make me say it twice in front of the sheep."]}),
   m("Forgive me, Warden.",0,["Nothing to forgive. Brave, though."])]}),
  m("You're failing this village.",-2,["Bring me a better plan or hold your tongue."])])
};

export const band=n=>n<=-2?"cold":n>=2?"warm":"ok";
export const answer=(say,n)=>Array.isArray(say)?say:say[band(n)]||say.ok;
