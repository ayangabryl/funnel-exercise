// The briefing itself: loading the stream, playing and pausing, and keeping track of how far the visitor has got.
// The full build, not the light one: this stream carries its sound as a separate audio track,
// and the light build cannot play separate audio tracks (the film would run silent outside Safari).
import hlsUrl from 'hls.js/dist/hls.min.mjs?url';
import { streamUrl, video as videoConfig } from '../config/funnel';
import { byId } from './dom';
import { getState, setState } from './store';
import { saveVisit } from './visit';

// A jump further than this past the furthest point watched is pulled back: replay is free, skipping ahead is not.
const SEEK_TOLERANCE = 2;
const SAVE_EVERY_SECONDS = 5;

type Hls = import('hls.js').default;

const element = () => byId<HTMLVideoElement>('briefing');
// iPhones play the stream themselves. Everything with Media Source Extensions goes through hls.js, including Chrome:
// recent Chrome says it can play HLS natively, then fails on this stream.
const playsHlsNatively = () => !('MediaSource' in window) && element().canPlayType('application/vnd.apple.mpegurl') !== '';

let warmedUp = false;
let hls: Hls | null = null;
let attached = false;
let lastSaved = 0;
let recoveries = 0;

/**
 * Fetches the stream library ahead of the first tap without running it, so the page stays responsive
 * and the tap is still instant. It is a prefetch, the browser's lowest priority, so it never competes with
 * anything the first screen needs. iPhones never need it.
 */
export function warmUp(): void {
  if (warmedUp || playsHlsNatively()) return;
  warmedUp = true;
  const link = document.createElement('link');
  link.rel = 'prefetch';
  link.as = 'script';
  link.href = hlsUrl;
  document.head.append(link);
}

const loadHls = () => import(/* @vite-ignore */ hlsUrl) as Promise<typeof import('hls.js')>;

async function attach(): Promise<void> {
  if (attached) return;
  attached = true;
  const video = element();

  if (playsHlsNatively()) {
    video.src = streamUrl;
    return;
  }

  const { default: HlsPlayer } = await loadHls();
  if (!HlsPlayer.isSupported()) return fail();

  hls = new HlsPlayer({ startPosition: getState().resumeFrom || -1 });
  hls.on(HlsPlayer.Events.ERROR, (_event, data) => {
    if (!data.fatal) return;
    // One retry for a dropped connection and one for a decode error; after that, tell the visitor.
    if (data.type === HlsPlayer.ErrorTypes.NETWORK_ERROR && recoveries++ < 1) hls?.startLoad();
    else if (data.type === HlsPlayer.ErrorTypes.MEDIA_ERROR && recoveries++ < 1) hls?.recoverMediaError();
    else fail();
  });
  hls.loadSource(streamUrl);
  hls.attachMedia(video);
}

function fail(): void {
  element().pause();
  setState({ playback: 'failed' });
}

export async function play(): Promise<void> {
  const video = element();
  setState({ playback: 'playing' });
  try {
    await attach();
    await video.play();
  } catch {
    // The browser refused to start (no gesture, or the stream is not ready): go back to the pill, never fail silently.
    if (getState().playback === 'playing') setState({ playback: getState().reached > 0 ? 'paused' : 'idle' });
  }
}

export function pause(): void {
  element().pause();
}

export function toggle(): void {
  const { playback } = getState();
  if (playback === 'playing') pause();
  else if (playback === 'failed') retry();
  else void play();
}

export function retry(): void {
  recoveries = 0;
  hls?.destroy();
  hls = null;
  attached = false;
  element().removeAttribute('src');
  void play();
}

export function seekTo(seconds: number): void {
  element().currentTime = seconds;
}

export function toggleMute(): void {
  const video = element();
  video.muted = !video.muted;
  setState({ muted: video.muted });
}

function onTimeUpdate(): void {
  const video = element();
  const state = getState();
  const time = video.currentTime;

  const reached = Math.max(state.reached, time);
  setState({ time, reached });

  if (reached - lastSaved >= SAVE_EVERY_SECONDS) {
    lastSaved = reached;
    saveVisit();
  }
}

function onSeeking(): void {
  const video = element();
  const { reached } = getState();
  if (video.currentTime > reached + SEEK_TOLERANCE) video.currentTime = reached;
}

export function initPlayer(): void {
  const video = element();

  video.addEventListener('timeupdate', onTimeUpdate);
  video.addEventListener('seeking', onSeeking);
  video.addEventListener('playing', () => setState({ playback: 'playing' }));
  video.addEventListener('pause', () => getState().playback === 'playing' && setState({ playback: 'paused' }));
  video.addEventListener('ended', () => setState({ playback: 'paused', reached: videoConfig.duration }));
  video.addEventListener('error', () => attached && playsHlsNatively() && fail());

  // A returning visitor picks up where they stopped; native HLS needs the metadata before it can seek.
  video.addEventListener('loadedmetadata', () => {
    const { resumeFrom } = getState();
    if (resumeFrom && video.currentTime < resumeFrom) video.currentTime = resumeFrom;
  });
}
