/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

/**
 * In development, Vite puts its CSS into the page as inline <style> elements, and the
 * policy blocks them, so the styles would not apply. This removes the policy from the
 * development page only. The production build keeps it, and the policy is still checked
 * against the source index.html by the tests.
 */
const developmentWithoutCsp: Plugin = {
  name: 'development-without-csp',
  apply: 'serve',
  transformIndexHtml: {
    order: 'pre',
    handler: (html) => html.replace(/<meta\s+http-equiv="Content-Security-Policy"[^>]*>/, ''),
  },
}

// Vitest runs the component tests in jsdom, a simulated browser DOM.
export default defineConfig({
  plugins: [react(), developmentWithoutCsp],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
  },
})
