// Mirrors the reference funnel's mapping: one click id (tracker accepts several aliases) + P1–P5.
const CLICK_ID_ALIASES = ['clickid', 'subid', '_subid', 'clkid', 'cid', 'click_id'] as const;
const P_FIELDS = { P1: 'pixel', P2: 'acc_id', P3: 'utm_campaign', P4: 'adset_name', P5: 'ad_name' } as const;
const MAX_AGE_DAYS = 30;

export type Attribution = { clickId: string } & Record<keyof typeof P_FIELDS, string>;

function sanitize(value: string | null | undefined): string {
  const v = String(value ?? '').trim();
  // Unfilled ad-platform macros arrive literally, e.g. {{ad.name}}.
  return !v || /[{}]/.test(v) ? '' : v.slice(0, 200);
}

function readCookie(name: string): string {
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match ? sanitize(decodeURIComponent(match[1])) : '';
}

function writeCookie(name: string, value: string) {
  const maxAge = MAX_AGE_DAYS * 24 * 60 * 60;
  document.cookie = `${name}=${encodeURIComponent(value)}; max-age=${maxAge}; path=/; SameSite=Lax`;
}

function resolve(param: string): string {
  const fromUrl = sanitize(new URLSearchParams(location.search).get(param));
  if (fromUrl) {
    writeCookie(`_${param}`, fromUrl);
    return fromUrl;
  }
  return readCookie(`_${param}`);
}

function resolveClickId(): string {
  const params = new URLSearchParams(location.search);
  for (const key of CLICK_ID_ALIASES) {
    const value = sanitize(params.get(key)) || readCookie(key);
    if (value) {
      writeCookie('clickid', value);
      return value;
    }
  }
  return '';
}

export function getAttribution(): Attribution {
  const out = { clickId: resolveClickId() } as Attribution;
  for (const [field, param] of Object.entries(P_FIELDS)) {
    out[field as keyof typeof P_FIELDS] = resolve(param);
  }
  return out;
}
