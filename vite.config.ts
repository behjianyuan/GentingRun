import { defineConfig } from 'vite';
// Relative base so the build works at https://<user>.github.io/GentingRun/ or anywhere else.
export default defineConfig({ base: './', build: { chunkSizeWarningLimit: 900 } });
