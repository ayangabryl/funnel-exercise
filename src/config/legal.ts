// The small print: the sheet shows it in tabs, and /legal/ shows it on one page.
//
// The wording is the original funnel's own, kept as written with the brand and site name substituted: the notice from
// its page footer (no guarantee of results, not affiliated with the ad platforms, consent to be contacted) and its four
// legal pages (results disclaimer, privacy policy, terms and conditions, cookie policy).
// It lives as data in src/content/legal.json so the client can replace it without touching a component.
import documents from '../content/legal.json';

export type LegalBlock =
  | { type: 'heading'; level: number; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'list'; items: { lead?: string; text: string }[] };

export interface LegalDocument {
  id: string;
  /** The short name on the tab. */
  tab: string;
  title: string;
  blocks: LegalBlock[];
}

export const legalDocuments = documents as LegalDocument[];
