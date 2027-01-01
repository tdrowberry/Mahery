import { paintId } from '../components/Paint';
import { useMemo, useState } from 'react';
import { useGame } from '../state/gameStore';
import { useAudioSettings } from '../state/audioStore';
import { CHAPTERS, getChapter, getEncounter } from '../data/encounters';
import { getAnimal } from '../data/animals';
import { getEnemy } from '../data/enemies';
import { ROLE_INFO } from '../data/glossary';
import { maxHealth, maxSpirit } from '../engine/formulas';
import { necklaceBonuses } from '../data/gems';
import { DifficultyPick } from '../components/DifficultyPick';
import { MenuStrip } from '../components/MenuStrip';
import { Portrait } from '../components/Portrait';
import { Scenery } from '../components/Scenery';
import { asset } from '../lib/asset';
import { Reel } from '../film/Reel';
import { kit } from '../film/kit';
import { mapShot } from '../film/script/frames';

/** Where the camps sit along each chapter's trail, in hundredths of the map. */
const TRAIL: [number, number][] = [[13, 74], [29, 58], [47, 72], [66, 52], [86, 40]];
const SHORT_TRAIL: [number, number][] = [[28, 68], [72, 44]];

/** A road that bends gently through every camp. */
function road(points: [number, number][]) {
  return points.map(([x, y], i) => {
    if (i === 0) return `M${x},${y}`;
    const [px, py] = points[i - 1], mid = (px + x) / 2;
    return `C${mid},${py} ${mid},${y} ${x},${y}`;
  }).join(' ');
}

export function HubScreen() {
  const calm = useAudioSettings((v) => v.calmMotion);
  const save = useGame((s) => s.save);
  const startEncounter = useGame((s) => s.startEncounter);
  const goTo = useGame((s) => s.goTo);
  const startRoamingEncounter = useGame((s) => s.startRoamingEncounter);
  const setDifficulty = useGame((s) => s.setDifficulty);
  const reached = getChapter(save?.story.chapter ?? 1).number;
  const [shown, setShown] = useState(reached);
  const [picked, setPicked] = useState<string | null>(null);
  const animalId = save?.animalId ?? 'bear', country = useMemo(() => mapShot(kit(getAnimal(animalId)), shown), [animalId, shown]);
  if (!save) return null;

  const animal = getAnimal(save.animalId), m = save.mahery;
  const chapter = getChapter(shown), done = save.story.clearedStages;
  const open = (i: number) => i === 0 ? shown <= reached : done.includes(chapter.encounterIds[i - 1]);
  const next = chapter.encounterIds.find((id) => !done.includes(id)) ?? chapter.encounterIds[chapter.encounterIds.length - 1];
  const focusId = picked && chapter.encounterIds.includes(picked) ? picked : next;
  const enc = getEncounter(focusId), ready = open(chapter.encounterIds.indexOf(focusId)), cleared = done.includes(focusId);
  const ending = save.story.flags['ending:kill'] ? 'kill' : save.story.flags['ending:banish'] ? 'banish' : null;
  const points = chapter.encounterIds.length === 5 ? TRAIL : SHORT_TRAIL;
  const bonus = necklaceBonuses(save.inventory.necklace).attrs;
  const total = { vitality: m.attributes.vitality + bonus.vitality, strength: m.attributes.strength + bonus.strength, instinct: m.attributes.instinct + bonus.instinct, speed: m.attributes.speed + bonus.speed };
  const [, name] = chapter.name.split(': ');
  const foes = [...new Set(enc.enemyIds)].map((id) => ({ def: getEnemy(id), n: enc.enemyIds.filter((x) => x === id).length }));
  const turn = (d: number) => { setShown(shown + d); setPicked(null); };

  return (
    <div className="page camp">
      <Scenery chapter={shown} shade={0.28} />
      <div className="hub">
        <section className="map" aria-label={chapter.name}>
          <Reel shots={country} />
          <header className="map-head">
            <button className="arrow" disabled={shown <= 1} onClick={() => turn(-1)} aria-label="Previous chapter">‹</button>
            <div><small>{shown === 6 ? 'The final chapter' : `Chapter ${shown} of ${CHAPTERS.length}`}</small><h1>{name}</h1></div>
            <button className="arrow" disabled={shown >= reached} onClick={() => turn(1)} aria-label="Next chapter">›</button>
          </header>
          <svg className="map-road" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <path d={road(points)} />
            <path className="walked" pathLength={1} d={road(points)} style={{ strokeDashoffset: 1 - Math.min(1, chapter.encounterIds.filter((id) => done.includes(id)).length / (points.length - 1)) }} />
          </svg>
          {chapter.encounterIds.map((id, i) => {
            const e = getEncounter(id), can = open(i), won = done.includes(id), [x, y] = points[i];
            return (
              <button key={id} className={`camp-node ${e.isBoss ? 'boss' : ''} ${won ? 'won' : ''} ${can ? '' : 'shut'} ${id === focusId ? 'on' : ''} ${id === next && can && !won ? 'next' : ''}`}
                style={{ left: `${x}%`, top: `${y}%` }} onClick={() => setPicked(id)} data-testid={`stage-${id}`} aria-label={`${e.name}${won ? ', cleared' : can ? '' : ', locked'}`}>
                {e.isBoss && can ? <Portrait art={getEnemy(e.enemyIds[0]).art} paint={paintId(getEnemy(e.enemyIds[0]))} side="enemy" size={58} /> : <span className="dot">{won ? '✓' : e.stage}</span>}
                <em>{can ? e.name : '???'}</em>
              </button>
            );
          })}
        </section>

        <section className="leaf stage-card">
          <div className="stage-text">
            <small>{enc.isBoss ? 'Leader' : `Stage ${enc.stage}`}{cleared && <b className="good"> · Cleared</b>}</small>
            <h2>{ready ? enc.name : 'The road is not open yet'}</h2>
            <p>{ready ? enc.subtitle : 'Clear the stage before this one first.'}</p>
          </div>
          {ready && (
            <ul className="foes">
              {foes.map(({ def, n }) => (
                <li key={def.id}>
                  <Portrait art={def.art} paint={paintId(def)} side="enemy" size={42} />
                  <span><b>{def.title ? `${def.name} ${def.title}` : def.name}{n > 1 && ` ×${n}`}</b><i>{def.role && ROLE_INFO[def.role].text}</i></span>
                </li>
              ))}
            </ul>
          )}
          <div className="stage-go">
            <button className="btn btn-primary btn-big" disabled={!ready} onClick={() => startEncounter(focusId)} data-testid="fight-btn">{cleared ? 'Fight again' : 'Fight'}</button>
            {save.mahery.abilityPoints > 0 && !save.story.clearedStages.length
              ? <button className="link-btn" onClick={() => goTo('skills')}>Learn abilities first</button>
              : <span>{enc.xpReward} XP</span>}
          </div>
        </section>

        <aside className="leaf hero-card">
          <div className="hero-figures">
            <video key={save.animalId} src={asset(`/art/camp/${save.animalId}.mp4`)} poster={asset(`/art/camp/${save.animalId}.webp`)} aria-label={`Mahery and the ${animal.name.toLowerCase()} beside their fire`} autoPlay={!calm} muted loop playsInline disablePictureInPicture />
          </div>
          <h2>Mahery</h2>
          <p className="sub">Level {m.level} · {animal.name}-bonded</p>
          <dl className="stats">
            <div><dt>Health</dt><dd>{maxHealth(total)}</dd></div><div><dt>Spirit</dt><dd>{maxSpirit(total)}</dd></div>
            <div><dt>Strength</dt><dd>{total.strength}</dd></div><div><dt>Instinct</dt><dd>{total.instinct}</dd></div>
            <div><dt>Vitality</dt><dd>{total.vitality}</dd></div><div><dt>Speed</dt><dd>{total.speed}</dd></div>
          </dl>
          <DifficultyPick value={save.settings.difficulty} onPick={setDifficulty} />
          <div className="hunt" data-testid="stage-roaming">
            <div><b>The Hunt</b><span>A random fight off the road, for Marks and a little XP.</span></div>
            <button className="btn" onClick={startRoamingEncounter} data-testid="hunt-btn">Hunt</button>
          </div>
          {ending && <p className="ending-note"><b>Mahery's story is complete.</b> {ending === 'kill' ? 'He killed Yorrun, and the clan knelt to him.' : 'He let Yorrun go, and it stopped there.'} Every stage can still be replayed.</p>}
        </aside>
      </div>
      <MenuStrip current="hub" />
    </div>
  );
}
