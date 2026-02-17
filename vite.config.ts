import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, '.', '');
    return {
      server: {
        port: 3000,
        host: '0.0.0.0',
      },
      plugins: [react()],
      define: {
        // ❌ SECURITY FIX: API keys removed from frontend bundle
        // All AI operations now go through backend API (see /api directory)
        // Previous vulnerability: API keys were compiled into JavaScript bundle
        // 'process.env.API_KEY': JSON.stringify(env.GEMINI_API_KEY),  // REMOVED
        // 'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY)  // REMOVED
        // Define NODE_ENV so browser-side code using process.env.NODE_ENV works
        'process.env.NODE_ENV': JSON.stringify(mode),
      },
      resolve: {
        alias: {
          '@': path.resolve(__dirname, '.'),
        }
      }
    };
});
