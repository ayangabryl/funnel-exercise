// The availability step: asks the server how many spots are left and holds one for this visitor.
// Nothing here invents a number. The count and the hold both come from /api/places. What moves on screen is the
// count being read out, the hold on the visitor's spot running down, and a real change when the server reports one.
import 'number-flow';
import 'number-flow/group';
import type NumberFlow from 'number-flow';
import { endpoints, places as placesConfig } from '../config/funnel';
import { load, save } from '../lib/storage';
import { byId } from './dom';
import { streamSentence, swapText, type Sentence } from './motion';
import { getState, go, holdSecondsLeft, setState, subscribe, type PlacesStatus, type State } from './store';

const HOLD_KEY = 'funnel:hold';
// Long enough for the check to be seen; the request itself usually returns sooner.
const MIN_CHECK_MS = 700;
// How long the count takes to roll down from the size of the beta to what is left.
const ROLL_MS = 1300;
// How often the count is re-read from the server while a hold is running.
const REFRESH_MS = 10_000;
// How long the label says that a spot has just gone, after the server reports one fewer.
const JUST_TAKEN_MS = 5_000;
// Under this many seconds the hold is in its last minute.
const ENDING_SECONDS = 60;

interface PlacesReply {
  total: number;
  left: number;
  holdUntil: number | null;
}

const { total, holdSeconds } = placesConfig;

const LABEL: Record<PlacesStatus, string> = {
  unknown: 'Checking spots in the beta',
  checking: 'Checking spots in the beta',
  counting: 'Counting what is left',
  held: 'Spots in the beta',
  lapsed: 'Your hold ended',
  full: 'The beta is full',
};

/** The words under the figure. The figure itself is the number, so each sentence starts after it. */
function sentence(status: PlacesStatus): Sentence {
  if (status === 'held') return { before: `of ${total} spots left. `, key: 'One is held for you.', after: '' };
  if (status === 'lapsed') return { before: `of ${total} spots left. Your hold ended. `, key: 'Check again.', after: '' };
  if (status === 'full') return { before: `of ${total} spots left. `, key: 'Join the waiting list.', after: '' };
  return { before: `spots in the beta. `, key: 'Counting what is left', after: '.' };
}

// When the server last reported fewer spots than before.
let lastTakenAt = 0;
let written = '';

const flow = (id: string) => document.getElementById(id) as unknown as NumberFlow;

/** Sets a NumberFlow's value; it animates only the digits that change, rolling them in the direction of the change. */
function show(id: string, value: number): void {
  const element = flow(id);
  if (element.value !== value) element.update(value);
}

/** The number the figure shows: the whole beta until the server has answered, then what is left. */
const figure = (state: State): number =>
  state.places.status === 'unknown' || state.places.status === 'checking' ? total : state.places.left;

function render(state: State): void {
  const { status } = state.places;
  const value = figure(state);

  show('placesCount', value);

  const bar = byId('placesBar');
  bar.style.setProperty('--taken', ((total - value) / total).toFixed(4));
  bar.toggleAttribute('data-held', status === 'held');

  const justTaken = status === 'held' && Date.now() - lastTakenAt < JUST_TAKEN_MS;
  swapText(byId('placesLabel'), justTaken ? 'A spot was just taken' : LABEL[status]);

  const hold = byId('placesHold');
  hold.hidden = status !== 'held';
  if (status === 'held') {
    const left = holdSecondsLeft(state);
    show('holdMinutes', Math.floor(left / 60));
    show('holdSeconds', left % 60);
    byId('placesRing').style.setProperty('--used', (100 * (1 - left / holdSeconds)).toFixed(2));
    const ending = left <= ENDING_SECONDS;
    hold.toggleAttribute('data-ending', ending);
    swapText(byId('placesHoldText'), ending ? 'Last minute to claim it' : 'Your spot is held for');
  }

  const key = status === 'unknown' || status === 'checking' || status === 'counting' ? 'checking' : status;
  if (key !== written) {
    written = key;
    streamSentence(byId('placesNote'), sentence(status));
  }
  if (status !== 'counting') {
    const words = sentence(status);
    const spoken = `${value} ${words.before}${words.key}${words.after}`;
    const live = byId('placesSpoken');
    if (live.textContent !== spoken) live.textContent = spoken;
  }
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function ask(method: 'GET' | 'POST'): Promise<PlacesReply> {
  const response = await fetch(endpoints.places, { method });
  if (!response.ok) throw new Error(`places ${response.status}`);
  return (await response.json()) as PlacesReply;
}

/** Reads the server's count out: the figure rolls down from the whole beta to what is left, and the bar fills with it. */
async function rollOut(left: number): Promise<void> {
  setState({ places: { ...getState().places, status: 'counting', left } });
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) await wait(ROLL_MS + 200);
}

/** Asks for a spot. If the server cannot be reached, the visitor goes straight to the form: a lead is never blocked on this. */
export async function checkPlaces(): Promise<void> {
  setState({ places: { ...getState().places, status: 'checking' } });
  go('places');

  try {
    const [reply] = await Promise.all([ask('POST'), wait(MIN_CHECK_MS)]);
    if (reply.left === 0) return setState({ places: { status: 'full', left: 0, holdUntil: 0 } });
    if (!reply.holdUntil || reply.holdUntil <= Date.now()) throw new Error('no hold in reply');

    await rollOut(reply.left);
    save(HOLD_KEY, { left: reply.left, holdUntil: reply.holdUntil });
    setState({ now: Date.now(), places: { status: 'held', left: reply.left, holdUntil: reply.holdUntil } });
    navigator.vibrate?.(12);
  } catch {
    setState({ places: { status: 'unknown', left: 0, holdUntil: 0 } });
    go('details');
  }
}

/** When the hold runs out the place goes back; details already typed are kept. */
function lapse(): void {
  const state = getState();
  setState({ places: { ...state.places, status: 'lapsed', holdUntil: 0 } });
  if (state.view === 'details') go('places');
}

/** While a hold runs, the count is re-read. If other people have taken spots since, the figure rolls down to show it. */
async function refresh(): Promise<void> {
  const state = getState();
  if (state.places.status !== 'held' || state.registered || document.hidden) return;
  try {
    const reply = await ask('GET');
    const current = getState().places;
    if (current.status === 'held' && reply.left > 0 && reply.left < current.left) {
      lastTakenAt = Date.now();
      setState({ places: { ...current, left: reply.left } });
      navigator.vibrate?.(8);
    }
  } catch {
    // The count on screen stays as it was; the hold is not affected.
  }
}

export function initPlaces(): void {
  // The count rolls down to what is left; the clock counts down, its seconds wrapping at 59.
  const roll = { duration: ROLL_MS, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' };
  Object.assign(flow('placesCount'), { trend: -1, spinTiming: roll, transformTiming: { duration: 600, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' } });
  // A clock ticks every second, so each tick has to settle well inside that second to stay readable.
  const tick = { duration: 450, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' };
  Object.assign(flow('holdMinutes'), { trend: -1, spinTiming: tick, transformTiming: tick });
  Object.assign(flow('holdSeconds'), { trend: -1, spinTiming: tick, transformTiming: tick, format: { minimumIntegerDigits: 2 }, digits: { 1: { max: 5 } } });

  // A hold made earlier in this browser is still running after a reload.
  const saved = load<{ left: number; holdUntil: number } | null>(HOLD_KEY, null);
  if (saved && saved.holdUntil > Date.now()) setState({ places: { status: 'held', ...saved } });

  subscribe(render);

  setInterval(() => {
    const state = getState();
    if (state.places.status !== 'held' || state.registered) return;
    setState({ now: Date.now() });
    if (holdSecondsLeft(getState()) === 0) lapse();
  }, 1000);

  setInterval(() => void refresh(), REFRESH_MS);
}
