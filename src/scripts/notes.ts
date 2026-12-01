// The notes that follow the briefing: the point being made now, a tick for each point covered, and the full list.
import { formatTime, listeningNote, notes, tickAfterSeconds, unlockedNote, unlockedSeconds, video } from '../config/funnel';
import { all, byId, setText } from './dom';
import { streamSentence, swapText, tickText } from './motion';
import { play, seekTo } from './player';
import { accessIsOpen, getState, go, subscribe, type State } from './store';

const FAILED_NOTE = { before: 'Check your connection, then ', key: 'try again', after: '.' };

// Which sentence is on screen, so it is only rewritten when it changes.
let written = '';

const indexAt = (seconds: number): number => notes.findLastIndex((note) => seconds >= note.at);

/** A point is ticked shortly after it has been made, once the visitor has had time to read it. */
const coveredCount = (state: State): number => notes.filter((note) => state.reached >= note.at + tickAfterSeconds).length;

// How long the sheet says "Noted" after an answer.
const NOTED_MS = 1600;

function liveLabel(state: State): string {
  if (state.playback === 'failed') return 'The briefing did not load';
  if (state.playback === 'paused') return 'Paused';
  if (Date.now() - state.answeredAt < NOTED_MS) return 'Noted';
  if (state.registered) return 'You’re registered';
  if (accessIsOpen(state)) return 'Access is open';
  return indexAt(state.time) < 0 ? 'Listening' : 'Now in the briefing';
}

function renderLiveNote(state: State): void {
  if (state.playback === 'idle') return;
  const current = indexAt(state.time);
  // For a few seconds after access opens, the sheet says so; then it goes back to the point being made.
  const sinceOpen = state.time - state.gates.access;
  const justOpened = accessIsOpen(state) && sinceOpen >= 0 && sinceOpen < unlockedSeconds;
  const key = state.playback === 'failed' ? 'failed' : justOpened ? 'unlocked' : String(current);
  if (key === written) return;
  written = key;
  // Before the first point is made there is nothing to note yet, so the sheet says it is listening.
  const sentence = state.playback === 'failed' ? FAILED_NOTE : justOpened ? unlockedNote : current < 0 ? listeningNote : notes[current];
  streamSentence(byId('note'), sentence);
}

function renderProgress(state: State): void {
  const covered = coveredCount(state);
  const current = indexAt(state.time);

  all('#pointsOpen .tick').forEach((tick, index) => tick.toggleAttribute('data-on', index < covered));
  all('#notesList li').forEach((row, index) => {
    // A point opens when the film reaches it, even on a later visit, and stays open.
    const locked = state.reached < notes[index].at;
    if (row.hasAttribute('data-locked') && !locked) {
      row.setAttribute('data-revealed', '');
      window.setTimeout(() => row.removeAttribute('data-revealed'), 1000);
    }
    row.toggleAttribute('data-locked', locked);
    row.toggleAttribute('data-on', index < covered);
    row.toggleAttribute('data-current', state.playback !== 'idle' && index === current);
  });

  setText('pointsCount', `${covered} of ${notes.length} points`);
  tickText(byId('clock'), `${formatTime(state.time)} / ${formatTime(video.duration)}`, 1);
  swapText(byId('liveLabel'), liveLabel(state));
  setText('notesTitle', state.playback === 'idle' ? 'What the briefing covers' : 'Your notes');
}

/** A covered point replays from where it starts. Before the film has started, any row starts it. */
function onRowClick(event: Event): void {
  const row = (event.target as HTMLElement).closest<HTMLElement>('li');
  if (!row) return;
  const state = getState();
  if (state.playback === 'idle') return void play();
  if (row.hasAttribute('data-on')) {
    seekTo(notes[Number(row.dataset.index)].at);
    if (state.playback !== 'playing') void play();
  }
  if (state.view === 'notes') go('live');
}

export function initNotes(): void {
  byId('pointsOpen').addEventListener('click', () => go('notes'));
  byId('notesClose').addEventListener('click', () => go('live'));
  byId('notesList').addEventListener('click', onRowClick);
  subscribe((state) => {
    renderLiveNote(state);
    renderProgress(state);
  });
}
