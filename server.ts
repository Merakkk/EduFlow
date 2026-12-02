import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';
import { parseScheduleFromImage } from './lib/parseSchedule';

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '25mb' }));
  app.use(express.urlencoded({ limit: '25mb', extended: true }));

  app.post('/api/parse-schedule', async (req, res) => {
    try {
      const { image, mimeType } = req.body ?? {};
      const courses = await parseScheduleFromImage({ image, mimeType });
      return res.json({ courses });
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : 'Gagal menganalisis gambar jadwal kuliah.';
      const status = message.includes('tidak ditemukan') || message.includes('terlalu besar')
        ? 400
        : 500;
      console.error('Error on /api/parse-schedule:', error);
      return res.status(status).json({ error: message });
    }
  });

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', time: new Date().toISOString() });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `EduFlow server running in ${process.env.NODE_ENV || 'development'} mode on http://localhost:${PORT}`,
    );
  });
}

startServer();
