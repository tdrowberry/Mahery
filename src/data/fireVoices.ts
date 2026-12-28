import type { AnimalId } from './types';

// What the bonded animal says at the two fires that open a chapter:
//   voice  "I keep trying to remember my father's voice." (chapter two)
//   after  "And if there is nothing left, after Yorrun?" (chapter five)

export const FIRE_VOICES: Record<AnimalId, { voice: string; after: string }> = {
  bear: {
    voice: "It comes back. Not when you hunt for it. You'll be doing something stupid with your hands, and there he'll be, telling you you're doing it wrong.",
    after: "Then we'll have had a walk.",
  },
  moose: {
    voice: 'Say something he used to say. ...There. That was him. You did the chin.',
    after: 'Then we turn round. I know the way.',
  },
  boar: {
    voice: 'So do his voice BADLY. Go on. Nobody ever forgot anybody they could make fun of.',
    after: "Then I'll bite the nothing. Go to sleep.",
  },
  wolf: {
    voice: 'You say “hm” before you answer a hard question. You did not get that from me.',
    after: 'There are two of us. That is already not nothing.',
  },
  elk: {
    voice: 'You will not lose it. You will only stop being able to call it when you like. It will come when it likes, and it will be kinder than you remember.',
    after: 'Then we shall have arrived. I have led a great many to a great many places. Not one of them was about the place.',
  },
  platypus: {
    voice: "Voices go first, I'm told. Then one day you open your mouth to tell somebody off, and out he comes, in perfect health.",
    after: "Then I'll have seen it with a friend, which is more than most people can say for something.",
  },
  mountainLion: {
    voice: 'Do not chase it. Sit still, and look at something else. It is how I catch everything.',
    after: 'Then there is a great deal of room. I like room. You may stay in it.',
  },
  bobcat: {
    voice: "You talk in your sleep, you know. It's not your voice. It's lower. It's sort of nice. ...What? You do.",
    after: "Then it'll be you and me and nothing. I've had worse. Don't look so pleased.",
  },
  buffalo: {
    voice: 'It is in there. Things that heavy do not blow away.',
    after: 'There is always ground.',
  },
  eagle: {
    voice: "I can see a mouse from a mile up, and I can't see my own nest any more. I know precisely where it should be. One keeps looking.",
    after: "I've looked. There's something there. I won't tell you what it is, because I think you know.",
  },
  falcon: {
    voice: "He'll have talked slower than you do. They always do. Try it slower. That's MY advice, slower, think about that.",
    after: 'Then we get there first.',
  },
};
