// The funnel's state in one place. Every script reads it and reacts to changes; none keeps its own copy.
import { demoGates, gates, type Gates } from '../config/funnel';

export type View = 'intro' | 'live' | 'places' | 'notes' | 'details' | 'call' | 'done' | 'legal';
export type Playback = 'idle' | 'playing' | 'paused' | 'failed';
export type PlacesStatus = 'unknown' | 'checking' | 'counting' | 'held' | 'lapsed' | 'full';
export type SubmitStatus = 'idle' | 'sending' | 'failed';

export interface State {
  view: View;
  /** The view the small print returns to. */
  back: View;
  playback: Playback;
  muted: boolean;
  /** Where the film is now, in seconds. Drives the live note. */
  time: number;
  /** The furthest point watched. Never goes back, so replaying a note un-ticks nothing. */
  reached: number;
  /** Set when a returning visitor has a point to pick up from. */
  resumeFrom: number;
  gates: Gates;
  /** Which of the three questions is showing: 0, 1 or 2. */
  question: number;
  submit: SubmitStatus;
  places: { status: PlacesStatus; left: number; holdUntil: number };
  /** The wall clock, refreshed each second while a hold is counting down. */
  now: number;
  /** When the call step opened (wall clock, ms). Its short wait counts from here. */
  callOpenedAt: number;
  /** The visitor's answers to the checkpoint questions, by checkpoint id. */
  answers: Record<string, string>;
  /** When the last answer was given (wall clock, ms). The sheet says "Noted" for a moment after it. */
  answeredAt: number;
  /** The lead has been sent; the call is not yet confirmed. */
  requested: boolean;
  /** The call has been confirmed. */
  registered: boolean;
  firstName: string;
  phone: string;
}

type Listener = (state: State, previous: State) => void;

const isDemo = new URLSearchParams(location.search).has('demo');

let state: State = {
  view: 'intro',
  back: 'intro',
  playback: 'idle',
  muted: false,
  time: 0,
  reached: 0,
  resumeFrom: 0,
  gates: isDemo ? demoGates : gates,
  question: 0,
  submit: 'idle',
  places: { status: 'unknown', left: 0, holdUntil: 0 },
  now: Date.now(),
  callOpenedAt: 0,
  answers: {},
  answeredAt: 0,
  requested: false,
  registered: false,
  firstName: '',
  phone: '',
};

const listeners = new Set<Listener>();

export const getState = (): State => state;

export function setState(patch: Partial<State>): void {
  const previous = state;
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener(state, previous));
}

/** Runs the listener now and again after every change. */
export function subscribe(listener: Listener): void {
  listeners.add(listener);
  listener(state, state);
}

/**
 * Changes view inside a view transition, so the film and the sheet move as one piece.
 * `alongside` runs in the same frame as the change (the sheet gesture uses it to drop its drag offset).
 */
export function go(view: View, alongside?: () => void): void {
  const change = () => {
    alongside?.();
    setState({ view, back: view === 'legal' ? state.view : state.back });
  };
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!document.startViewTransition || calm) return change();
  // A second change can arrive before the first has finished animating. The browser then skips the first and
  // rejects its promises; the page is already in the right state, so there is nothing to handle.
  const transition = document.startViewTransition(change);
  transition.ready.catch(() => {});
  transition.finished.catch(() => {});
}

// What the state means, in one place.

export const accessIsOpen = (s: State): boolean => s.reached >= s.gates.access;

/** Seconds until the call step's button can simply be tapped. The wait is by the clock, not by the film. */
export const callWaitLeft = (s: State): number => Math.max(0, s.gates.call - (s.now - s.callOpenedAt) / 1000);

export const holdSecondsLeft = (s: State): number =>
  s.places.status === 'held' ? Math.max(0, Math.round((s.places.holdUntil - s.now) / 1000)) : 0;
