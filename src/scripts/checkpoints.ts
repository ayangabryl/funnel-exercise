// The checkpoint questions: one tap each, asked while the narrator is on the subject.
// A question takes the place of the ticks in the live notes and stays until it is answered or skipped,
// or until the next one is due. It never blocks the film or the button.
import { answersShownOnCall, checkpoints } from '../config/funnel';
import { all } from './dom';
import { accessIsOpen, getState, setState, subscribe, type State } from './store';

// How long a picked answer stays on screen before the ticks come back.
const SHOW_PICK_MS = 900;

// Questions the visitor skipped or let the next one replace, so they are not asked again.
const passed = new Set<string>();
// The question on screen.
let showing: string | null = null;
let closing = 0;

const block = (id: string) => document.querySelector<HTMLElement>(`.checkpoint[data-checkpoint="${id}"]`)!;

/** The question that belongs on screen now: the latest one the film has reached that is still open. */
function due(state: State): string | null {
  // Once access is open the button is the thing to press; no question competes with it.
  if (state.playback === 'idle' || state.view !== 'live' || state.requested || accessIsOpen(state)) return null;
  const reached = checkpoints.filter((item) => state.time >= item.at);
  const latest = reached[reached.length - 1];
  if (!latest || state.answers[latest.id] || passed.has(latest.id)) return null;
  return latest.id;
}

function show(id: string | null): void {
  if (id === showing) return;
  // A question replaced before it was answered has had its turn.
  if (showing && !getState().answers[showing]) passed.add(showing);
  showing = id;
  checkpoints.forEach((item) => (block(item.id).hidden = item.id !== id));
  document.querySelector('.view-live')!.toggleAttribute('data-asking', id !== null);
}

function pick(id: string, button: HTMLElement): void {
  if (getState().answers[id]) return;
  button.setAttribute('data-picked', '');
  navigator.vibrate?.(12);
  setState({ answers: { ...getState().answers, [id]: button.dataset.answer! }, answeredAt: Date.now() });
  // The answer stays pressed for a moment so the tap is seen to have landed, then the ticks come back.
  window.clearTimeout(closing);
  closing = window.setTimeout(() => show(null), SHOW_PICK_MS);
}

function skip(id: string): void {
  passed.add(id);
  show(null);
}

/** Wherever the summary appears, the visitor sees their own answers as the specialist will: the first few, and a count of the rest. */
function renderTold(state: State): void {
  all('[data-told]').forEach((block) => {
    let shown = 0;
    let more = 0;
    all('[data-checkpoint]', block).forEach((chip) => {
      const mine = state.answers[chip.dataset.checkpoint!] === chip.dataset.answer;
      const visible = mine && shown < answersShownOnCall;
      chip.hidden = !visible;
      if (visible) shown += 1;
      else if (mine) more += 1;
    });
    const rest = block.querySelector<HTMLElement>('[data-told-more]')!;
    rest.hidden = more === 0;
    rest.textContent = `and ${more} more`;
    block.hidden = shown === 0;
  });
}

export function initCheckpoints(): void {
  checkpoints.forEach((item) => {
    block(item.id).addEventListener('click', (event) => {
      const target = event.target as HTMLElement;
      if (target.closest('[data-skip]')) return skip(item.id);
      const answer = target.closest<HTMLElement>('button[data-answer]');
      if (answer) pick(item.id, answer);
    });
  });

  subscribe((state) => {
    // A question with a freshly picked answer stays until its timer clears it.
    if (!(showing && state.answers[showing])) show(due(state));
    renderTold(state);
  });
}
