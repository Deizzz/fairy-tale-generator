import 'dotenv/config';
import express from 'express';
import cors from 'cors';

import generateRouter from './routes/generate.js';
import ttsRouter from './routes/tts.js';
import imageRouter from './routes/image.js';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    lmstudioUrl: process.env.LMSTUDIO_URL || 'http://localhost:1234/v1',
    model: process.env.LMSTUDIO_MODEL || 'qwen/qwen3-4b-2507',
  });
});

app.use('/api/generate', generateRouter);
app.use('/api/tts', ttsRouter);
app.use('/api/image', imageRouter);

app.use((err, _req, res, _next) => {
  console.error('[error]', err);
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error',
  });
});

app.listen(PORT, () => {
  console.log(`Fairy tale backend listening on http://localhost:${PORT}`);
  console.log(`LMStudio URL: ${process.env.LMSTUDIO_URL || 'http://localhost:1234/v1'}`);
});
