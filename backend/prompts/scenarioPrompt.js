/**
 * Промпт для генерации короткого СЦЕНАРИЯ сказки (4-5 сцен).
 * Сценарий — это лёгкий план, который быстро отдаётся пользователю,
 * а полный текст и иллюстрации по каждой сцене генерируются дальше
 * отдельными вызовами (см. scenePrompt.js).
 */

import { GENRES, GENRE_LIST, buildChildParamsBlock } from './childParams.js';

/**
 * @param {{
 *   name: string,
 *   age: number,
 *   gender: 'boy'|'girl',
 *   toys?: string,
 *   characters?: string,
 *   moral?: string,
 *   hairColor?: string,
 *   hairType?: string,
 *   eyeColor?: string,
 *   features?: string,
 *   favoriteColor?: string,
 *   genreId: string,
 * }} params
 * @returns {{ system: string, user: string, maxTokens: number, temperature: number }}
 */
export function buildScenarioPrompt(params) {
  const genre = GENRES[params.genreId] || GENRES.classic;

  const systemPrompt = `Ты — детский писатель и сценарист. Твоя задача — придумать КОРОТКИЙ СЦЕНАРИЙ доброй детской истории.

ПРАВИЛА БЕЗОПАСНОСТИ (строго):
- Никакого насилия, страшных образов, смерти персонажей.
- Добрый юмор, тепло, уют.
- Всегда счастливая или добрая развязка.

ЯЗЫК:
- Пиши на русском.
- Простой язык для ребёнка ${params.age} лет.
- Каждая сцена — это 1-2 коротких предложения, по сути — мини-синопсис.

ЖАНР:
- ${genre.instruction}

ФОРМАТ ОТВЕТА (строго):
ТОЛЬКО валидный JSON-объект, без markdown-обёрток, без пояснений до или после.
Структура:
{
  "title": "Название истории (2-5 слов)",
  "scenes": [
    {
      "description": "Краткое описание сцены 1-2 предложения на русском. Что происходит, кто участвует, ключевой момент.",
      "imagePromptHint": "Detailed English description of the key visual for this scene (1-2 sentences). Children's book style, warm pastel colors, friendly atmosphere, no scary elements."
    },
    ... 3-4 аналогичных объекта ...
  ]
}

Сделай РОВНО от 4 до 5 сцен. Сцены должны последовательно развивать сюжет: завязка → развитие → кульминация → счастливая развязка.
imagePromptHint — на английском, описывает главную визуальную сцену для будущей иллюстрации.`;

  const userPromptParts = [
    buildChildParamsBlock(params),
    ``,
    `- Жанр: ${genre.name}`,
    ``,
    `Помни: ответ — только JSON, без markdown.`,
  ];

  return {
    system: systemPrompt,
    user: userPromptParts.join('\n'),
    maxTokens: 800,
    temperature: 0.8,
  };
}

export { GENRES, GENRE_LIST };
