/**
 * Промпт для генерации полного ТЕКСТА одной сцены по готовому сценарию.
 *
 * На вход: параметры ребёнка + полный сценарий + индекс нужной сцены.
 * На выходе: text (2-4 абзаца) + imagePrompt (детальный английский).
 */

import { GENRES, buildChildParamsBlock } from './childParams.js';

/**
 * @param {{
 *   params: object,        // параметры ребёнка (см. buildChildParamsBlock)
 *   scenario: { title: string, scenes: Array<{ description: string, imagePromptHint: string }> },
 *   sceneIndex: number,    // 0-based
 * }} args
 * @returns {{ system: string, user: string, maxTokens: number, temperature: number }}
 */
export function buildScenePrompt({ params, scenario, sceneIndex }) {
  const genre = GENRES[params.genreId] || GENRES.classic;
  const scene = scenario.scenes[sceneIndex];

  if (!scene) {
    throw new Error(`Сцена с индексом ${sceneIndex} не найдена в сценарии`);
  }

  const systemPrompt = `Ты — детский писатель. Сейчас ты пишешь ОДНУ сцену (часть ${sceneIndex + 1} из ${scenario.scenes.length}) готовой истории "${scenario.title}".

ПРАВИЛА БЕЗОПАСНОСТИ (строго):
- Никакого насилия, страшных образов, смерти персонажей.
- Добрый юмор, тепло, уют.
- Всегда счастливая или добрая развязка.

ЯЗЫК И СТИЛЬ:
- Пиши на русском.
- Простой, понятный язык для ребёнка ${params.age} лет.
- Короткие предложения, диалоги, живые описания.
- Объём этой сцены: 2-4 абзаца (≈150-250 слов).

КРИТИЧЕСКИ ВАЖНО:
- Заверши ВСЕ предложения до точки, вопросительного или восклицательного знака.
- НЕ обрывай текст на полуслове и НЕ ставь многоточие в конце.
- Последнее предложение сцены должно быть полным и осмысленным.
- Если чувствуешь, что не укладываешься — лучше написать 2 полных абзаца, чем 4 обрезанных.

ЖАНР:
- ${genre.instruction}

ВАЖНО:
- Это часть БОЛЬШОЙ истории. Не начинай заново, не здоровайся, не пиши эпиграф.
- Сцена должна точно соответствовать её описанию и плавно продолжать общий сюжет.
- При первом появлении героя — опиши его внешность (если данные есть в параметрах).
- НЕ повторяй уже случившееся в предыдущих сценах.
- НЕ раскрывай заранее, что будет в следующих сценах.

ФОРМАТ ОТВЕТА (строго):
ТОЛЬКО валидный JSON-объект, без markdown-обёрток, без пояснений до или после.
Структура:
{
  "text": "Полный текст сцены на русском, 2-4 абзаца.",
  "imagePrompt": "Detailed English description for illustration of THIS scene. Children's book style, warm pastel colors, friendly atmosphere, no scary elements. Describe the main character, setting and key action of this scene in 2-3 sentences."
}

imagePrompt — на английском, 2-3 предложения, конкретный и описательный, отражающий именно эту сцену.`;

  const userPromptParts = [
    buildChildParamsBlock(params),
    ``,
    `Жанр: ${genre.name}`,
    ``,
    `СЦЕНАРИЙ ИСТОРИИ "${scenario.title}":`,
  ];

  scenario.scenes.forEach((s, i) => {
    const marker = i === sceneIndex ? '  ➤ СЦЕНА ДЛЯ РАЗВЁРТЫВАНИЯ' : `  (сцена ${i + 1}/${scenario.scenes.length})`;
    userPromptParts.push(`${i + 1}.${marker} ${s.description}`);
  });

  userPromptParts.push(
    ``,
    `Напиши ТОЛЬКО сцену №${sceneIndex + 1} так, как она описана в сценарии.`,
    `Помни: ответ — только JSON, без markdown.`
  );

  return {
    system: systemPrompt,
    user: userPromptParts.join('\n'),
    maxTokens: 2200,
    temperature: 0.9,
  };
}
