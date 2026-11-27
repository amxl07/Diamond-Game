import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Two builds from one codebase:
//   vite build              → the real web app for Catalyst Slate; talks to the API over HTTP.
//   vite build --mode demo  → one self-contained HTML file that runs the same core rules in the browser
//                             with sample data. For demos and design review only; never for real members.
export default defineConfig(({ mode }) => ({
  plugins: [react()].concat(mode === 'demo' ? [viteSingleFile()] : []),
  define: { __DEMO__: JSON.stringify(mode === 'demo') },
  build: { outDir: mode === 'demo' ? 'dist-demo' : 'dist', chunkSizeWarningLimit: 900 },
  server: { port: 5173, proxy: { '/api': 'http://localhost:8787' } }
}));
