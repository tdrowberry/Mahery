import { create } from 'zustand';

// Device-level audio preference, not part of a save file - it should stick around even before
// a game is started (title screen music) and isn't something you'd want per-character anyway.
const VOLUME_KEY = 'mahery.music.volume';
const MUTED_KEY = 'mahery.music.muted';
const SFX_KEY = 'mahery.sfx.volume';
const SPEED_KEY = 'mahery.battle.speed';
const CALM_KEY = 'mahery.battle.calm';
const AUTO_KEY = 'mahery.story.auto';

const read = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const keep = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* private window */ } };
const prefersCalm = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
export const BATTLE_SPEEDS = [1, 1.5, 2] as const;

function readVolume(): number {
  try {
    const raw = localStorage.getItem(VOLUME_KEY);
    if (raw === null) return 0.45;
    const n = Number(raw);
    return Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0.45;
  } catch { return 0.45; }
}
function readMuted(): boolean {
  try { return localStorage.getItem(MUTED_KEY) === '1'; } catch { return false; }
}

interface AudioSettingsState {
  volume: number;
  muted: boolean;
  sfxVolume: number;
  /** how fast fights play out */
  battleSpeed: number;
  /** no camera shake, zoom or full-screen flashes */
  calmMotion: boolean;
  /** story scenes move on by themselves once a line has had time to be read */
  autoStory: boolean;
  setAutoStory: (v: boolean) => void;
  setSfxVolume: (v: number) => void;
  setBattleSpeed: (v: number) => void;
  setCalmMotion: (v: boolean) => void;
  setVolume: (v: number) => void;
  setMuted: (m: boolean) => void;
  toggleMuted: () => void;
}

export const useAudioSettings = create<AudioSettingsState>((set, get) => ({
  volume: readVolume(),
  muted: readMuted(),
  sfxVolume: Math.min(1, Math.max(0, Number(read(SFX_KEY) ?? 0.7) || 0)),
  battleSpeed: BATTLE_SPEEDS.find((s) => s === Number(read(SPEED_KEY))) ?? 1,
  calmMotion: read(CALM_KEY) === null ? prefersCalm() : read(CALM_KEY) === '1',
  autoStory: read(AUTO_KEY) !== '0',
  setAutoStory: (autoStory) => { keep(AUTO_KEY, autoStory ? '1' : '0'); set({ autoStory }); },
  setSfxVolume: (v) => { const sfxVolume = Math.min(1, Math.max(0, v)); keep(SFX_KEY, String(sfxVolume)); set({ sfxVolume }); },
  setBattleSpeed: (battleSpeed) => { keep(SPEED_KEY, String(battleSpeed)); set({ battleSpeed }); },
  setCalmMotion: (calmMotion) => { keep(CALM_KEY, calmMotion ? '1' : '0'); set({ calmMotion }); },
  setVolume: (v) => {
    const clamped = Math.min(1, Math.max(0, v));
    try { localStorage.setItem(VOLUME_KEY, String(clamped)); } catch { /* ignore */ }
    set({ volume: clamped });
  },
  setMuted: (m) => {
    try { localStorage.setItem(MUTED_KEY, m ? '1' : '0'); } catch { /* ignore */ }
    set({ muted: m });
  },
  toggleMuted: () => {
    const next = !get().muted;
    try { localStorage.setItem(MUTED_KEY, next ? '1' : '0'); } catch { /* ignore */ }
    set({ muted: next });
  },
}));
