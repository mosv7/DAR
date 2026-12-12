import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
import { resolve } from 'node:path'
export default defineConfig({
  root: 'apps/web',
  base: './',
  plugins: [react(), tailwind()],
  resolve: { alias: { '@dar': resolve('packages') } },
  build: { outDir: '../../dist', emptyOutDir: true },
  test: { root: process.cwd(), include: ['tests/**/*.test.ts*'] },
})
