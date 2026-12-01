// Starts every part of the funnel. Each init function wires its own events and subscribes to the store.
import { formatTime, video } from '../config/funnel';
import { initAction } from './action';
import { initAnalytics } from './analytics';
import { initCheckpoints } from './checkpoints';
import { setText } from './dom';
import { initFilm } from './film';
import { initForm } from './form';
import { initLegal } from './legal';
import { initNotes } from './notes';
import { initPage } from './page';
import { initPlaces } from './places';
import { initPlayer } from './player';
import { initSheet } from './sheet';
import { getState, setState } from './store';
import { initViewport } from './viewport';
import { loadVisit } from './visit';

// Too little watched to be worth a "welcome back".
const MIN_RESUME_SECONDS = 10;

// A visitor who reached the last seconds has finished: next time the film starts over rather than at its end.
const FINISHED_WITHIN_SECONDS = 5;

function setFirstScreen(lead: string, key: string, sub: string): void {
  setText('headlineLead', lead);
  setText('headlineKey', key);
  setText('introSub', sub);
}

/** Puts a returning visitor back where they were, and makes the first screen say something true about them. */
function restoreVisit(): void {
  const saved = loadVisit();
  if (!saved) return;

  const finished = saved.reached >= video.duration - FINISHED_WITHIN_SECONDS;
  const resumeFrom = finished ? 0 : saved.reached;

  if (saved.registered) {
    setState({ ...saved, view: 'done', resumeFrom });
    setFirstScreen('You’re registered.', 'Your call is next.', finished ? 'Watch the briefing again while you wait.' : 'Finish the briefing while you wait.');
    return;
  }
  // A call was requested but not yet confirmed: the lead is already sent, so they return to the call step to finish.
  if (saved.requested) {
    setState({ ...saved, view: 'call', resumeFrom, callOpenedAt: Date.now(), now: Date.now() });
    return;
  }
  if (saved.reached < MIN_RESUME_SECONDS) return;

  setState({ reached: saved.reached, resumeFrom });
  const untilOpen = getState().gates.access - saved.reached;
  if (untilOpen > 0) setFirstScreen('Welcome back.', `Pick up at ${formatTime(saved.reached)}.`, `${formatTime(untilOpen)} until access opens.`);
  else setFirstScreen('Welcome back.', 'Access is open.', finished ? 'Watch it again, or go straight on.' : 'Pick up where you stopped, or go straight on.');
}

restoreVisit();
initPlayer();
initPage();
initFilm();
initNotes();
initCheckpoints();
initPlaces();
initForm();
initAction();
initSheet();
initLegal();
initAnalytics();
initViewport();
