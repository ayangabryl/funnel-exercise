import type { APIRoute } from 'astro';
import { cleanAnswers, cleanAttribution, MAX_PER_VISITOR_PER_HOUR, registrationsInLastHour, saveLead, visitorId } from '../../lib/leads';
import { toLead, validate } from '../../lib/rules';

export const prerender = false;

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  });

// Takes a registration: checks it with the same rules as the form, limits how often one visitor can register,
// and stores it once per person (the same email or phone again is answered as a success and stores nothing new). The reply has the shape the original funnel's register.php gave.
// The original's backend is never called; forwarding to the client's CRM would go where the lead is saved.
export const POST: APIRoute = async ({ request }) => {
  let data: Record<string, unknown>;
  try {
    data = await request.json();
  } catch {
    return json(400, { ok: false, error: 'invalid_body' });
  }

  // Honeypot: a filled "website" field means a bot. Answer as if it worked and store nothing.
  if (data.website) return json(200, { ok: true, ret_code: 'held' });

  const lead = toLead(data);
  const errors = validate(lead);
  if (Object.keys(errors).length) return json(422, { ok: false, errors });

  try {
    const visitor = await visitorId(request);
    if ((await registrationsInLastHour(visitor)) >= MAX_PER_VISITOR_PER_HOUR) return json(429, { ok: false, error: 'too_many' });
    const result = await saveLead(lead, cleanAnswers(data.answers), cleanAttribution(data.attribution), visitor);
    // Already a lead: say so in the code, but let the page carry on to the call step exactly as for a new one.
    if (result === 'already_registered') return json(200, { ok: true, ret_code: 'already_registered' });
  } catch (error) {
    console.error('register: could not store the lead', error);
    return json(503, { ok: false, error: 'unavailable' });
  }

  return json(200, { ok: true, ret_code: 'pending_call' });
};
