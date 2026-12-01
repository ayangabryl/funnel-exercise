// Everything a marketer may want to change lives here: the video, the timings, the notes and the places.

export const brand = 'britequant';

// The reference funnel's Mux asset, used as the stand-in video.
export const video = {
  playbackId: 'B00k4dwSuB8s8iRoGLcEPBP9NaXa8DvZpZEntjssTyyo',
  duration: 785,
  minutes: 13,
} as const;

export const streamUrl = `https://stream.mux.com/${video.playbackId}.m3u8`;

export interface Gates {
  /** Seconds of the briefing a visitor must reach before access opens. */
  access: number;
  /** Seconds on the call step before the button can simply be tapped. Holding the button skips this. */
  call: number;
}

export const gates: Gates = { access: 516, call: 10 };

// Short gates for reviewers: add ?demo to the URL. Access opens just after the first point has been written and ticked.
export const demoGates: Gates = { access: 45, call: 10 };

/** How long the button is held to skip the wait on the call step, in milliseconds. */
export const holdToConfirmMs = 1200;

export interface Note {
  /** Second of the briefing at which the narrator makes this point. */
  at: number;
  /** The point in a few words, for the list of notes and the first-screen preview. */
  title: string;
  /** The sentence, split so the key phrase can be lit: before + key + after. */
  before: string;
  key: string;
  after: string;
}

// The main points the narrator makes, in his order, timed from the transcript (docs/vsl-transcript.srt).
// The film's performance claims (accuracy, example returns) are left to the film: the page does not repeat them.
export const notes: Note[] = [
  { at: 31, title: 'An AI tells you what to trade', before: 'Deep Blue is an AI that ', key: 'tells you what to trade', after: '.' },
  { at: 127, title: 'Built to level the field', before: 'Built to ', key: 'level the field', after: ' with Wall Street.' },
  { at: 207, title: 'Trained on 20 years of markets', before: 'Trained on ', key: '20 years of market data', after: '.' },
  { at: 302, title: 'Money stays in your account', before: 'Your money ', key: 'never leaves', after: ' your broker account.' },
  { at: 360, title: '$300 to start, no fees', before: '$300 to start. ', key: 'No setup or monthly fees', after: '.' },
  { at: 379, title: 'Only 250 people get in', before: 'This beta takes ', key: 'only 250 people', after: '.' },
  { at: 422, title: 'One five-minute call', before: 'Register, then ', key: 'one five-minute call', after: '.' },
  { at: 498, title: 'No trading experience needed', before: 'It signals, you trade. ', key: 'No experience needed', after: '.' },
];

/** A point is ticked this many seconds after the narrator starts making it. */
export const tickAfterSeconds = 6;

export interface Checkpoint {
  id: 'experience' | 'goal' | 'time' | 'trust' | 'safety' | 'budget';
  /** Second of the briefing at which the question appears. */
  at: number;
  ask: string;
  /** Each answer, and how it reads back to the visitor on the call step and to the specialist. */
  answers: { label: string; chip: string }[];
}

// One tap each, spread across the wait for access so there is never long with nothing to do: the first arrives
// within seconds, because the first minute is when people leave. Each is asked while the narrator is on its subject,
// and the answers travel with the lead, so the specialist calls someone they already know a little.
// A question stays until it is answered or skipped, or until the next one is due. It never blocks the film or the button.
export const checkpoints: Checkpoint[] = [
  { id: 'experience', at: 6, ask: 'Have you traded before?', answers: [{ label: 'Never', chip: 'New to trading' }, { label: 'A little', chip: 'Some trading experience' }, { label: 'Yes', chip: 'Has traded before' }] },
  { id: 'goal', at: 75, ask: 'What would you want from this?', answers: [{ label: 'Extra income', chip: 'Goal: extra income' }, { label: 'Savings', chip: 'Goal: long-term savings' }, { label: 'Just curious', chip: 'Just curious for now' }] },
  { id: 'time', at: 140, ask: 'How much time could you give it a day?', answers: [{ label: 'Minutes', chip: 'Has a few minutes a day' }, { label: 'An hour', chip: 'Has about an hour a day' }, { label: 'More', chip: 'Has more than an hour a day' }] },
  { id: 'trust', at: 215, ask: 'An AI making the pick: how does that sit?', answers: [{ label: 'Curious', chip: 'Curious about the AI' }, { label: 'Sceptical', chip: 'Sceptical about the AI' }] },
  { id: 'safety', at: 308, ask: 'Is keeping your money safe your main worry?', answers: [{ label: 'Yes', chip: 'Wants money kept safe' }, { label: 'Not really', chip: 'Safety is not the main worry' }] },
  { id: 'budget', at: 366, ask: 'Could you start with $300?', answers: [{ label: 'Yes', chip: 'Can start with $300' }, { label: 'Not yet', chip: 'Not ready for $300 yet' }] },
];

/** How many of the visitor's answers are shown back to them on the call step; the rest are counted. */
export const answersShownOnCall = 3;

// What the sheet says while the film is playing but the first point has not been made yet.
export const listeningNote = { before: 'Listening. Each point lands here ', key: 'as it is made', after: '.' };

// What the sheet says for a few seconds at the moment access opens.
export const unlockedNote = { before: 'You stayed for it. ', key: 'Access is open', after: '.' };
export const unlockedSeconds = 5;

// The bars over the film: the opening, one bar per point, then the stretch after access opens.
export const chapterBounds: number[] = [0, ...notes.map((note) => note.at), gates.access, video.duration];

export const places = {
  /** The film says 250 people are taken into the beta. */
  total: 250,
  /** How long one place is held for a visitor, in seconds. */
  holdSeconds: 600,
} as const;

export const endpoints = {
  register: '/api/register',
  places: '/api/places',
} as const;

// Share of the film watched at which a progress event is sent.
export const progressMilestones = [25, 50, 75, 90] as const;

export const formatTime = (seconds: number): string => {
  const whole = Math.max(0, Math.floor(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
};
