import type { AnimalId } from './data/types';
import { getEncounter } from './data/encounters';
import { getEnemy } from './data/enemies';
import { createBattle, isBattleOver, type BattleState } from './engine/combat';
import { createRng } from './engine/rng';
import { STAGE_LEVEL, takeTurn, typicalSetup } from './engine/simulate';
import { useBattleView } from './state/battleView';
import { useGame } from './state/gameStore';
import { getAnimal } from './data/animals';
import { getScene, PROLOGUE_WAKE } from './data/story';
import { useAudioSettings } from './state/audioStore';
import { createNewSave } from './state/saveFormat';
import type { Film } from './film/Film';
import { kit } from './film/kit';
import * as frames from './film/script/frames';
import type { Act, Shot } from './film/types';

// Development only: jump straight into any stage from the console, for example
// __fight('ch2-s5', 'wolf'). Never part of a build.
interface Rec { frame: (now: number, force?: number) => void; canvas: HTMLCanvasElement }

const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

const tools = {
  /** start a move and stop the film partway through, for a still of the whole screen */
  async __midway(skill: string, ms: number, to?: string) {
    const b = (await tools.__idle())!;
    if (skill === 'bond') useGame.getState().battleBond(to ?? b.enemyIds[0]); else useGame.getState().battleUseSkill(skill, to ?? b.enemyIds[0]);
    await pause(ms);
    const s = (window as unknown as { __stage: { speed: number } }).__stage, v = s.speed;
    s.speed = 0.0001;
    document.querySelectorAll('.pop').forEach((e) => e.getAnimations().forEach((a) => a.pause()));
    Object.assign(window, { __go: () => { s.speed = v; document.querySelectorAll('.pop').forEach((e) => e.getAnimations().forEach((a) => a.play())); } });
  },
  /** play a whole fight on the real screen, very fast, and report how it went */
  async __auto(stage: string, animal: AnimalId, speed = 12, player: 'thoughtful' | 'careless' = 'thoughtful', limitMs = 25000) {
    tools.__fight(stage, animal, Math.floor(Math.random() * 1e6));
    await pause(250);
    const s = (window as unknown as { __stage: { speed: number; fighters: Map<string, { x: number; homeX: number; hidden: boolean; mood: string }> } }).__stage;
    s.speed = speed;
    const t0 = performance.now(), odd: string[] = [];
    let turns = 0;
    while (performance.now() - t0 < limitMs) {
      const b = useGame.getState().battle, busy = useBattleView.getState().busy;
      if (!b) return { stage, animal, gone: true };
      if (!busy && isBattleOver(b)) return { stage, animal, end: b.phase, rounds: b.round, turns, odd, ms: Math.round(performance.now() - t0) };
      if (!busy && b.phase === 'playerTurn') {
        for (const u of Object.values(b.units)) {
          const f = s.fighters.get(u.id), v = useBattleView.getState().units[u.id];
          if (!f || !v) { odd.push(`${u.id} missing`); continue; }
          if (u.health > 0 && Math.abs(f.x - f.homeX) > 3) odd.push(`${u.id} off its mark by ${Math.round(f.x - f.homeX)}`);
          if (u.health > 0 && f.hidden !== u.statuses.some((x) => x.id === 'airborne')) odd.push(`${u.id} hidden ${f.hidden}`);
          if (v.health !== u.health) odd.push(`${u.id} bar ${v.health} is ${u.health}`);
        }
        const next = takeTurn(b, player, createRng(turns + 1));
        turns++;
        useBattleView.getState().set({ busy: true });
        useGame.setState({ battle: next });
      }
      await pause(12);
    }
    const b = useGame.getState().battle;
    return { stage, animal, STUCK: b?.phase, actor: b?.currentActor, busy: useBattleView.getState().busy, round: b?.round, turns, odd };
  },
  /** wait for the player's turn */
  async __idle() {
    for (let i = 0; i < 400; i++) { const b = useGame.getState().battle; if (b && !useBattleView.getState().busy && b.phase !== 'enemyTurn') return b; await pause(60); }
    return null;
  },
  /** change the fight by hand, for looking at rare moments */
  __tweak(fn: (b: BattleState) => void) {
    const b = structuredClone(useGame.getState().battle!);
    fn(b);
    useGame.setState({ battle: b });
  },
  /** make an enemy use one of its moves, and film it */
  async __foe(name: string, moveName: RegExp, count = 28, every = 40, crop = [0.1, 0.18, 0.8, 0.55]) {
    await tools.__idle();
    tools.__tweak((b) => {
      for (const id of b.enemyIds) {
        const u = b.units[id], m = u.moves?.find((x) => moveName.test(x.name));
        if (m && u.health > 0) { u.intent = { moveId: m.id, targetId: m.target === 'enemy' ? 'mahery' : undefined }; u.cooldowns = {}; b.queue = [id]; b.currentActor = null; b.phase = 'enemyTurn'; break; }
      }
    });
    return tools.__film(name, count, every, 4, crop);
  },
  /** take the player's turn and film it */
  async __act(name: string, skill: string, to?: string, count = 28, every = 33, crop = [0.1, 0.18, 0.8, 0.55]) {
    const b = (await tools.__idle())!;
    const film = tools.__film(name, count, every, 4, crop);
    await pause(30);
    if (skill === 'bond') useGame.getState().battleBond(to ?? b.enemyIds[0]);
    else if (skill === 'wait') useGame.getState().battleWait();
    else useGame.getState().battleUseSkill(skill, to ?? b.enemyIds[0]);
    return film;
  },
  /** One still from every beat of a scene, on one sheet: `after` ms into each. */
  async __board(id: string, animalId: AnimalId = 'bear', after = 1700, cols = 4, w = 470, from = 0, to = 99) {
    useAudioSettings.setState({ autoStory: false });
    const n = Math.min(to, tools.__scene(id, animalId, from) - 1);
    const cam = () => (window as unknown as { __cam: Rec & { frame: (now: number, force?: number) => void } }).__cam;
    await pause(120);
    for (let i = 0; i < 300 && !document.querySelector('.film[data-ready="true"]'); i++) await pause(60);
    await pause(200);
    const c0 = cam().canvas, h = Math.round((w * c0.height) / c0.width), sheet = document.createElement('canvas'), count = n - from + 1;
    sheet.width = w * cols; sheet.height = h * Math.ceil(count / cols);
    const c = sheet.getContext('2d')!;
    for (let i = from; i <= n; i++) {
      const d = useGame.getState().dialogue!;
      if (d.index !== i) useGame.setState({ dialogue: { ...d, index: i } });
      await pause(60);
      const beat = d.lines[i], s = cam();
      for (let t = 0; t < (beat.shot ? after : Math.min(after, 900)); t += 170) s.frame(performance.now(), 170);
      s.frame(performance.now(), 1);
      const x = ((i - from) % cols) * w, y = Math.floor((i - from) / cols) * h;
      c.drawImage(s.canvas, x, y, w - 2, h - 2);
      c.font = '12px sans-serif'; c.fillStyle = '#000a'; c.fillRect(x, y + h - 18, w - 2, 16); c.fillStyle = '#fff'; c.fillText(`${i} ${beat.speaker.slice(0, 10)}: ${beat.text}`.slice(0, 82), x + 4, y + h - 6);
    }
    await fetch(`http://localhost:5199/${id}-${animalId}.jpg`, { method: 'POST', body: await new Promise<Blob | null>((r) => sheet.toBlob(r, 'image/jpeg', 0.86)) });
    return n + 1;
  },
  /** The camera only runs while the page is being looked at: push it on by hand. */
  __run(ms: number) {
    const cam = (window as unknown as { __cam: Rec }).__cam;
    document.getAnimations().forEach((a) => { try { a.finish(); } catch { /* endless ones */ } });
    for (let t = 0; t < ms; t += 33) cam.frame(performance.now(), 33);
  },
  /** Stills of any list of shots, on one sheet. */
  async __sheet(name: string, shots: Shot[], after = 2600, cols = 3, w = 620, acts: Act[] = []) {
    const cam = (window as unknown as { __cam: Film }).__cam;
    await cam.loadShots(shots);
    const h = Math.round((w * cam.canvas.height) / cam.canvas.width), sheet = document.createElement('canvas'), c = sheet.getContext('2d')!;
    sheet.width = w * cols; sheet.height = h * Math.ceil(shots.length / cols);
    for (const [i, s] of shots.entries()) {
      cam.show(s); await pause(60); cam.act(acts, () => {});
      for (let t = 0; t < after; t += 260) cam.frame(performance.now(), 260);
      c.drawImage(cam.canvas, (i % cols) * w, Math.floor(i / cols) * h, w - 2, h - 2);
    }
    await fetch(`http://localhost:5199/${name}.jpg`, { method: 'POST', body: await new Promise<Blob | null>((r) => sheet.toBlob(r, 'image/jpeg', 0.88)) });
    return shots.length;
  },
  __kit: (id: AnimalId) => kit(getAnimal(id)),
  __frames: frames,
  /** Film the stage and save the frames as one contact sheet. */
  async __film(name: string, count = 20, every = 45, cols = 4, crop = [0.05, 0.2, 0.9, 0.52]) {
    const s = (window as unknown as { __stage: Rec }).__stage;
    const sheet = document.createElement('canvas'), w = 420, h = (w * s.canvas.height * crop[3]) / (s.canvas.width * crop[2]);
    sheet.width = w * cols; sheet.height = h * Math.ceil(count / cols);
    const c = sheet.getContext('2d')!;
    const draw = s.frame.bind(s);
    let n = 0, next = 0;
    await new Promise<void>((done) => {
      s.frame = (now, force) => {
        draw(now, force);
        if (now < next || n >= count) return;
        next = now + every;
        c.drawImage(s.canvas, s.canvas.width * crop[0], s.canvas.height * crop[1], s.canvas.width * crop[2], s.canvas.height * crop[3], (n % cols) * w, Math.floor(n / cols) * h, w - 1, h - 1);
        if (++n === count) { s.frame = draw; done(); }
      };
    });
    // the receiver is a scratch script that saves what it is sent
    await fetch(`http://localhost:5199/${name}.jpg`, { method: 'POST', body: await new Promise<Blob | null>((r) => sheet.toBlob(r, 'image/jpeg', 0.88)) });
    return n;
  },
  /** What one picture costs, in milliseconds, with the graphics card made to finish each before the next. */
  __cost(n = 60) {
    const s = (window as unknown as { __stage: Rec & { gl: WebGL2RenderingContext } }).__stage, gl = s.gl, px = new Uint8Array(4), all: number[] = [];
    for (let i = 0; i < n; i++) { const t = performance.now(); s.frame(t, 16.7); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); all.push(performance.now() - t); }
    all.sort((a, b) => a - b);
    return { middle: +all[n >> 1].toFixed(1), worst: +all[n - 1].toFixed(1), at: [s.canvas.width, s.canvas.height] };
  },
  /** One picture off the stage at full size, or a piece of it. */
  async __still(name: string, crop = [0, 0, 1, 1], w = 1600) {
    const s = (window as unknown as { __stage: Rec }).__stage, c = s.canvas, sheet = document.createElement('canvas');
    sheet.width = w; sheet.height = Math.round((w * c.height * crop[3]) / (c.width * crop[2]));
    s.frame(performance.now(), 1);
    sheet.getContext('2d')!.drawImage(c, c.width * crop[0], c.height * crop[1], c.width * crop[2], c.height * crop[3], 0, 0, w, sheet.height);
    await fetch(`http://localhost:5199/${name}.jpg`, { method: 'POST', body: await new Promise<Blob | null>((r) => sheet.toBlob(r, 'image/jpeg', 0.92)) });
    return [c.width, c.height];
  },
  /** play any story scene: __scene('ch3.afterBoss', 'elk', 4) starts on its fifth line */
  __scene(id: string, animalId: AnimalId = 'bear', index = 0) {
    const save = createNewSave(animalId), lines = id === 'prologue.wake' ? PROLOGUE_WAKE : getScene(id, getAnimal(animalId));
    useGame.setState({ slot: null, save, battle: null, results: null, screen: 'story', dialogue: { lines, index, then: 'hub', sceneId: id } });
    return lines.length;
  },
  __mahery: useGame,
  __view: useBattleView,
  __fight(stage = 'ch1-s1', animalId: AnimalId = 'bear', seed = 7) {
    const enc = getEncounter(stage), setup = typicalSetup(animalId, STAGE_LEVEL[stage] ?? 1, enc.chapter);
    const save = useGame.getState().save ?? createNewSave(animalId);
    const flags = Object.fromEntries(['intent', 'footing', 'windup', 'weaken', 'bond', 'guardian', 'slow', 'mender', 'poison', 'low'].map((t) => [`tip:${t}`, true]));
    useGame.setState({
      slot: null, save: { ...save, animalId, story: { ...save.story, flags: { ...save.story.flags, ...flags } } }, roamingEncounter: null, dialogue: null, results: null,
      battle: createBattle({ ...setup, encounterId: stage, enemies: enc.enemyIds.map(getEnemy), seed }), battleRun: useGame.getState().battleRun + 1, screen: 'battle',
    });
  },
};
Object.assign(window, tools);
