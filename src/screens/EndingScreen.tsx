import { useEffect, useMemo, useState } from 'react';
import { useGame } from '../state/gameStore';
import { getAnimal } from '../data/animals';
import { kit } from '../film/kit';
import { Reel } from '../film/Reel';
import { FATES } from '../film/script/frames';
import { choiceShot } from '../film/script/home';
import { setBeds, useScore } from '../lib/score';

const WORDS = {
  ask: 'He killed my father. Now he was on his knees in front of me.',
  kill: 'Blood answers blood. It is what I came for, and his son will see me do it.',
  banish: 'My father died so that this would stop. I could be the one who stops it.',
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
