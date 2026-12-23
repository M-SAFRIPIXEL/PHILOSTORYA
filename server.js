import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT) || 3000;
const distPath = path.join(__dirname, 'dist');
const indexFile = path.join(distPath, 'index.html');

app.disable('x-powered-by');
app.use(express.json({ limit: '50mb' }));

// Health check endpoint (useful for Hostinger / uptime checks)
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    brand: 'PHILOSTORYA Moroccan Luxury Streetwear',
    timestamp: new Date().toISOString(),
  });
});

// Serve built Vite assets
app.use(
  express.static(distPath, {
    index: false,
    setHeaders: (res, filePath) => {
      if (filePath.includes(`${path.sep}assets${path.sep}`)) {
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      }
    },
  })
);

// SPA fallback so /admin and other client routes work on refresh/direct links
app.get('*', (req, res) => {
  if (req.path.startsWith('/api/')) {
    res.status(404).json({ error: 'Not found' });
    return;
  }

  if (!fs.existsSync(indexFile)) {
    res.status(503).send('Application build not found. Run "npm run build" first.');
    return;
  }

  res.setHeader('Cache-Control', 'no-cache');
  res.sendFile(indexFile);
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`PHILOSTORYA server listening on http://0.0.0.0:${PORT}`);
});
