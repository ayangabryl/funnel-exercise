// Server only: reading and writing leads in D1. The API routes and the /leads page go through here; nothing else touches the table.
import { env } from 'cloudflare:workers';
import { checkpoints } from '../config/funnel';
import type { Lead } from './rules';

export interface StoredLead {
  id: number;
  created_at: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  answers: string;
  attribution: string;
}

/** One visitor may register this many times an hour. Enough for a household on one connection, not for a script. */
export const MAX_PER_VISITOR_PER_HOUR = 5;

const MAX_FIELD_LENGTH = 200;

/** Keeps only answers that match a real question and one of its real options. */
export function cleanAnswers(input: unknown): Record<string, string> {
  const answers: Record<string, string> = {};
  if (!input || typeof input !== 'object') return answers;
  for (const checkpoint of checkpoints) {
    const given = (input as Record<string, unknown>)[checkpoint.id];
    if (checkpoint.answers.some((answer) => answer.label === given)) answers[checkpoint.id] = given as string;
  }
  return answers;
}

/** Keeps short text values only: the campaign fields are whatever the ad platform put in the URL. */
export function cleanAttribution(input: unknown): Record<string, string> {
  const attribution: Record<string, string> = {};
  if (!input || typeof input !== 'object') return attribution;
  for (const [key, value] of Object.entries(input as Record<string, unknown>).slice(0, 12)) {
    if (typeof value === 'string' && value) attribution[key.slice(0, 40)] = value.slice(0, MAX_FIELD_LENGTH);
  }
  return attribution;
}

/** A stable, anonymous id for the caller: a hash of their address, salted so it means nothing outside this project. */
export async function visitorId(request: Request): Promise<string> {
  const address = request.headers.get('cf-connecting-ip') ?? request.headers.get('x-forwarded-for') ?? 'unknown';
  const bytes = new TextEncoder().encode(`${env.ADMIN_KEY ?? 'local'}:${address}`);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('').slice(0, 32);
}

export async function registrationsInLastHour(visitor: string): Promise<number> {
  const row = await env.DB.prepare("SELECT COUNT(*) AS n FROM leads WHERE visitor = ? AND created_at > strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-1 hour')")
    .bind(visitor)
    .first<{ n: number }>();
  return row?.n ?? 0;
}

/** How an email and a phone number are compared: the email in lower case, the phone as its digits. */
const emailKey = (email: string): string => email.trim().toLowerCase();
const phoneKey = (phone: string): string => phone.replace(/\D/g, '');

export type SaveResult = 'saved' | 'already_registered';

/**
 * Stores a lead once. Someone who registers again with the same email or the same phone number is already
 * a lead: nothing new is stored, and the caller is told so it can carry on as if it had just worked.
 */
export async function saveLead(lead: Lead, answers: Record<string, string>, attribution: Record<string, string>, visitor: string): Promise<SaveResult> {
  const email = emailKey(lead.email);
  const phone = phoneKey(lead.phone);

  const existing = await env.DB.prepare('SELECT id FROM leads WHERE email_key = ? OR phone_key = ? LIMIT 1').bind(email, phone).first();
  if (existing) return 'already_registered';

  try {
    await env.DB.prepare('INSERT INTO leads (first_name, last_name, email, phone, consent, answers, attribution, visitor, email_key, phone_key) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(
        lead.firstName.slice(0, MAX_FIELD_LENGTH),
        lead.lastName.slice(0, MAX_FIELD_LENGTH),
        lead.email.slice(0, MAX_FIELD_LENGTH),
        lead.phone.slice(0, 40),
        lead.consent ? 1 : 0,
        JSON.stringify(answers),
        JSON.stringify(attribution),
        visitor,
        email,
        phone,
      )
      .run();
    return 'saved';
  } catch (error) {
    // Two requests for the same person can arrive together; the database's unique index lets only one in.
    if (String(error).includes('UNIQUE')) return 'already_registered';
    throw error;
  }
}

export async function countLeads(): Promise<number> {
  const row = await env.DB.prepare('SELECT COUNT(*) AS n FROM leads').first<{ n: number }>();
  return row?.n ?? 0;
}

export async function latestLeads(limit = 200): Promise<StoredLead[]> {
  const { results } = await env.DB.prepare('SELECT id, created_at, first_name, last_name, email, phone, answers, attribution FROM leads ORDER BY id DESC LIMIT ?')
    .bind(limit)
    .all<StoredLead>();
  return results;
}

/** Places still free: what was free before this funnel took any registrations, minus the registrations it has taken. */
export async function placesLeft(total: number): Promise<number> {
  const configured = Number(env.PLACES_LEFT);
  const before = Number.isFinite(configured) && configured >= 0 ? Math.min(configured, total) : 37;
  try {
    return Math.max(0, before - (await countLeads()));
  } catch {
    // The database could not be read: fall back to the starting number rather than fail the page.
    return before;
  }
}

/** True when the key in the request opens the private page. Without a configured key, nothing does. */
export function isAdmin(key: string | null): boolean {
  const expected = env.ADMIN_KEY;
  if (!expected || !key || key.length !== expected.length) return false;
  let difference = 0;
  for (let index = 0; index < key.length; index += 1) difference |= key.charCodeAt(index) ^ expected.charCodeAt(index);
  return difference === 0;
}
