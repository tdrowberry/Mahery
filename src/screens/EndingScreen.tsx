import { useEffect, useMemo, useState } from 'react';
import { useGame } from '../state/gameStore';
import { getAnimal } from '../data/animals';
import { kit } from '../film/kit';
import { Reel } from '../film/Reel';
import { FATES } from '../film/script/frames';
import { choiceShot } from '../film/script/home';
import { setBeds, useScore } from '../lib/score';

const WORDS = {
  ask: 'He looked up at me. He was waiting for me to be sure.',
  kill: 'Both clans would be mine by morning, and so would everything that came after.',
  banish: 'It was the mercy my father died for. I would be giving it to the man who killed him for it.',
};

/** The final choice: Yorrun is beaten and kneeling, and everyone is watching to see who Mahery
 * decides to be. Each answer is looked at before it is given. */
export function EndingScreen() {
  const save = useGame((s) => s.save);
  const chooseEnding = useGame((s) => s.chooseEnding);
  const [mind, setMind] = useState<'kill' | 'banish' | null>(null);
  const wide = useMemo(() => (save ? [choiceShot(kit(getAnimal(save.animalId)))] : null), [save]);
  useEffect(() => {
    useScore.getState().set({ music: 'none' });
    return () => { setBeds({}); useScore.getState().set({ music: null }); };
  }, []);
  useEffect(() => { setBeds(mind === 'banish' ? { wind: 0.7, fire: 0.2 } : { fire: 0.7, heart: mind ? 1.3 : 0.9, drone: mind ? 0.7 : 0.3 }); }, [mind]);
  if (!save || !wide) return null;
  return (
    <div className="film awake choosing">
      <div className="film-frame"><Reel shots={mind ? FATES[mind] : wide} /></div>
      <div className="film-words"><p className="over" key={mind ?? 'ask'}><span>{WORDS[mind ?? 'ask']}</span></p></div>
      <div className="fates" key={mind ? 'sure' : 'ask'}>
        {mind ? (
          <>
            <button className={`fate ${mind}`} onClick={() => chooseEnding(mind)} data-testid={`ending-${mind}-confirm`}>{mind === 'kill' ? 'End it' : 'Let him go'}</button>
            <button className="fate back" onClick={() => setMind(null)} data-testid="ending-back">Not yet</button>
          </>
        ) : (
          <>
            <button className="fate kill" onClick={() => setMind('kill')} data-testid="ending-kill">Kill him</button>
            <button className="fate banish" onClick={() => setMind('banish')} data-testid="ending-banish">Banish him</button>
          </>
        )}
      </div>
    </div>
  );
}
