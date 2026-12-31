import type { AnimalId } from './types';

// What the bonded animal says from Chapter 2 on (its prologue and Chapter 1 lines are in
// animals.ts). Each slot answers something particular in the scene, so keep to it:
//   in    arriving in a new country, before the first fight
//   won   straight after that fight (ch5: Mahery has just sworn to beat the truth out of Corvath)
//   boss  face to face with the one who holds the place
//   after what Mahery did with the winning (ch5: and why his father let the stranger live)
// ch4.after is the odd one out: it is what stops his hand.

export type RoadSlot = 'in' | 'won' | 'boss' | 'after';

export type RoadChapter = 'ch2' | 'ch3' | 'ch4' | 'ch5' | 'final';
type Lines = Record<RoadChapter, Record<RoadSlot, string[]>>;

export const ROAD_VOICES: Record<AnimalId, Lines> = {
  bear: {
    ch2: {
      in: ["I don't like a wood with no birds in it.", "Walk behind me where it's narrow. I'll break the threads."],
      won: ["He kept a coat. You don't keep the coat of somebody you're glad is gone."],
      boss: ["That isn't a trap. That's a den. I know the difference. One of them you build because you're frightened."],
      after: ["I've slept through winters shorter than this afternoon. It was worth staying awake for."],
    },
    ch3: {
      in: ["Good river. Bad quiet. The fish have all gone somewhere else, and fish aren't clever."],
      won: ["I'd have fished here once. I've lost the taste for it."],
      boss: ["He's not hiding in there. Look at him. He's already gone under."],
      after: ["You went back in. I was already out, shaking the water off, and you went back in. I'll remember which of us that was."],
    },
    ch4: {
      in: ["He's thin, he's friendly, and he hasn't asked what happened to you. People ask."],
      won: ["Birds pick the weak one. They went straight past him. Ask yourself what he is, then."],
      boss: ["Let him go. He can have his money. Stand against me and get warm. That bird thinks you're alone."],
      after: ["Mahery. That's enough. ...Mahery. Look at me, not at him. Take your hand off."],
    },
    ch5: {
      in: ["They're all round us, and they're all talking. Let them. You can't hit a rumor."],
      won: ["You were angry this morning as well. It hasn't got lighter for being carried."],
      boss: ["He sat in the dry and watched your father get rained on. I'd like to meet him properly now."],
      after: ["He did it for his cub. I never got to stand in front of mine. I'd have done the same, and I'd have been just as dead."],
    },
    final: {
      in: ["This is where you're from? It smells of smoke and people keeping their voices down."],
      won: ["They fell over like men who'd been waiting for a reason to. Leave them be."],
      boss: ["He's afraid. It isn't us he's afraid of. I'd like it better if it was."],
      after: ["I can't tell you. I'd like to. I'm good at standing next to people. So I'm standing next to you."],
    },
  },
  moose: {
    ch2: { in: ["Webs. Fine. They are only string. Walk through."], won: ["A coat. No bones. He let someone go, once. Did not like it."], boss: ["Threads everywhere. Low ones. He made it so nothing big could come in. Too late."], after: ["Good work. My antlers are full of it. I do not mind."] },
    ch3: { in: ["Water. Good. I swim. You hold on to something."], won: ["They wait for you to be tired. So do not be tired."], boss: ["He put himself down there. Nobody is holding him under now but him."], after: ["You were on the bank. You were done. You turned round. That is a thing I would do."] },
    ch4: { in: ["He is out here alone, and he talks like that. Men who are alone forget how."], won: ["I do not like him. I have been trying to be fair. There. I have stopped."], boss: ["He is gone. Do not look after him. Look up."], after: ["No. Enough. Stand back from him. I will move you if I have to."] },
    ch5: { in: ["I cannot see the sky. I do not trust a place that hides the sky."], won: ["Yes. Up. But you want an answer, and you talk of hitting. Think about that while we climb."], boss: ["He was sorry that a war stopped. I did not know that a thing could be sorry for that."], after: ["He stood in front of you. You did not see him do it. That is how it is done."] },
    final: { in: ["We go in the front. We do not go round."], won: ["They did not mean it. Step round them."], boss: ["He is planted. Like me. Hm. I do not enjoy that."], after: ["This one I cannot walk through for you."] },
  },
  boar: {
    ch2: { in: ["It's in my ears. It's in my MOUTH. Somebody is going to be sorry."], won: ["He kept the coat and lost the fellow? Ha. ...That's not funny. Why isn't that funny?"], boss: ["He ties his friends up so they can't go home? I'd have bitten him by lunch. Somebody should have bitten him."], after: ["I've wrecked a great many things. That's the first time it made a place better. Do it again tomorrow?"] },
    ch3: { in: ["Teeth in the water. Good! I was getting bored of string."], won: ["COWARDS. Come out where it's dry!"], boss: ["His own brothers? His own LITTER? Oh, now I'm angry. I like it better when I'm only cross."], after: ["You smell like a pond. He smells like a pond. You're both idiots. Shove over, I'm cold too."] },
    ch4: { in: ["Finally, somebody who talks. I like him. Don't look at me like that, I like him."], won: ["All right, that was odd. They flew right over him. I still like him. ...A bit."], boss: ["I LIKED him! I shared a root with him! Oh, I am going to take this out on somebody. You. With the wings."], after: ["Hey. Hey! Enough! I'm the one who doesn't stop. You're the one who stops. Mahery!"] },
    ch5: { in: ["Come down and say that! No? Thought not. They never come down."], won: ["GOOD. Angry. I like angry. ...You've gone a funny color, though."], boss: ["He BOUGHT Rill? And he's PLEASED? Right. RIGHT. Hold my place, I'm going first."], after: ["So he wasn't soft. He was the toughest one there. I take back some things that I said in private."] },
    final: { in: ["So this is the lot that threw you out. Which one do I start with?"], won: ["That wasn't a fight. I didn't enjoy that. Did you see his face?"], boss: ["THAT'S him? He's OLD. Kill him. No. Sorry. Hit him, I mean."], after: ["I always know what to do. It's always the same thing. ...I don't know what to do."] },
  },
  wolf: {
    ch2: { in: ["Dust, and silk, and a great many people being quiet. Nobody here is hunting. They are listening."], won: ["The coat smells of someone he loved. Years old. He has slept beside it."], boss: ["He calls that a pack. You do not have to tie a pack. It comes back."], after: ["He has stopped listening for something. Did you hear it stop? I did."] },
    ch3: { in: ["Three breathing, under the reeds. One of them slower than the rest, and much further down."], won: ["They hunt without speaking to each other. That is not a pack. That is just several of them."], boss: ["His own brothers. I have known hungry wolves, and they did not do that."], after: ["You shook too, the first night. I lay against you until it stopped. I see you were paying attention."] },
    ch4: { in: ["He smells of other people's fires. Many. None for long. Be kind to him, and sleep on your pack."], won: ["His heart went quicker when you said that. Not when the birds came. When you said that."], boss: ["You are not alone. Say it to yourself until it is true. I am right here. You are not alone."], after: ["Mahery. Enough. I have seen a wolf not stop. They eat alone after that. All their lives. Come here to me."] },
    ch5: { in: ["They are saying your name up there. They are saying it carefully."], won: ["You smell of the same thing Yorrun must have, that night. I am only telling you what I smell."], boss: ["He follows other people's hunts and calls it leading. Stay close to me. There are more of them than he is showing you."], after: ["He was guarding the den. All this time, you thought that he had walked away from it."] },
    final: { in: ["I can smell you here. Faint. A child, in the grass by the water. You were happy."], won: ["They fought like men doing a chore. Their eyes kept asking you to win."], boss: ["I called to the wolf in him, and nobody came. There is only the place where it used to lie. He has kept it empty all this time."], after: ["Whatever you do now, I will be beside you afterwards. That is not advice. It is only true."] },
  },
  elk: {
    ch2: { in: ["Someone has worked on this for many years, with great care, and no one has ever told him it was good."], won: ["We should not laugh at a kept coat. I have stood over an empty place in the grass longer than was sensible."], boss: ["A herd that has to be tied is not a herd. He leads no one. I would ask you to remember that while you fight him."], after: ["You stayed the afternoon. A leader is mostly someone who stays the afternoon."] },
    ch3: { in: ["We cross together, at one pace. The river takes whoever goes ahead to show that they can."], won: ["They do not follow. A thing that will not follow you has decided what it is."], boss: ["He has mistaken the bottom for a place to live."], after: ["No one will ever hear about this part. I wanted you to know that I saw it."] },
    ch4: { in: ["He is charming. I have nothing against charm. I notice that he walks where the snow will not hold a print."], won: ["You said a true thing to him, and he made a joke of it."], boss: ["You were generous to a man, and he was not worth it. Those are two separate things. Do not let him join them."], after: ["That is enough. You are tired, and hurt, and betrayed, and none of that is his throat. Put him down."] },
    ch5: { in: ["They have made you into a story. Walk well. It is a great deal of trouble to live down to one."], won: ["You will owe a great many people a death, if you go on adding to the list."], boss: ["Your father ended a war, and no one ever told you. I thought that you should have a moment to stand up straight."], after: ["He saw what was coming for you, and he stood where it would reach him first. There is no better way to lead."] },
    final: { in: ["Hold your head up. Not for them. There may be another boy here who needs to see how it is done."], won: ["Those men have been obeying for so long that they have forgotten it was ever a decision."], boss: ["He has led them all your life, and look at them. Not one of them is standing close to him."], after: ["If I told you, it would be mine. It has to be yours. I am sorry. That is all that leading is."] },
  },
  platypus: {
    ch2: { in: ["I see someone's been decorating."], won: ["Everyone has a coat like that. Mine was a very good stick."], boss: ["Eight eyes, and not one of them has seen a visitor in years. Mind your manners. Then mind your ankles."], after: ["I have silk in places I'm not prepared to discuss. Nicely done, though. The place has opened up."] },
    ch3: { in: ["Ah. A river. Finally, something I'm qualified for."], won: ["They thought I was a duck. People do. It's never the same mistake twice."], boss: ["I've lived in rivers all my life. That's not a man who likes water. That's a man who's stopped arguing with it."], after: ["You swim like a dropped plate. I've never been so proud of anyone."] },
    ch4: { in: ["Friendly fellow. Lovely teeth. I'd count your belongings, and then count him."], won: ["Curious. They tried to eat me, and I'm mostly hat. Him, they nodded to."], boss: ["Well. I did count him. I just hoped I'd got the sum wrong. Head up. There's an ugly bird."], after: ["Mahery. That's enough. I'm not going to make a joke. I want you to notice that. Let go of him."] },
    ch5: { in: ["Four hundred ravens, all whispering. It's like being at a wedding."], won: ["One chief, one raven. At what point do we start a waiting list?"], boss: ["I laugh at nearly everything. I'd like it noted that I'm not laughing."], after: ["Well. I've gone quiet. Enjoy it, it won't last. ...He sounds like a very good father."] },
    final: { in: ["So this is home. I'd pictured more... well. No. This is about what I'd pictured."], won: ["I've been hit harder by weather. They were being polite."], boss: ["He's not a monster. I was rather counting on a monster."], after: ["I've an opinion on everything. Hats. Soup. Ask me anything else."] },
  },
  mountainLion: {
    ch2: { in: ["He knows we are here. He has known since the first tree. Good. No need to whisper."], won: ["One coat. One set of tracks round the tree. I know a home for one when I see it."], boss: ["I live alone because I like it. He cannot bear it. Look at what he has done so as not to."], after: ["I watched the gap in the web all afternoon. He looked up through it eleven times."] },
    ch3: { in: ["Nothing patient is ever still by accident. Look where the reeds do not move."], won: ["They wait well. I respect it. I would not eat with them."], boss: ["He is not lying in wait. I know what that looks like. He is only waiting for it to be over."], after: ["I do not go into water. I want it noted that I had one foot in."] },
    ch4: { in: ["He stands with his back to the open. No one alone does that. Someone is watching it for him."], won: ["You saw it. I saw you see it. You have put it somewhere. Do not leave it there long."], boss: ["I told you once that alone is a position. I left something out. I have not been in it since I met you."], after: ["Enough. I would finish it. That is why it cannot be you. One of us has to be the other thing."] },
    ch5: { in: ["Up. They never expect you to look up. Look up."], won: ["I know how to hunt a thing. I have never hunted one for what it heard. Do not bite the part that talks."], boss: ["I kill what I eat. He waits for others to do it. I have no word for that that I would say in front of you."], after: ["You had him in reach, and you opened your hand. Your father would know that hand."] },
    final: { in: ["Many fires. One path. He will have left it open. Men like that want to be found sitting down."], won: ["They wanted it over. I obliged. They will wake with sore heads."], boss: ["He wants you to count his dead. He has had years to get the number ready. They are still dead, whoever did it."], after: ["I only ever have one answer, and I have seen you make a better one. I am going to be quiet now."] },
  },
  bobcat: {
    ch2: { in: ["Ugh. It's in my fur. This is going to take days. Days."], won: ["It's a coat. People keep coats. I am not getting sad about a coat. Stop looking at me."], boss: ["Oh, he ties them up so they'll stay. That's embarrassing. I'd never. I'd just sulk until they did."], after: ["Fine. It's nicer. He'll get leaves in here, though. Somebody should have thought about the leaves."] },
    ch3: { in: ["Water. Wonderful. My favorite. That was sarcasm, I'm saying it because you miss it sometimes."], won: ["They didn't chase us. I'm almost insulted."], boss: ["His own brothers! I don't even like mine, and I've only ever bitten them."], after: ["You smell like river, he smells like river, it's getting dark, and you're sitting up with him. I'm not saying anything. I'm just sitting closer because it's cold."] },
    ch4: { in: ["No. Absolutely not. He smiles before he's thought of anything."], won: ["He never flinched. I flinched. I'll deny it, but I flinched."], boss: ["I am not going to say I told you so. I'm going to say it later. If you die, I don't get to say it. So."], after: ["Stop it. That's enough. I'm horrible and you're the nice one, that's how this works. Please."] },
    ch5: { in: ["They're gossiping about us. Good. What are they saying? Is it about me?"], won: ["You could just ask him. ...What? I'm just saying it. Somebody has to say it."], boss: ["He's sneering at your father. Nobody sneers at your father. Move, he's mine."], after: ["He did it for you. That's... no, there's something in my eye. It's a feather. There are feathers everywhere."] },
    final: { in: ["This is it? This is what you've been crying about? Sorry. No. I mean it's very nice."], won: ["They let us win. I hate that. I wanted to be good."], boss: ["He looks like your sort of dream. The bad sort. I'm right here. Don't make it a thing."], after: ["Don't ask me. I'm serious, don't. I'd say something quick, and you'd have to live in it."] },
  },
  buffalo: {
    ch2: { in: ["Webs. I will go first. It is wide after me."], won: ["Someone got out. Good."], boss: ["So much web. One man. That is the wrong way round."], after: ["Light is good. We made a door. Doors are good."] },
    ch3: { in: ["Deep. I will stand upstream. It will break on me."], won: ["Quiet again. Good."], boss: ["He took it all. He is still hungry. That is the wrong food."], after: ["You carried him. I would have. You were quicker."] },
    ch4: { in: ["He looks behind us. Friends look at you."], won: ["They knew him."], boss: ["He is gone. I am not. I am very hard to lose."], after: ["Enough. ...I am leaning on you now. I will keep leaning. Let go."] },
    ch5: { in: ["Many birds. They sit on me, at home. These do not look friendly."], won: ["You want to know. That is a good reason to climb. Do not swap it for a bad one."], boss: ["Birds sit on a herd and wait for the slow one. We close up. So. Close up."], after: ["He wanted you out of the wind. That is all any of us want."] },
    final: { in: ["You came back. The herd always does. It is not always the same field."], won: ["They are only standing where they were put."], boss: ["He does not move either. I wonder who told him that was strength. It is only half."], after: ["I will be here. After. Either one."] },
  },
  eagle: {
    ch2: { in: ["I can't see through this. I can always see. Someone has done that on purpose."], won: ["Follow the threads. They all lead to one spot. It isn't a net. It's a person in the middle, holding on."], boss: ["He has closed off the entire sky. Do you have any idea how much work that is? To avoid looking up?"], after: ["There. A hole the width of a wing. That's all anybody needs. The rest is detail."] },
    ch3: { in: ["Three shapes under the surface. The far bank is four hundred paces. The road goes on. There, you have it all."], won: ["They have a whole river and they live in one bend of it."], boss: ["From up there he looked like a log. I nearly told you it was clear."], after: ["I was over the far bank already. I looked back to see what was keeping you. ...I'd like to have not needed to look back."] },
    ch4: { in: ["I saw his tracks from above. He came here from the ridge. In a straight line. As if he had an appointment."], won: ["You saw it. Good. You see further than you did a month ago. Now look at him, and not at the birds."], boss: ["I saw it days ago, and I said it too quietly. I'm sorry. I don't often have to say that. Wings, high, left."], after: ["Mahery! Enough! You can only see his throat. Look UP. It's bigger than this. Let go!"] },
    ch5: { in: ["Ravens. They fly low and they talk. Everything I dislike about conversation."], won: ["From up here it's one long line. A man, and a man, and a man, each looking at the back of the next."], boss: ["So that is what a high place is for, to him. Watching who falls. I'm rather ashamed that we both have feathers."], after: ["I missed it. I see everything, and I missed it. He was looking further ahead than any of them."] },
    final: { in: ["It's small. You described it as though it were the whole world. From here it's a dent in some grass."], won: ["Look at the ridge. No, don't ask me. Turn round, and look at the ridge."], boss: ["He sees one thing and he sees it perfectly. It's a terrible way to see."], after: ["I can see a long way down both of them. They're both hard. That's all I can see. I'm sorry. It's usually more."] },
  },
  falcon: {
    ch2: { in: ["Can't fly in this, can't FLY in this. Walk, then, fine, walk quicker, why aren't we walking quicker?"], won: ["It's a coat, just a coat, sad coat, moving on, are we moving on? You're still looking at the coat."], boss: ["He hasn't gone anywhere in years. Years! I'd have died by the second morning. Let's go, let's go, before it's catching."], after: ["We stayed ALL DAY. One place. All day! It was... I didn't hate it. Don't tell anyone. Next!"] },
    ch3: { in: ["I've been over. It's fine over there. I've been back. I've been over again. What's keeping you?"], won: ["Too slow, too slow, all of them, too slow! Did you see? You were underwater, you didn't see."], boss: ["He's stopped. Look at him. Just stopped. How does a person just stop?"], after: ["Is he all right? Is he breathing? He's breathing. I can sit still. Watch me. I'm sitting still. This is me doing it."] },
    ch4: { in: ["He's nice, he's quick, he's funny, he's lying about something. No idea what. Too quick. Takes one to know one."], won: ["Did you see that? They went round him. Round! Like water. That's wrong, that's a wrong thing, you saw that."], boss: ["Gone, he's gone, forget him, no time. Up! Up, look up, it's coming down, it's coming down now!"], after: ["Wait. Wait wait wait. Enough. I never say enough. Mahery, I'm saying it."] },
    ch5: { in: ["Ha! Slow, slow, slow. They call that flying? They call that FLYING?"], won: ["Fast angry is good angry! This is slow angry. I don't like slow angry. It's got roots."], boss: ["He sat and he watched! He just sat there! All those wings and he SAT there! Let me at him, let me at him!"], after: ["Oh. Oh. He knew you'd be next. He was quick, your father. He was quicker than all of them."] },
    final: { in: ["This is it, that's the fire, that's the path, that's the... you've stopped. Take a minute. I can do a minute."], won: ["That was over before it started. I don't like that. I like the bit in the middle."], boss: ["He hasn't blinked. I've been counting. Nobody's that sure. Nobody should be that sure."], after: ["No hurry. ...I mean it. For once. There's no hurry at all."] },
  },
};

/** ch4: the first thing it says again, after it had stopped saying anything */
export const BACK_VOICES: Record<AnimalId, string> = {
  bear: "...There you are. I was right next to you. You just couldn't hear me for all that noise.",
  moose: 'I am still here. I went down. I have not done that before. Hm. Do not make me do it again.',
  boar: "Don't you EVER do that again. ...Is there any of that food left?",
  wolf: 'I called you the whole time. You did not come. Now you have. That is all I need to know about it.',
  elk: 'That was a good thing to do with a hand. I was frightened for you. I do not think I have said that to anyone before.',
  platypus: "Ah. Hello again. I had several remarks saved up. I find I don't want to make any of them.",
  mountainLion: 'It was quiet in there. I have always said that I like quiet. I did not like that.',
  bobcat: "I wasn't sulking. I was. I was scared, all right? Move over. I'm cold.",
  buffalo: 'You put it down. Good. It was too heavy for one.',
  eagle: 'There. Now you can see again. So can I, as it happens. I would rather not discuss it.',
  falcon: 'You were gone! I shouted and shouted and you were gone, and now you are back. Do not be gone again!',
};

/** the merciful ending, by the fire in the morning: he has kept its voice */
export const STAY_VOICES: Record<AnimalId, string> = {
  bear: "You've gone quiet in there. You were so loud, when I met you.",
  moose: 'I go through things. You gave him a hand instead. Hm. That also works.',
  boar: "I always know what to do. That wasn't it. That was BETTER.",
  wolf: 'I cannot smell fear here now. Only smoke, and a boy who wants to ask you something.',
  elk: 'There was another boy here who needed to see how it is done. He saw.',
  platypus: 'I did have a remark ready. It was only going to be “well done.”',
  mountainLion: 'There is room on the other side of the boy. I am not cold. I would simply like to sit there.',
  bobcat: "I'd like to say I told you so. But I didn't tell you anything. That was all you.",
  buffalo: 'You stopped. Now everyone can stop. Good.',
  eagle: "I said this place was small. I was too high up. It's quite a good size from here.",
  falcon: "We're staying? We're staying. Good. I can do more than a minute. I've been practicing.",
};
