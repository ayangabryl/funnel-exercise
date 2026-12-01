// Sends the same event names as the reference funnel, by watching the state change. No other script calls track().
import { progressMilestones, video } from '../config/funnel';
import { EVENTS, track, trackOnce } from '../lib/track';
import { accessIsOpen, subscribe } from './store';

export function initAnalytics(): void {
  track(EVENTS.PAGE_TRANSITION, { step: 'vsl' });

  subscribe((state, previous) => {
    if (state.playback === 'playing') trackOnce('started', EVENTS.VSL_STARTED);
    if (state.playback === 'failed' && previous.playback !== 'failed') track(EVENTS.ERROR, { where: 'video' });

    const percent = (state.reached / video.duration) * 100;
    progressMilestones.forEach((milestone) => {
      if (percent >= milestone) trackOnce(`progress-${milestone}`, EVENTS.VSL_PROGRESS, { percent: milestone });
    });
    if (state.reached >= video.duration - 1) trackOnce('completed', EVENTS.VSL_COMPLETED);
    if (accessIsOpen(state)) trackOnce('unlocked', EVENTS.CONTENT_UNLOCKED, { at: Math.round(state.reached) });

    if (state.view !== previous.view) {
      if (state.view === 'places') track(EVENTS.CTA_CLICKED, { cta: 'check_availability' });
      if (state.view === 'details') trackOnce('form-shown', EVENTS.FORM_SHOWN);
      if (state.view === 'call') trackOnce('confirm-shown', EVENTS.CONFIRM_SHOWN);
      if (state.view === 'done') trackOnce('confirm-continue', EVENTS.CONFIRM_CONTINUE);
    }

    if (state.question > 0) trackOnce('form-started', EVENTS.FORM_STARTED);
    if (state.submit !== previous.submit) {
      if (state.submit === 'sending') track(EVENTS.FORM_SUBMITTED);
      if (state.submit === 'failed') track(EVENTS.FORM_ERROR);
      if (previous.submit === 'sending' && state.submit === 'idle' && state.view !== 'details') track(EVENTS.FORM_SUCCESS);
    }
    if (state.registered && !previous.registered) track(EVENTS.CONFIRM_AGREED);
  });
}
