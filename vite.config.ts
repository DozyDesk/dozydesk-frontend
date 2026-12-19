import react from '@vitejs/plugin-react';
import { loadEnv, type Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

// Production only: the dev server needs inline scripts and a websocket for hot reload.
const csp = (apiUrl: string) =>
  [
    "default-src 'self'",
    `connect-src 'self'${apiUrl.startsWith('http') ? ` ${new URL(apiUrl).origin}` : ''}`,
    "img-src 'self' data:",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
  ].join('; ');

const contentSecurityPolicy = (apiUrl: string): Plugin => ({
  name: 'content-security-policy',
  apply: 'build',
  transformIndexHtml: () => [
    {
      tag: 'meta',
      attrs: { 'http-equiv': 'Content-Security-Policy', content: csp(apiUrl) },
      injectTo: 'head-prepend',
    },
  ],
});

export default defineConfig(({ mode }) => {
  const apiUrl = loadEnv(mode, process.cwd()).VITE_API_URL || 'http://localhost:8000/api/v1';
  return {
    plugins: [react(), contentSecurityPolicy(apiUrl)],
    // The backend only accepts browser requests from http://localhost:3000.
    server: { port: 3000, strictPort: true },
    preview: { port: 3000, strictPort: true },
    test: { environment: 'jsdom' },
  };
});
