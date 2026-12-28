import { useGame, type Screen } from '../state/gameStore';
import { useUiStore } from '../state/uiStore';
import { useAudioSettings } from '../state/audioStore';
import { AI_BLURB } from '../data/terms';
import { BATTLE_SPEEDS } from '../state/audioStore';
import { sfx } from '../lib/sfx';
import { DifficultyPick } from './DifficultyPick';

/** Screens that already have their own Settings button - MenuStrip's (see MenuStrip.tsx) for
 * hub/inventory/shop/skills, and BattleScreen's own copy (next to its home/exit button) for
 * battle, and the title's own menu. The floating gear here covers everywhere else (story, bond,
 * results, ending), so Settings is always one click away no matter what's on screen. */
const HAS_MENU_STRIP: Screen[] = ['title', 'hub', 'inventory', 'shop', 'skills', 'battle'];

/** Gear icon rendered once at the app root (App.tsx). The overlay it opens is shared with the
 * MenuStrip's own Settings button (see uiStore) - one settingsOpen flag, two possible triggers,
 * so the panel itself is a plain overlay, not a routed screen, reachable from anywhere. */
export function SettingsPanel() {
  const screen = useGame((s) => s.screen);
  const open = useUiStore((s) => s.settingsOpen);
  const openSettings = useUiStore((s) => s.openSettings);
  const closeSettings = useUiStore((s) => s.closeSettings);
  const openTerms = useUiStore((s) => s.openTerms);
  const volume = useAudioSettings((s) => s.volume);
  const muted = useAudioSettings((s) => s.muted);
  const setVolume = useAudioSettings((s) => s.setVolume);
  const setMuted = useAudioSettings((s) => s.setMuted);
  const { sfxVolume, setSfxVolume, battleSpeed, setBattleSpeed, calmMotion, setCalmMotion, autoStory, setAutoStory } = useAudioSettings();
  const save = useGame((s) => s.save);
  const setDifficulty = useGame((s) => s.setDifficulty);
  const restartGuide = useGame((s) => s.restartGuide);

  return (
    <>
      {!HAS_MENU_STRIP.includes(screen) && (
        <button
          className="settings-toggle"
          onClick={openSettings}
          title="Settings"
          aria-label="Settings"
        >
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h2M10 17h10" /><circle cx="16" cy="7" r="2.2" /><circle cx="8" cy="17" r="2.2" /></svg>
        </button>
      )}
      {open && (
        <div className="settings-overlay" onClick={closeSettings}>
          <div className="leaf settings-panel" role="dialog" aria-modal="true" aria-label="Settings" onClick={(e) => e.stopPropagation()}>
            <div className="ab-title">Settings</div>

            <div className="settings-section">
              <div className="settings-row">
                <label htmlFor="music-volume">Music volume</label>
                <span className="muted small">{muted ? 'Off' : `${Math.round(volume * 100)}%`}</span>
              </div>
              <input
                id="music-volume"
                type="range"
                min={0}
                max={100}
                value={Math.round(volume * 100)}
                disabled={muted}
                onChange={(e) => setVolume(Number(e.target.value) / 100)}
                className="settings-slider"
              />
              <button className="btn btn-sm" style={{ marginTop: 8 }} onClick={() => setMuted(!muted)}>
                {muted ? 'Unmute music' : 'Mute music'}
              </button>
            </div>

            <div className="settings-section">
              <div className="settings-row"><label htmlFor="sfx-volume">Effects volume</label><span className="muted small">{sfxVolume === 0 ? 'Off' : `${Math.round(sfxVolume * 100)}%`}</span></div>
              <input id="sfx-volume" type="range" min={0} max={100} value={Math.round(sfxVolume * 100)} onChange={(e) => setSfxVolume(Number(e.target.value) / 100)} onPointerUp={() => sfx.hit(0, 0.8)} className="settings-slider" />
            </div>

            <div className="settings-section">
              <div className="settings-row"><span>Battle speed</span></div>
              <div className="pick"><div className="pick-row" role="radiogroup" aria-label="Battle speed">
                {BATTLE_SPEEDS.map((v) => <button key={v} role="radio" aria-checked={battleSpeed === v} className={battleSpeed === v ? 'on' : ''} onClick={() => setBattleSpeed(v)}>{v}×</button>)}
              </div></div>
              <label className="settings-check">
                <input type="checkbox" checked={autoStory} onChange={(e) => setAutoStory(e.target.checked)} />
                <span><b>Scenes play by themselves</b><i>Off: every line waits for you</i></span>
              </label>
              <label className="settings-check">
                <input type="checkbox" checked={calmMotion} onChange={(e) => setCalmMotion(e.target.checked)} />
                <span><b>Calm motion</b><i>No camera shake, zoom or flashes</i></span>
              </label>
              {save && screen !== 'title' && !save.story.flags['guide:on'] && <button className="btn btn-sm" style={{ marginTop: 10 }} onClick={() => { restartGuide(); closeSettings(); }} data-testid="guide-again">Show the tutorial again</button>}
            </div>

            {save && screen !== 'title' && (
              <div className="settings-section">
                <div className="settings-row"><span>Difficulty</span></div>
                <DifficultyPick value={save.settings.difficulty} onPick={setDifficulty} />
                {screen === 'battle' && <p className="muted small">Takes effect from the next fight.</p>}
              </div>
            )}

            <div className="settings-section">
              <div className="settings-row"><span>Cloud save</span></div>
              <div className="muted small" style={{ marginBottom: 8 }}>
                Sign in with your Google Play account to keep saves synced across devices - available
                once Mahery is published to the Play Store. For now, progress saves locally on this
                device.
              </div>
              <button className="btn btn-sm" disabled title="Coming once Mahery is on the Play Store">
                Sign in with Google Play (coming soon)
              </button>
            </div>

            <div className="settings-section">
              <div className="settings-row"><span>About</span></div>
              <div className="muted small" style={{ marginBottom: 8 }}>{AI_BLURB}.</div>
              <button className="btn btn-sm" onClick={openTerms} data-testid="settings-terms-btn">Terms &amp; Conditions</button>
            </div>

            <button className="btn btn-primary" style={{ marginTop: 4, width: '100%' }} onClick={closeSettings}>
              Close
            </button>
          </div>
        </div>
      )}
    </>
  );
}
