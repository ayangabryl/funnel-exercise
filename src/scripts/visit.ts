// What the browser remembers about a visit, in one shape and one place: how far the film got,
// whether a call was requested and confirmed, and what the visitor told us.
import { load, save } from '../lib/storage';
import { getState } from './store';

const STORAGE_KEY = 'funnel:v2';

export interface SavedVisit {
  reached: number;
  /** The lead has been sent ("Request my call"). */
  requested: boolean;
  /** The call has been confirmed. */
  registered: boolean;
  firstName: string;
  phone: string;
  answers: Record<string, string>;
}

export function saveVisit(): void {
  const { reached, requested, registered, firstName, phone, answers } = getState();
  save(STORAGE_KEY, { reached, requested, registered, firstName, phone, answers } satisfies SavedVisit);
}

export const loadVisit = (): SavedVisit | null => load<SavedVisit | null>(STORAGE_KEY, null);
