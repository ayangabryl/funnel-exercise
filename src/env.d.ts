// The Cloudflare bindings this project uses, as seen from server code (`import { env } from 'cloudflare:workers'`).
// Only the parts of D1 that are called are declared, so no extra type package is needed.

interface D1Statement {
  bind(...values: unknown[]): D1Statement;
  run(): Promise<unknown>;
  first<Row = Record<string, unknown>>(): Promise<Row | null>;
  all<Row = Record<string, unknown>>(): Promise<{ results: Row[] }>;
}

interface D1 {
  prepare(sql: string): D1Statement;
}

declare module 'cloudflare:workers' {
  export const env: {
    DB: D1;
    ADMIN_KEY?: string;
    PLACES_LEFT?: string;
  };
}
