import { Router } from 'express';
import { ai, NotImplementedError } from '../services/ai/index.js';

const router = Router();

/**
 * POST /api/tts
 * Body: { text: string, voice?: string }
 * Response: audio/wav (binary)
 */
router.post('/', async (req, res, next) => {
  try {
    const { text, voice } = req.body || {};
    if (!text || typeof text !== 'string') {
      return res.status(400).json({ error: 'Поле "text" обязательно' });
    }

    const audioBuffer = await ai.tts(text, { voice });

    res.set({
      'Content-Type': 'audio/wav',
      'Content-Length': audioBuffer.length,
      'Cache-Control': 'no-store',
    });
    res.send(audioBuffer);
  } catch (err) {
    if (err instanceof NotImplementedError) {
      return res.status(501).json({ error: err.message });
    }
    next(err);
  }
});

export default router;
