// @ts-check
import cloudflare from '@astrojs/cloudflare';
import { defineConfig, fontProviders } from 'astro/config';

export default defineConfig({
  // Pages are built ahead of time; only the two API routes run on the server.
  adapter: cloudflare({ imageService: 'compile' }),

  // The funnel keeps no server sessions, so no session store is provisioned.
  session: false,

  // The toolbar sits over the bottom of a phone-sized window, exactly where the funnel's button is.
  devToolbar: { enabled: false },

  build: {
    // One page, so its CSS goes inline: no render-blocking stylesheet request.
    inlineStylesheets: 'always',
  },

  fonts: [
    {
      provider: fontProviders.fontsource(),
      name: 'Inter',
      cssVariable: '--font-inter',
      weights: ['400 700'],
      styles: ['normal'],
      subsets: ['latin'],
      fallbacks: ['ui-sans-serif', 'system-ui', 'sans-serif'],
    },
  ],
});
