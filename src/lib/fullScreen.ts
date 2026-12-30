// On a phone the game takes the whole screen. Browsers only allow that in answer to a touch, so it is
// asked for on every tap that finds the browser's bars showing: the first one, and the first after
// coming back from another app. iPhones refuse web pages altogether; there the game fills the screen
// when it is opened from the Home Screen (see manifest.webmanifest). The Android app hides the bars
// itself (MainActivity.java).

type Shell = { Capacitor?: { isNativePlatform?: () => boolean } };

const isPhone = () => matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 600;
const isApp = () => !!(window as Shell).Capacitor?.isNativePlatform?.() || matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches;

export function fillPhoneScreen(): void {
  const page = document.documentElement;
  if (document.fullscreenElement || !page.requestFullscreen || !isPhone() || isApp()) return;
  page.requestFullscreen({ navigationUI: 'hide' }).catch(() => { /* not allowed here: play on with the bars */ });
}
