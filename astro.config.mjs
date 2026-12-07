// @ts-check
import { defineConfig } from 'astro/config';

import react from '@astrojs/react';

// https://astro.build/config
export default defineConfig({
  integrations: [react()],
  // A home do site é o estúdio.
  redirects: {
    '/': '/estudio',
  },
});
