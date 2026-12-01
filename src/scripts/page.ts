// Page-level state: which view shows, how the film is sized, the step label, the trust line and the small print.
import { formatTime } from '../config/funnel';
import { byId } from './dom';
import { swapText, tickText } from './motion';
import { accessIsOpen, getState, go, holdSecondsLeft, subscribe, type State, type View } from './store';

// Views in which the sheet needs the room, so the film drops to its compact frame.
const COMPACT_FILM: View[] = ['notes', 'details', 'call', 'done', 'legal'];

const STEP: Record<View, string> = {
  intro: 'Step 1 of 3',
  live: 'Step 1 of 3',
  places: 'Step 1 of 3',
  notes: 'Step 1 of 3',
  details: 'Step 2 of 3',
  call: 'Step 3 of 3',
  done: 'Registered',
  legal: '',
};

function trustLine(state: State): string {
  if (state.playback === 'failed') return 'Your place in the briefing is kept.';
  if (state.registered) return 'No payment was taken on this page.';
  switch (state.view) {
    case 'details':
      return holdSecondsLeft(state) ? `Encrypted. Your spot is held for ${formatTime(holdSecondsLeft(state))}.` : 'Encrypted. No payment on this page.';
    case 'call':
      return 'Keep your phone close and on loud.';
    case 'done':
      return 'No payment was taken on this page.';
    case 'places':
      return 'Encrypted. No payment on this page.';
    case 'live':
    case 'notes':
      return accessIsOpen(state) ? 'About a minute. No payment on this page.' : 'Free to watch. No payment on this page.';
    default:
      return 'Free to watch. No payment on this page.';
  }
}

function render(state: State): void {
  const page = byId('page');
  page.dataset.view = state.view;
  page.dataset.playback = state.playback;
  page.dataset.film = COMPACT_FILM.includes(state.view) ? 'compact' : 'full';
  page.toggleAttribute('data-open', accessIsOpen(state));
  page.toggleAttribute('data-registered', state.registered);

  // The small print keeps the step label of the view it was opened from.
  swapText(byId('step'), state.registered ? 'Registered' : STEP[state.view] || STEP[state.back]);
  tickText(byId('trust'), trustLine(state));
}

/** Where "You’re in" closes to: the live notes if the film has been started, otherwise the first screen. */
export const viewBehindDone = (state: State): View => (state.playback === 'idle' ? 'intro' : 'live');

export function initPage(): void {
  byId('smallPrintOpen').addEventListener('click', () => go('legal'));
  // The card about the call opens the next steps; closing them returns to wherever the film is.
  byId('activity').addEventListener('click', () => go('done'));
  byId('doneClose').addEventListener('click', () => go(viewBehindDone(getState())));
  subscribe(render);

  // Pressing play on the first screen moves from the pitch to the live notes.
  subscribe((state, previous) => {
    if (state.view === 'intro' && previous.playback === 'idle' && state.playback === 'playing') go('live');
  });
}
