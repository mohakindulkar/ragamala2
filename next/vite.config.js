import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [sveltekit()],
	// the raga data lives in the original archive (../src/lib/data)
	server: { host: true, fs: { allow: ['..'] } },
	build: { chunkSizeWarningLimit: 1500 }
});
