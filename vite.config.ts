/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';

export default defineConfig({
  base: './',
  plugins: [react(), tailwind()],
  test: { globals: true, environment: 'node', setupFiles: ['./src/test-setup.ts'] },
});
