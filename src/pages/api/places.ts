import type { APIRoute } from 'astro';
import { places } from '../../config/funnel';
import { placesLeft } from '../../lib/leads';

export const prerender = false;

const HOLD_COOKIE = 'place_hold';

// How many places are left comes from the server, never from a timer in the page:
// the number free before this funnel took any registrations, minus the registrations stored since.
const json = (body: unknown) =>
  new Response(JSON.stringify(body), {
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  });

// The functions keep no memory between calls, so the hold travels in a cookie the page cannot edit.
const readHold = (value: string | undefined): number | null => {
  const until = Number(value);
  return Number.isFinite(until) && until > Date.now() ? until : null;
};

/** Reports the places left and, if this visitor has one, when their hold ends. */
export const GET: APIRoute = async ({ cookies }) =>
  json({ total: places.total, left: await placesLeft(places.total), holdUntil: readHold(cookies.get(HOLD_COOKIE)?.value) });

/** Holds one place for this visitor. Asking again while a hold is running returns the same hold. */
export const POST: APIRoute = async ({ cookies }) => {
  const left = await placesLeft(places.total);
  if (left === 0) return json({ total: places.total, left, holdUntil: null });

  const holdUntil = readHold(cookies.get(HOLD_COOKIE)?.value) ?? Date.now() + places.holdSeconds * 1000;
  cookies.set(HOLD_COOKIE, String(holdUntil), {
    path: '/',
    httpOnly: true,
    sameSite: 'lax',
    secure: import.meta.env.PROD,
    expires: new Date(holdUntil),
  });
  return json({ total: places.total, left, holdUntil });
};
