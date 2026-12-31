import { useEffect, useRef } from 'react';
import { fillPhoneScreen } from './lib/fullScreen';
import { keepNewest } from './lib/newest';
import { sfx } from './lib/sfx';
import { useGame, type Screen } from './state/gameStore';
import { useTerms } from './state/termsStore';
import { Embers } from './components/Embers';
import { Guide } from './components/Guide';
import { PaintDefs } from './components/Paint';
import { MusicPlayer } from './components/MusicPlayer';
import { SettingsPanel } from './components/SettingsPanel';
import { TermsViewer } from './components/TermsViewer';
import { TermsScreen } from './screens/TermsScreen';
import { TitleScreen } from './screens/TitleScreen';
import { StoryScreen } from './screens/StoryScreen';
import { BondScreen } from './screens/BondScreen';
import { HubScreen } from './screens/HubScreen';
import { SkillScreen } from './screens/SkillScreen';
import { InventoryScreen } from './screens/InventoryScreen';
import { ShopScreen } from './screens/ShopScreen';
import { BattleScreen } from './screens/BattleScreen';
import { ResultsScreen } from './screens/ResultsScreen';
import { EndingScreen } from './screens/EndingScreen';

function CurrentScreen() {
  const screen = useGame((s) => s.screen);
  switch (screen) {
    case 'title': return <TitleScreen />;
    case 'story': return <StoryScreen />;
    case 'bond': return <BondScreen />;
    case 'hub': return <HubScreen />;
    case 'skills': return <SkillScreen />;
    case 'inventory': return <InventoryScreen />;
    case 'shop': return <ShopScreen />;
    case 'battle': return <BattleScreen />;
    case 'results': return <ResultsScreen />;
    case 'ending': return <EndingScreen />;
  }
}

/** Screens that are all part of one place. Anywhere else is a cut, and a cut comes up out of black. */
const CAMP = new Set<Screen>(['hub', 'skills', 'inventory', 'shop']);
function Curtain() {
  const screen = useGame((s) => s.screen), last = useRef(screen), cuts = useRef(0);
  if (last.current !== screen) { if (!(CAMP.has(last.current) && CAMP.has(screen))) cuts.current += 1; last.current = screen; }
  return cuts.current ? <div key={cuts.current} className="curtain" aria-hidden="true" /> : null;
}

export default function App() {
  const termsAccepted = useTerms((s) => s.accepted);
  useEffect(() => {
    // fights make their own sounds
    const click = (e: MouseEvent) => { const b = (e.target as Element).closest?.('button'); if (b && !b.closest('.fight')) sfx.tick(); };
    document.addEventListener('click', click, true);
    document.addEventListener('click', fillPhoneScreen, true);
    return () => { document.removeEventListener('click', click, true); document.removeEventListener('click', fillPhoneScreen, true); };
  }, []);
  useEffect(() => keepNewest((back) => {
    const { screen, dialogue, pendingSlot } = useGame.getState();
    return !dialogue && pendingSlot === null && (screen === 'title' || (back && screen === 'hub'));
  }), []);
  // Nothing but the acceptance screen mounts until the terms are accepted - not even the music.
  if (!termsAccepted) {
    return (
      <>
        <Embers />
        <TermsScreen />
      </>
    );
  }
  return (
    <>
      <PaintDefs />
      <Embers />
      <CurrentScreen />
      <Curtain />
      <Guide />
      <MusicPlayer />
      <SettingsPanel />
      <TermsViewer />
    </>
  );
}
