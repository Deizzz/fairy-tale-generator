import { Router } from 'express';
import { ai, NotImplementedError } from '../services/ai/index.js';

const router = Router();

/**
 * POST /api/image
 * Body: { prompt: string, size?: string, n?: number }
 *
 * Будет реализовано позже: LMStudio поддерживает /v1/images/generations
 * (OpenAI-совместимый). Подходящие модели: Stable Diffusion XL,
 * FLUX.1-schnell GGUF. На вход: imagePrompt из сцены сказки.
 */
router.post('/', async (req, res, next) => {
  try {
    const { prompt, size, n } = req.body || {};
    if (!prompt || typeof prompt !== 'string') {
      return res.status(400).json({ error: 'Поле "prompt" обязательно' });
    }
    await ai.image(prompt, { size, n });
    res.status(501).json({
      error: 'Генерация изображений ещё не реализована',
      note: 'Будет использован LMStudio /v1/images/generations (SD XL / FLUX)',
    });
  } catch (err) {
    if (err instanceof NotImplementedError) {
      return res.status(501).json({ error: err.message });
    }
    next(err);
  }
});

export default router;
