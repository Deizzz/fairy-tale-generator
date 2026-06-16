import { Router } from 'express';
import { ai } from '../services/ai/index.js';
import { buildScenarioPrompt } from '../prompts/scenarioPrompt.js';
import { parseScenario } from '../utils/jsonParser.js';

const router = Router();

function validateParams(body) {
  const {
    name, age, gender,
    toys, characters, moral,
    hairColor, hairType, eyeColor, features, favoriteColor,
    genre,
  } = body || {};

  if (!name || typeof name !== 'string' || !name.trim()) {
    return 'Поле "name" обязательно';
  }
  const ageNum = Number(age);
  if (!Number.isFinite(ageNum) || ageNum < 1 || ageNum > 16) {
    return 'Возраст должен быть числом от 1 до 16';
  }
  if (gender !== 'boy' && gender !== 'girl') {
    return 'Пол должен быть "boy" или "girl"';
  }
  if (!genre) {
    return 'Жанр обязателен';
  }

  return {
    name: name.trim(),
    age: ageNum,
    gender,
    toys: toys || '',
    characters: characters || '',
    moral: moral || '',
    hairColor: hairColor || '',
    hairType: hairType || '',
    eyeColor: eyeColor || '',
    features: features || '',
    favoriteColor: favoriteColor || '',
    genreId: genre,
  };
}

/**
 * POST /api/scenario
 * Body: { name, age, gender, genre, ...optional child params }
 * Response: { title, scenes: [{ description, imagePromptHint }] }
 */
router.post('/', async (req, res, next) => {
  try {
    const validated = validateParams(req.body);
    if (typeof validated === 'string') {
      return res.status(400).json({ error: validated });
    }

    const prompt = buildScenarioPrompt(validated);

    console.log(`[scenario] start: name="${validated.name}", age=${validated.age}, genre=${validated.genreId}`);
    const startedAt = Date.now();

    const raw = await ai.chat(prompt, {
      maxTokens: prompt.maxTokens,
      temperature: prompt.temperature,
    });
    const scenario = parseScenario(raw);

    const elapsed = ((Date.now() - startedAt) / 1000).toFixed(1);
    console.log(`[scenario] ok in ${elapsed}s: "${scenario.title}", ${scenario.scenes.length} scenes`);

    res.json(scenario);
  } catch (err) {
    if (err.status === 501) {
      return res.status(501).json({ error: err.message });
    }
    console.error('[scenario] error:', err.message);
    next(err);
  }
});

export default router;
