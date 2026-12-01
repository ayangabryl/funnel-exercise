// What sits on the film: the chapter bars, the pill, the mute button and the silent opening clip.
import { chapterBounds } from '../config/funnel';
import { all, byId } from './dom';
import { swapText } from './motion';
import { toggle, toggleMute, warmUp } from './player';
import { subscribe, type Playback, type State } from './store';

const PILL_LABEL: Record<Playback, string> = {
  idle: 'Tap for sound',
  playing: 'Pause',
  paused: 'Resume',
  failed: 'Try again',
};

function renderChapters(state: State): void {
  all('#chapters i').forEach((bar, index) => {
    const start = chapterBounds[index];
    const end = chapterBounds[index + 1];
    const share = (seconds: number) => Math.min(1, Math.max(0, (seconds - start) / (end - start))).toFixed(3);
    bar.style.setProperty('--reached', share(state.reached));
    bar.style.setProperty('--filled', share(state.time));
  });
}

function renderControls(state: State): void {
  swapText(byId('pillLabel'), PILL_LABEL[state.playback]);
  byId('filmToggle').setAttribute('aria-label', PILL_LABEL[state.playback]);
  const mute = byId('mute');
  mute.setAttribute('aria-pressed', String(state.muted));
  mute.setAttribute('aria-label', state.muted ? 'Unmute' : 'Mute');
}

/** Plays a short silent clip over the poster once the page has settled, so the first screen is already moving. */
function startOpeningClip(): void {
  const clip = byId<HTMLVideoElement>('opening');
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (connection?.saveData || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  clip.src = matchMedia('(min-width: 900px)').matches ? clip.dataset.wide! : clip.dataset.phone!;
  clip.addEventListener('playing', () => clip.setAttribute('data-ready', ''), { once: true });
  clip.play().catch(() => {
    // Autoplay refused (low-power mode, for one): the poster stays, which is fine.
  });
}

function stopOpeningClip(): void {
  const clip = byId<HTMLVideoElement>('opening');
  clip.pause();
  clip.removeAttribute('src');
  clip.load();
}

export function initFilm(): void {
  byId('filmToggle').addEventListener('click', toggle);
  byId('mute').addEventListener('click', toggleMute);

  subscribe((state, previous) => {
    renderChapters(state);
    renderControls(state);
    if (previous.playback === 'idle' && state.playback !== 'idle') stopOpeningClip();
  });

  // After load and when the browser is idle, so neither the clip nor the stream library competes with first paint.
  const whenIdle = window.requestIdleCallback ?? ((run: () => void) => setTimeout(run, 1200));
  const settle = () => whenIdle(() => { startOpeningClip(); warmUp(); });
  if (document.readyState === 'complete') settle();
  else window.addEventListener('load', settle, { once: true });
}
