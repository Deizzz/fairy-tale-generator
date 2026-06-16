import { Router } from 'express';
import { ai } from '../services/ai/index.js';
import { buildScenePrompt } from '../prompts/scenePrompt.js';
import { parseScene } from '../utils/jsonParser.js';

const router = Router();

/**
 * POST /api/scene-text
 * Body: {
 *   params: { name, age, gender, genre, ...optional child params },
 *   scenario: { title, scenes: [{ description, imagePromptHint }] },
 *   sceneIndex: number  // 0-based
 * }
 * Response: { text, imagePrompt }
 */
router.post('/', async (req, res, next) => {
  try {
    const { params, scenario, sceneIndex } = req.body || {};

    if (!params || typeof params !== 'object') {
      return res.status(400).json({ error: 'Поле "params" обязательно' });
    }
    if (!params.name || typeof params.name !== 'string' || !params.name.trim()) {
      return res.status(400).json({ error: 'В params должно быть name' });
    }
    if (params.gender !== 'boy' && params.gender !== 'girl') {
      return res.status(400).json({ error: 'gender должен быть "boy" или "girl"' });
    }
    if (!params.genre) {
      return res.status(400).json({ error: 'В params должен быть genre' });
    }

    if (!scenario || typeof scenario !== 'object') {
      return res.status(400).json({ error: 'Поле "scenario" обязательно' });
    }
    if (!Array.isArray(scenario.scenes) || scenario.scenes.length === 0) {
      return res.status(400).json({ error: 'В scenario должен быть массив scenes' });
    }

    const idx = Number(sceneIndex);
    if (!Number.isInteger(idx) || idx < 0 || idx >= scenario.scenes.length) {
      return res.status(400).json({
        error: `sceneIndex должен быть целым от 0 до ${scenario.scenes.length - 1}`,
      });
    }

    const cleanParams = {
      name: params.name.trim(),
      age: Number(params.age) || 5,
      gender: params.gender,
      toys: params.toys || '',
      characters: params.characters || '',
      moral: params.moral || '',
      hairColor: params.hairColor || '',
      hairType: params.hairType || '',
      eyeColor: params.eyeColor || '',
      features: params.features || '',
      favoriteColor: params.favoriteColor || '',
      genreId: params.genre,
    };

    const prompt = buildScenePrompt({
      params: cleanParams,
      scenario,
      sceneIndex: idx,
    });

    const startedAt = Date.now();

    let raw = await ai.chat(prompt, {
      maxTokens: prompt.maxTokens,
      temperature: prompt.temperature,
    });
    let scene = parseScene(raw);

    // Если текст всё равно обрезан на полуслове — попробуем один раз с бо́льшим лимитом
    if (scene._truncated) {
      console.warn(
        `[scene-text] retry: scene ${idx + 1}/${scenario.scenes.length} was truncated, regenerating`
      );
      const retryPrompt = {
        ...prompt,
        system:
          prompt.system +
          '\n\nВАЖНО: предыдущая попытка была обрезана. На этот раз ОБЯЗАТЕЛЬНО заверши ВСЕ предложения и сцену целиком. Пиши компактнее.',
      };
      raw = await ai.chat(retryPrompt, {
        maxTokens: prompt.maxTokens + 800,
        temperature: prompt.temperature,
      });
      scene = parseScene(raw);
    }

    const elapsed = ((Date.now() - startedAt) / 1000).toFixed(1);
    const flag = scene._truncated ? ' [TRUNCATED]' : '';
    console.log(
      `[scene-text] ok in ${elapsed}s${flag}: "${scenario.title}" scene ${idx + 1}/${scenario.scenes.length}, ${scene.text.length} chars`
    );

    res.json(scene);
  } catch (err) {
    if (err.status === 501) {
      return res.status(501).json({ error: err.message });
    }
    console.error('[scene-text] error:', err.message);
    next(err);
  }
});

export default router;
