import type { AnimalId } from './types';

// What the bonded animal says at night, by the fire, in the middle of each chapter. Every line
// answers something Mahery has just said, so the questions are written above each slot; the
// scenes themselves are in src/film/script/camps.ts.

export type CampChapter = 'ch1' | 'ch2' | 'ch3' | 'ch4' | 'ch5';

export const CAMP_VOICES: Record<AnimalId, Record<CampChapter, string[]>> = {
  bear: {
    // "You followed me for two nights. Why did you not say something?" ... "What changed your mind?"
    ch1: ["You were crying, and you'd have stopped if you knew somebody was there. I thought you ought to get to finish.", "You lay down like you meant it. I don't hold with that."],
    // "I have been trying to remember his voice, and I keep getting my own." ... "Did you have anyone? Before?"
    ch2: ["It comes back. Not when you hunt for it. You'll be doing something stupid with your hands, and there he'll be, telling you you're doing it wrong.", "Two cubs. They're grown. That's how it's supposed to go. I still count them when I wake up."],
    // "Talk to me. I do not mind what about."
    ch3: ["All right. There was a bear who found a tree full of honey, and she sat down in front of it to decide on the best way up.", "And she thought about it all summer, and she was very comfortable, and a small bird said to her... are you asleep? ...Good."],
    // Mahery has just given Rill the bigger half of the last of the food
    ch4: ["You gave him the big half. It's what I'd have done. I'm not sure it was clever."],
    // "I was only walking away from something. I do not know when that stopped." ... "And if there is nothing at the end of it?"
    ch5: ["Somewhere around the river. You started picking places to sleep that had room for two.", "Then we'll have had a walk."],
  },
  moose: {
    ch1: ["You were walking. You did not need me for walking.", "You stopped."],
    ch2: ["Say something he used to say. ...There. That was him. You did the chin.", "A brother. He went through the ice. I went the long way round after that. Every year."],
    ch3: ["I ate a tree once.", "It was a birch. I began at the top. It took four days. On the second day it rained..."],
    ch4: ["That was your breakfast."],
    ch5: ["At the river. You went back in.", "Then we turn round. I know the way."],
  },
  boar: {
    ch1: ["I was seeing if you'd fight back. At anything. You trod on a snake. You said SORRY to it.", "I got tired of waiting for you to get angry. So I came and did it for you."],
    ch2: ["So do his voice BADLY. Go on. Nobody ever forgot anybody they could make fun of.", "Nine of us in the litter. NINE. You couldn't get a word in. ...It's very quiet out here, isn't it."],
    ch3: ["I'll tell you everyone I've ever bitten. In ORDER. There was a dog. There was the dog's owner.", "There was a man with a bell. There was the bell..."],
    ch4: ["He can have some of my root as well. SOME of it. I've licked that end."],
    ch5: ["When you stopped saying sorry to snakes.", "Then I'll bite the nothing. Go to sleep."],
  },
  wolf: {
    ch1: ["You turned round so many times. I thought: he is looking for someone. I wanted to be sure that it was not someone else.", "You stopped looking. That was worse."],
    ch2: ["You say “hm” before you answer a hard question. You did not get that from me.", "A pack. There was a bad winter. I was the one who went to look for food, so I was the one who was somewhere else."],
    ch3: ["There is a star up there that does not move. The rest of them are its pack, and they go round it all night, so that it is never by itself.", "They change over quietly, so as not to wake it. That one. Then that one. Then that one..."],
    ch4: ["He did not eat it. He put it inside his shirt. Someone who has been hungry does that. So does someone who is going on a journey."],
    ch5: ["You stopped turning round to look behind you. I noticed the day. I did not say so, in case you started again.", "There are two of us. That is already not nothing."],
  },
  elk: {
    ch1: ["One does not walk up to grief and introduce oneself.", "You had lain down in the road. I found that I could not step over you."],
    ch2: ["You will not lose it. You will only stop being able to call it when you like. It will come when it likes, and it will be kinder than you remember.", "Forty, once. I knew each of them by the sound of its walking. I knew when there were thirty-nine."],
    ch3: ["I will tell you the names of the passes, from north to south, as my mother told them to me. Cold Door. The Two Sisters.", "Where the Wind Turns. Old Snow. The Long Kneeling. Little Door..."],
    ch4: ["That was well done. Whatever he turns out to be, it will still have been well done."],
    ch5: ["It stopped the first time that you waited for somebody.", "Then we shall have arrived. I have led a great many to a great many places. Not one of them was about the place."],
  },
  platypus: {
    ch1: ["I'm the size of a hat. I was working out how to make an entrance.", "Then you lay down, and for once we were the same height."],
    ch2: ["Voices go first, I'm told. Then one day you open your mouth to tell somebody off, and out he comes, in perfect health.", "An egg, once. One doesn't discuss it at parties. ...It was a very good egg."],
    ch3: ["I was once mistaken for three separate animals by the same otter. He apologised to each of us in turn.", "The duck accepted. The beaver said that he would have to think about it..."],
    ch4: ["Generous. I've counted the belongings again, by the way. We're short by half a supper, which at least we knew about."],
    ch5: ["Around the time you began asking me directions. I'd no idea, by the way. I've been guessing since the gulch.", "Then I'll have seen it with a friend, which is more than most people can say for something."],
  },
  mountainLion: {
    ch1: ["I was deciding whether to eat you. It is a courtesy to say so now.", "You lay down in the open with your throat up. No one hungry does that. No one well does it either. I became curious."],
    ch2: ["Do not chase it. Sit still, and look at something else. It is how I catch everything.", "My mother. She left me on a ledge when I was ready, and did not look back. I understood later that not looking back had cost her something."],
    ch3: ["Close your eyes. There are eleven sounds. That one is the fire. That one is the river, and it has no interest in you.", "That is a mouse. That is me. Count the others, and do not tell me until you have them all."],
    ch4: ["He has chosen the seat with the best view of where we came from. Not of where we are going."],
    ch5: ["When you began to walk behind me. I do not let anyone walk behind me. It was noticeable.", "Then there is a great deal of room. I like room. You may stay in it."],
  },
  bobcat: {
    ch1: ["I wasn't following you. I was going the same way. For two nights. It happens.", "You looked cold. I was cold. It was practical. Can we talk about something else?"],
    ch2: ["You talk in your sleep, you know. It's not your voice. It's lower. It's sort of nice. ...What? You do.", "No. Well. There was a den, and there were three of us in it, and then there was a fox. I don't like this game."],
    ch3: ["Fine. Budge over. Not for you. There's a draught.", "If you tell anyone I'm purring I'll deny it, and then I'll bite you. Shh. Go to sleep."],
    ch4: ["You never give me the big half."],
    ch5: ["I don't know. When did you start saying “we”? I noticed. I wasn't going to make a thing of it.", "Then it'll be you and me and nothing. I've had worse. Don't look so pleased."],
  },
  buffalo: {
    ch1: ["You were not ready. You do not push a calf.", "Then the ground was going to have you. I said no."],
    ch2: ["It is in there. Things that heavy do not blow away.", "Many. They are still walking, somewhere. Some nights I can feel it in the ground."],
    ch3: ["Lean here.", "Breathe when I do."],
    ch4: ["You are kind. Sleep on this side of me."],
    ch5: ["When you began to carry things for other people. You walk straighter with weight on.", "There is always ground."],
  },
  eagle: {
    ch1: ["From up there you were one dot, going in no direction at all. I assumed you would correct it.", "On the third night you stopped being a dot. I can't explain it better than that, and I dislike not being able to."],
    ch2: ["I can see a mouse from a mile up, and I can't see my own nest any more. I know precisely where it should be. One keeps looking.", "A mate. We used to fall, the two of us, holding on, to see who would let go first. It was always me. I'd give a good deal to know if that was losing."],
    ch3: ["Look up, then, instead of in. From the top of the sky that river is a thread. You couldn't drown in it if you tried.", "Higher. Now you can't see it at all. There's only the dark, and the edge of the morning, a long way off, already coming..."],
    ch4: ["There's a light on the ridge behind us. Very small. It was there last night as well. I expect it's a star."],
    ch5: ["There's a bend in it. I could point it out to you. You were going away, and then, for no reason at all, you were going toward.", "I've looked. There's something there. I won't tell you what it is, because I think you know."],
  },
  falcon: {
    ch1: ["Two nights! Do you know what that is, for me? I never watch anything for two nights. I watched you.", "You stopped moving. Nothing that stops moving is ever any good. So I went. I just went."],
    ch2: ["He'll have talked slower than you do. They always do. Try it slower. That's MY advice, slower, think about that.", "There was a ledge. There were four of us on the ledge. I jumped first, I always jump first. I never went back up to see who else did."],
    ch3: ["Talking, yes, I'm good at this. So there was a swift, and he said he was faster than me, and I said he wasn't, and he said...", "...and we've been round the mountain nine times, and neither of us will say we're tired, and it's getting dark, and he says, shall we stop, and I say... oh. You've gone. Shh. Everyone shush."],
    ch4: ["He eats slowly. Nobody who's been hungry eats slowly. Never mind. Never mind! You're tired. I'll watch. I can watch. For a bit."],
    ch5: ["The river. No, the ice. No, the river. I don't know, I was going too fast, ask me something easier.", "Then we get there first."],
  },
};
