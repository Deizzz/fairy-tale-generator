import { Router } from 'express';
import { ai, NotImplementedError } from '../services/ai/index.js';

const router = Router();

const ALLOWED_SIZES = new Set(['128x128', '512x512', '768x768', '1024x1024', '1024x576', '576x1024']);

/**
 * POST /api/image
 * Body: { prompt: string, size?: string, n?: number, character?: object }
 *   character: { age, gender, hairColor, hairType, eyeColor } — якорь персонажа,
 *              чтобы главный герой выглядел одинаково во всех сценах
 * Response: { images: string[], model, size, count }
 *   — images это data-URL (image/png;base64,...) или прямой URL от движка.
 *
 * Используется LocalAI в режиме OpenAI-совместимого /v1/images/generations.
 * Подходящие модели: SDXL base, FLUX (если указан в image-gen/config.yaml).
 */
router.post('/', async (req, res, next) => {
  try {
    const { prompt, size, n, character } = req.body || {};

    if (!prompt || typeof prompt !== 'string') {
      return res.status(400).json({ error: 'Поле "prompt" обязательно' });
    }
    if (prompt.length > 2000) {
      return res.status(400).json({ error: 'Промпт слишком длинный (макс. 2000 символов)' });
    }

    let safeSize = size;
    if (safeSize && !ALLOWED_SIZES.has(safeSize)) {
      return res.status(400).json({
        error: `Недопустимый size. Допустимо: ${[...ALLOWED_SIZES].join(', ')}`,
      });
    }

    let safeN = parseInt(n, 10);
    if (Number.isNaN(safeN)) safeN = 1;
    if (safeN < 1 || safeN > 4) {
      return res.status(400).json({ error: 'Параметр "n" должен быть от 1 до 4' });
    }

    const safeCharacter =
      character && typeof character === 'object' && !Array.isArray(character)
        ? character
        : undefined;

    const result = await ai.image(prompt, { size: safeSize, n: safeN, character: safeCharacter });

    res.json({
      images: result.images,
      model: result.model,
      size: result.size,
      count: result.images.length,
    });
  } catch (err) {
    if (err instanceof NotImplementedError) {
      return res.status(501).json({ error: err.message });
    }
    next(err);
  }
});

export default router;
