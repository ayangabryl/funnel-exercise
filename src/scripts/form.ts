// Step 2 and step 3: the three questions, their errors, sending the lead, and confirming the call.
import { endpoints } from '../config/funnel';
import { getAttribution } from '../lib/attribution';
import { validate, type Lead, type LeadErrors, type LeadField } from '../lib/rules';
import { all, byId } from './dom';
import { shake } from './motion';
import { getState, go, setState, subscribe } from './store';
import { saveVisit } from './visit';

// Which fields each question asks for, in order.
const QUESTIONS: LeadField[][] = [['firstName', 'lastName'], ['email'], ['phone', 'consent']];

const input = (field: string) => byId<HTMLInputElement>(field);

const readLead = (): Lead => ({
  firstName: input('firstName').value.trim(),
  lastName: input('lastName').value.trim(),
  email: input('email').value.trim(),
  phone: input('phone').value.trim(),
  consent: input('consent').checked,
});

function showError(field: string, message: string): void {
  const control = input(field);
  const text = byId(`${field}-error`);
  if (message) control.setAttribute('aria-invalid', 'true');
  else control.removeAttribute('aria-invalid');
  text.querySelector('span:last-child')!.textContent = message;
  text.hidden = !message;
}

/** Shows each message under its field, then takes the visitor to the first one. */
function showErrors(errors: LeadErrors): void {
  const fields = Object.keys(errors) as LeadField[];
  fields.forEach((field) => showError(field, errors[field]!));
  if (!fields.length) return;

  const first = input(fields[0]);
  first.focus({ preventScroll: true });
  shake(first.closest<HTMLElement>('.consent') ?? first);
}

function heading(question: number): string[] {
  const name = input('firstName').value.trim().split(/\s+/)[0];
  if (question === 1) return [`Nearly there, ${name}.`, 'Where do we reach you?'];
  if (question === 2) return [`Last one, ${name}.`, 'The number to call.'];
  return ['Three details,', 'then one call.'];
}

function renderQuestion(question: number): void {
  all('#details .question').forEach((card, index) => {
    card.dataset.position = index < question ? 'past' : index === question ? 'now' : 'next';
    card.inert = index !== question;
  });
  all('#detailsProgress i').forEach((bar, index) => bar.toggleAttribute('data-on', index <= question));

  const [first, second] = heading(question);
  byId('detailsTitle').replaceChildren(first, document.createElement('br'), second);
}

async function sendLead(lead: Lead): Promise<void> {
  setState({ submit: 'sending' });
  showError('details', '');

  try {
    const response = await fetch(endpoints.register, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ...lead, website: input('website').value, attribution: getAttribution(), answers: getState().answers }),
    });
    const reply = (await response.json()) as { ok: boolean; errors?: LeadErrors };

    // The server found a problem the page did not: show it on the question it belongs to.
    if (response.status === 422 && reply.errors) {
      const firstBad = QUESTIONS.findIndex((fields) => fields.some((field) => reply.errors![field]));
      setState({ submit: 'idle', question: Math.max(0, firstBad) });
      return showErrors(reply.errors);
    }
    if (response.status === 429) {
      setState({ submit: 'failed' });
      return showError('details', 'This connection has registered several times already. Try again in an hour.');
    }
    if (!response.ok || !reply.ok) throw new Error(`register ${response.status}`);

    (document.activeElement as HTMLElement | null)?.blur();
    setState({ submit: 'idle', requested: true, firstName: lead.firstName.split(/\s+/)[0], phone: lead.phone, callOpenedAt: Date.now(), now: Date.now() });
    // Remembered at once: the lead has been sent, so a reload must come back to this step, not to an empty form.
    saveVisit();
    go('call');
  } catch {
    setState({ submit: 'failed' });
    showError('details', 'That did not send. Check your connection and try again.');
  }
}

/** The button on step 2: check the current question, then move on or send the lead. */
export function continueDetails(): void {
  const { question, submit } = getState();
  if (submit === 'sending') return;

  const lead = readLead();
  const errors = validate(lead, QUESTIONS[question]);
  if (Object.keys(errors).length) return showErrors(errors);

  if (question < QUESTIONS.length - 1) {
    setState({ question: question + 1 });
    input(QUESTIONS[question + 1][0]).focus({ preventScroll: true });
    return;
  }
  void sendLead(lead);
}

/** The button on step 3: the visitor agrees to the verification call. */
export function confirmCall(): void {
  setState({ registered: true });
  saveVisit();
  go('done');
}

function renderPersonalDetails(firstName: string, phone: string): void {
  if (!firstName) return;
  byId('callNumber').textContent = `will call ${phone}`;
  byId('doneCall').textContent = `A specialist calls ${phone}`;
  byId('doneTitle').textContent = `You’re in, ${firstName}. Answer the call to keep your spot.`;
}

export function initForm(): void {
  const form = byId<HTMLFormElement>('details');

  form.addEventListener('submit', (event) => event.preventDefault());
  // The keyboard's Go key does what the button does.
  form.addEventListener('keydown', (event) => {
    const target = event.target as HTMLInputElement;
    if (event.key === 'Enter' && target.matches('input:not([type="checkbox"])')) {
      event.preventDefault();
      continueDetails();
    }
  });
  // An error clears as soon as the visitor starts fixing it.
  form.addEventListener('input', (event) => {
    const { id } = event.target as HTMLInputElement;
    if (id && id !== 'website') showError(id, '');
  });

  subscribe((state, previous) => {
    if (state.question !== previous.question || state === previous) renderQuestion(state.question);
    if (state.firstName !== previous.firstName || state === previous) renderPersonalDetails(state.firstName, state.phone);
  });
}
