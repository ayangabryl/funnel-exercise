// Dragging the sheet on a phone: pull it up from the live notes to open the list, pull it down to close the list
// or the small print. The sheet follows the finger; a quick flick is enough, and a half-hearted drag springs back.
import { byId } from './dom';
import { viewBehindDone } from './page';
import { getState, go, subscribe, type State, type View } from './store';

// What a drag in each direction does, per view. A view missing from both cannot be dragged.
const PULL_UP_OPENS: Partial<Record<View, View>> = { live: 'notes' };
const PULL_DOWN_CLOSES: View[] = ['notes', 'legal', 'done'];

const START_DISTANCE = 6; // px of movement before a touch counts as a drag, so taps still work
const COMMIT_DISTANCE = 64; // px dragged that commits without any speed
const COMMIT_VELOCITY = 0.11; // px per ms: a flick this fast commits even when short
const RUBBER_LIMIT = 72; // px the sheet can be pulled the wrong way before it stops giving

const desktop = matchMedia('(min-width: 900px)');

/** Past the allowed direction the sheet still moves, but less the further it is pulled. */
const rubberBand = (distance: number): number =>
  (Math.sign(distance) * RUBBER_LIMIT * Math.abs(distance)) / (RUBBER_LIMIT + Math.abs(distance));

function targetFor(state: State, direction: 'up' | 'down'): View | null {
  if (direction === 'up') return PULL_UP_OPENS[state.view] ?? null;
  if (!PULL_DOWN_CLOSES.includes(state.view)) return null;
  if (state.view === 'legal') return state.back;
  return state.view === 'done' ? viewBehindDone(state) : 'live';
}

/** On a phone, while the film is running, in a view that opens or closes. Not when the view has to scroll: then a swipe scrolls it. */
function canDrag(state: State): boolean {
  if (desktop.matches || state.playback === 'idle') return false;
  if (!(state.view in PULL_UP_OPENS) && !PULL_DOWN_CLOSES.includes(state.view)) return false;
  const view = document.querySelector<HTMLElement>(`.view-${state.view}`);
  return !view || view.scrollHeight <= view.clientHeight + 1;
}

export function initSheet(): void {
  const sheet = byId('sheet');
  const page = byId('page');
  const film = document.querySelector<HTMLElement>('.film')!;
  let pointerId: number | null = null;
  let startY = 0;
  let startTime = 0;
  let dragging = false;
  // How far up the sheet may follow the finger: to where its top will sit once the notes are open.
  let upLimit = 0;
  // The film's height when the drag began, read once so nothing is measured while the finger is moving.
  let filmHeight = 1;

  const offsetFor = (distance: number): number => {
    const direction = distance < 0 ? 'up' : 'down';
    if (!targetFor(getState(), direction)) return rubberBand(distance);
    if (direction === 'down' || -distance <= upLimit) return distance;
    return -(upLimit + rubberBand(-distance - upLimit));
  };

  const swallow = (event: Event) => {
    event.stopPropagation();
    event.preventDefault();
  };

  /** Moves the sheet with the finger. Pulled down, the film's picture scales to follow it so nothing shows between them.
   *  Both are transforms, so a drag never causes layout. */
  const place = (offset: number) => {
    sheet.style.transform = offset ? `translateY(${offset}px)` : '';
    film.style.setProperty('--zoom', (1 + Math.max(0, offset) / filmHeight).toFixed(4));
  };

  const release = () => {
    pointerId = null;
    dragging = false;
    sheet.style.transition = '';
    page.removeAttribute('data-dragging');
  };

  sheet.addEventListener('pointerdown', (event) => {
    // One finger at a time. A drag may start on a row of the list (a tap there still works: it only becomes
    // a drag after a few pixels), but never on a field, a consent box or the main button.
    if (pointerId !== null || !canDrag(getState()) || page.hasAttribute('data-keyboard')) return;
    if ((event.target as HTMLElement).closest('input, label, a, #action')) return;
    // A swipe that starts on text that scrolls (the small print) scrolls that text.
    const scroller = (event.target as HTMLElement).closest<HTMLElement>('[data-scrolls]');
    if (scroller && scroller.scrollHeight > scroller.clientHeight + 1) return;
    pointerId = event.pointerId;
    startY = event.clientY;
    startTime = event.timeStamp;
    // With the notes open the film is a 16:9 strip, so the sheet's top sits at 56.25% of the width.
    upLimit = Math.max(0, sheet.getBoundingClientRect().top - window.innerWidth * 0.5625);
    filmHeight = Math.max(1, film.clientHeight);
  });

  sheet.addEventListener('pointermove', (event) => {
    if (event.pointerId !== pointerId) return;
    const distance = event.clientY - startY;
    if (!dragging) {
      if (Math.abs(distance) < START_DISTANCE) return;
      dragging = true;
      sheet.setPointerCapture(event.pointerId);
      sheet.style.transition = 'none';
      page.setAttribute('data-dragging', '');
      // The finger may have gone down on a row: the click that follows a drag must not press it.
      sheet.addEventListener('click', swallow, { capture: true, once: true });
      window.setTimeout(() => sheet.removeEventListener('click', swallow, { capture: true }), 600 + START_DISTANCE);
    }
    place(offsetFor(distance));
  });

  const end = (event: PointerEvent) => {
    if (event.pointerId !== pointerId) return;
    if (!dragging) return release();

    const distance = event.clientY - startY;
    const velocity = Math.abs(distance) / Math.max(1, event.timeStamp - startTime);
    const target = targetFor(getState(), distance < 0 ? 'up' : 'down');
    const committed = Math.abs(distance) >= COMMIT_DISTANCE || velocity > COMMIT_VELOCITY;
    release();

    if (target && committed && event.type !== 'pointercancel') {
      // Drop the drag offset in the same frame as the view change, so the transition starts from where the finger left it.
      go(target, () => place(0));
    } else {
      place(0);
    }
  };
  sheet.addEventListener('pointerup', end);
  sheet.addEventListener('pointercancel', end);

  // Escape does what pulling the sheet down does.
  document.addEventListener('keydown', (event) => {
    const target = event.key === 'Escape' ? targetFor(getState(), 'down') : null;
    if (target) go(target);
  });

  subscribe((state) => page.toggleAttribute('data-draggable', canDrag(state)));
}
