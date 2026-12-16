// @ts-check
import { defineConfig } from 'astro/config';

// https://astro.build/config
export default defineConfig({
	// Fetch a page as soon as a link to it can be seen, so it is there when clicked.
	prefetch: { prefetchAll: true, defaultStrategy: 'viewport' },
	// Set SITE_URL on your host (for example https://example.com) to get canonical links.
	site: process.env.SITE_URL || undefined,
});
