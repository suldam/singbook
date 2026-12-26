import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { searchKoreanAndJapaneseMusic } from './shared/musicSearchProxy';

function localMusicSearchPlugin(): Plugin {
  return {
    name: 'local-music-search-api',
    configureServer(server) {
      server.middlewares.use('/api/music-search', async (rawReq, res, next) => {
        const req = rawReq as { method?: string; url?: string };
        if (req.method !== 'GET') {
          next();
          return;
        }
        try {
          const parsedUrl = new URL(req.url ?? '', 'http://localhost');
          const q = (parsedUrl.searchParams.get('q') ?? '').trim();
          const limitRaw = Number(parsedUrl.searchParams.get('limit') ?? '8');
          const limit = Number.isFinite(limitRaw)
            ? Math.min(12, Math.max(1, Math.floor(limitRaw)))
            : 8;

          const results = q ? await searchKoreanAndJapaneseMusic(q, limit) : [];
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.setHeader('Cache-Control', 'no-store');
          res.end(JSON.stringify({ results }));
        } catch {
          res.statusCode = 502;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify({ results: [] }));
        }
      });
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), localMusicSearchPlugin()],
  build: {
    outDir: 'dist',
    rollupOptions: {
      output: {
        manualChunks: {
          hangul: ['es-hangul'],
          icons: ['lucide-react'],
        },
      },
    },
  },
});
