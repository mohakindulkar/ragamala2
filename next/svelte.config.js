import adapter from '@sveltejs/adapter-static';

/** @type {import('@sveltejs/kit').Config} */
const config = {
	compilerOptions: {
		// class: and {@const} still work; keep the build log readable on newer Svelte 5 releases
		warningFilter: (w) => !/deprecated/.test(w.code)
	},
	kit: {
		adapter: adapter({ pages: 'build', assets: 'build', fallback: '404.html' }),
		paths: {
			// Served at /ragamala2/next on GitHub Pages; override with BASE_PATH.
			base: process.env.BASE_PATH ?? ''
		},
		prerender: { handleHttpError: 'warn' }
	}
};
export default config;
