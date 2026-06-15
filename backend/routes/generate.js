import { Router } from 'express';
import { ai } from '../services/ai/index.js';
import { buildTalePrompt } from '../prompts/talePrompt.js';
import { parseTale } from '../utils/jsonParser.js';

const router = Router();

router.post('/', async (req, res, next) => {
  try {
    const { name, age, gender, toys, characters, moral, genre } = req.body || {};

    if (!name || typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({ error: 'Поле "name" обязательно' });
    }
    const ageNum = Number(age);
    if (!Number.isFinite(ageNum) || ageNum < 1 || ageNum > 16) {
      return res.status(400).json({ error: 'Возраст должен быть числом от 1 до 16' });
    }
    if (gender !== 'boy' && gender !== 'girl') {
      return res.status(400).json({ error: 'Пол должен быть "boy" или "girl"' });
    }
    if (!genre) {
      return res.status(400).json({ error: 'Жанр обязателен' });
    }

    const prompt = buildTalePrompt({
      name: name.trim(),
      age: ageNum,
      gender,
      toys: toys || '',
      characters: characters || '',
      moral: moral || '',
      genreId: genre,
    });

    console.log(`[generate] start: name="${name}", age=${ageNum}, genre=${genre}`);
    const startedAt = Date.now();

    const raw = await ai.chat(prompt);
    const tale = parseTale(raw);

    const elapsed = ((Date.now() - startedAt) / 1000).toFixed(1);
    console.log(`[generate] ok in ${elapsed}s: "${tale.title}", ${tale.scenes.length} scenes`);

    res.json(tale);
  } catch (err) {
    if (err.status === 501) {
      return res.status(501).json({ error: err.message });
    }
    console.error('[generate] error:', err.message);
    next(err);
  }
});

export default router;
