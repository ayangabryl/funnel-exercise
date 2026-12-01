// The one button. For each view, this says what it reads, what its side note is, whether it is waiting, and what it does.
import { formatTime, holdToConfirmMs, video } from '../config/funnel';
import { byId } from './dom';
import { swapText, tickText } from './motion';
import { confirmCall, continueDetails } from './form';
import { checkPlaces } from './places';
import { viewBehindDone } from './page';
import { play, retry } from './player';
import { accessIsOpen, callWaitLeft, getState, go, holdSecondsLeft, setState, subscribe, type State, type View } from './store';

interface Action {
  label: string;
  note: string;
  /** An arrow after the note: forward for a next step, back for a return. */
  arrow?: 'forward' | 'back';
  /** While waiting, holding the button down runs the action early. */
  hold?: boolean;
  /** 0 to 1 while the button is waiting on something; leave out when it can be pressed. */
  waiting?: number;
  run?: () => void;
}

const paused = (state: State) => state.playback === 'paused';

function watching(state: State): Action {
  if (state.registered) return { label: 'You’re registered', note: 'next steps', arrow: 'forward', run: () => go('done') };

  if (!accessIsOpen(state)) {
    const left = state.gates.access - state.reached;
    return { label: 'Get access', note: paused(state) ? 'paused' : `opens in ${formatTime(left)}`, waiting: state.reached / state.gates.access };
  }
  if (holdSecondsLeft(state)) {
    return { label: 'Claim my spot', note: `held for ${formatTime(holdSecondsLeft(state))}`, run: () => go('details') };
  }
  return { label: 'Check availability', note: '', arrow: 'forward', run: () => void checkPlaces() };
}

const ACTIONS: Record<View, (state: State) => Action> = {
  // The first screen. A returning visitor gets a label that is true for them: never a countdown that has already run out.
  intro: (state) => {
    const start = () => void play();
    const finished = state.reached >= video.duration - 5;
    if (finished) return { label: 'Watch it again', note: `${video.minutes} min`, run: start };
    if (!state.resumeFrom) return { label: 'Play with sound', note: `${video.minutes} min`, run: start };
    const untilOpen = state.gates.access - state.reached;
    const note = untilOpen > 0 ? `${formatTime(untilOpen)} to go` : `${formatTime(video.duration - state.reached)} left`;
    return { label: 'Resume with sound', note, run: start };
  },

  live: watching,
  notes: watching,

  places: (state) => {
    const { status } = state.places;
    if (status === 'checking' || status === 'counting') return { label: 'Checking', note: '', waiting: 1 };
    if (status === 'lapsed') return { label: 'Check again', note: '', arrow: 'forward', run: () => void checkPlaces() };
    if (status === 'full') return { label: 'Leave my details', note: '', arrow: 'forward', run: () => go('details') };
    return { label: 'Claim my spot', note: '3 details', arrow: 'forward', run: () => go('details') };
  },

  details: (state) => {
    if (state.submit === 'sending') return { label: 'Sending', note: '', waiting: 1 };
    if (state.question < 2) return { label: 'Continue', note: `${state.question + 1} of 3`, run: continueDetails };
    return { label: state.submit === 'failed' ? 'Try again' : 'Request my call', note: '', arrow: 'forward', run: continueDetails };
  },

  // A short wait, then an ordinary tap. Holding the button skips the wait; nobody is made to hold.
  call: (state) => {
    const left = callWaitLeft(state);
    if (!left) return { label: 'Confirm the call', note: '', arrow: 'forward', run: confirmCall };
    return { label: 'Confirm the call', note: `or hold · ${formatTime(Math.ceil(left))}`, waiting: 1 - left / state.gates.call, hold: true, run: confirmCall };
  },

  // The film is still there behind this view; the button goes back to it without restarting anything.
  done: (state) => ({ label: 'Back to the briefing', note: '', arrow: 'back', run: () => go(viewBehindDone(state)) }),

  legal: (state) => ({ label: 'Back to the briefing', note: '', arrow: 'back', run: () => go(state.back) }),
};

/** A failed film overrides everything except the small print: the button becomes the way to try again. */
function actionFor(state: State): Action {
  if (state.playback === 'failed' && state.view !== 'legal') {
    return { label: 'Try again', note: `saved at ${formatTime(state.reached)}`, run: retry };
  }
  return ACTIONS[state.view](state);
}

function render(state: State, previous: State): void {
  const button = byId('action');
  const action = actionFor(state);
  const isWaiting = action.waiting !== undefined;

  swapText(byId('actionLabel'), action.label);
  tickText(byId('actionNote'), action.note);
  button.toggleAttribute('data-waiting', isWaiting);
  if (action.arrow) button.dataset.arrow = action.arrow;
  else delete button.dataset.arrow;
  button.toggleAttribute('data-hold', Boolean(action.hold));
  button.setAttribute('aria-disabled', String(isWaiting && !action.hold));
  button.style.setProperty('--progress', (action.waiting ?? 0).toFixed(3));

  // The moment access opens: the button pops once.
  if (accessIsOpen(state) && !accessIsOpen(previous)) {
    button.setAttribute('data-opened', '');
    navigator.vibrate?.(12);
  }
  if (state.view !== previous.view) button.removeAttribute('data-opened');
}

/**
 * Hold to skip a wait. A press starts the fill; holding for the full time runs the action; letting go early cancels.
 * Nobody has to hold: the wait ends by itself and the button then takes a tap, and a keyboard activates it at any time.
 */
function initHold(button: HTMLElement): void {
  let timer = 0;

  const cancel = () => {
    window.clearTimeout(timer);
    button.removeAttribute('data-holding');
  };

  button.style.setProperty('--hold-ms', `${holdToConfirmMs}ms`);

  button.addEventListener('pointerdown', (event) => {
    const action = actionFor(getState());
    if (!action.hold || !event.isPrimary) return;
    button.setPointerCapture(event.pointerId);
    button.setAttribute('data-holding', '');
    timer = window.setTimeout(() => {
      cancel();
      navigator.vibrate?.([12, 40, 24]);
      action.run?.();
    }, holdToConfirmMs);
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach((type) => button.addEventListener(type, cancel));
  button.addEventListener('contextmenu', (event) => actionFor(getState()).hold && event.preventDefault());

  // The call step's wait runs by the clock, so the button is re-read while it counts down.
  window.setInterval(() => {
    const state = getState();
    if (state.view === 'call' && callWaitLeft(state) > 0) setState({ now: Date.now() });
  }, 250);
}

export function initAction(): void {
  const button = byId('action');
  initHold(button);
  button.addEventListener('click', (event) => {
    const action = actionFor(getState());
    // While the wait runs, a pointer's tap does nothing yet (holding skips it). A keyboard or assistive click
    // has detail 0 and runs the action at once, so the wait never blocks anyone who cannot hold.
    if (action.hold && event.detail > 0) return;
    action.run?.();
  });
  subscribe(render);
}
