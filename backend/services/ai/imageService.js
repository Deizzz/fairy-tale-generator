/**
 * Генерация иллюстраций через локальный LocalAI (OpenAI-совместимый API).
 *
 * Контракт:
 *   POST {IMAGE_GEN_URL}/images/generations
 *   { model, prompt, size, n, response_format: 'b64_json' }
 *   → { data: [{ b64_json: '...' }, ...] }
 *
 * На вход: imagePrompt из сцены сказки (английский, из LMStudio).
 * На выход: data-URL массив, готовый для <img src>.
 */

import OpenAI from 'openai';

const baseURL = (process.env.IMAGE_GEN_URL || 'http://localhost:8080/v1').replace(/\/$/, '');
const defaultModel = process.env.IMAGE_MODEL || 'stablediffusion';
const defaultSize = process.env.IMAGE_SIZE || '128x128';
const REQUEST_TIMEOUT_MS = 15 * 60 * 1000;

const STYLE_SUFFIX =
  'children book illustration, watercolor, soft pastel colors, ' +
  'gentle lighting, magical, storybook art, friendly characters, ' +
  'whimsical, high quality, detailed';

const STYLE_NEGATIVE =
  'blurry, low quality, distorted, ugly, deformed, scary, violent, ' +
  'dark, horror, nsfw, text, watermark, signature, photorealistic, 3d render';

const HAIR_COLOR_EN = {
  blond: 'blond',
  brown: 'light brown',
  chestnut: 'chestnut brown',
  red: 'red',
  black: 'black',
  white: 'white',
  gray: 'gray',
};

const HAIR_TYPE_EN = {
  straight: 'straight',
  curly: 'curly',
  wavy: 'wavy',
};

const EYE_COLOR_EN = {
  blue: 'blue',
  'dark-blue': 'dark blue',
  gray: 'gray',
  green: 'green',
  brown: 'brown',
  black: 'black',
};

/**
 * Собирает "якорь персонажа" на английском, чтобы главный герой выглядел
 * одинаково во всех сценах. Используется как префикс imagePrompt.
 * @param {{ age?: number, gender?: string, hairColor?: string, hairType?: string, eyeColor?: string }} [character]
 * @returns {string} пустая строка, если данных нет
 */
function buildCharacterAnchor(character) {
  if (!character || typeof character !== 'object') return '';

  const parts = [];
  const age = Number(character.age);
  const genderWord = character.gender === 'girl' ? 'girl' : 'boy';
  if (Number.isFinite(age) && age > 0 && age < 18) {
    parts.push(`a ${age}-year-old ${genderWord}`);
  } else {
    parts.push(`a ${genderWord}`);
  }

  const hairAdj = [];
  if (character.hairColor && HAIR_COLOR_EN[character.hairColor]) {
    hairAdj.push(HAIR_COLOR_EN[character.hairColor]);
  }
  if (character.hairType && HAIR_TYPE_EN[character.hairType]) {
    hairAdj.push(HAIR_TYPE_EN[character.hairType]);
  }
  if (hairAdj.length) {
    parts.push(`${hairAdj.join(' ')} hair`);
  }

  if (character.eyeColor && EYE_COLOR_EN[character.eyeColor]) {
    parts.push(`${EYE_COLOR_EN[character.eyeColor]} eyes`);
  }

  if (parts.length <= 1) return '';
  return `${parts.join(' with ')}.`;
}

const client = new OpenAI({
  apiKey: 'not-needed',
  baseURL,
  timeout: REQUEST_TIMEOUT_MS,
  maxRetries: 0,
});

/**
 * Собирает финальный промпт: добавляет якорь персонажа, стилевой суффикс и очищает мусор.
 * @param {string} userPrompt
 * @param {{ age?: number, gender?: string, hairColor?: string, hairType?: string, eyeColor?: string }} [character]
 * @returns {string}
 */
function buildPrompt(userPrompt, character) {
  const trimmed = (userPrompt || '').trim().replace(/\s+/g, ' ');
  const anchor = buildCharacterAnchor(character);
  if (!trimmed) return anchor ? `${anchor} ${STYLE_SUFFIX}` : STYLE_SUFFIX;
  if (!anchor) return `${trimmed}, ${STYLE_SUFFIX}`;
  return `${anchor} ${trimmed}, ${STYLE_SUFFIX}`;
}

/**
 * @param {string} prompt — англоязычный imagePrompt из сцены сказки
 * @param {{ size?: string, n?: number, negativePrompt?: string, character?: object }} [opts]
 * @returns {Promise<{ images: string[], model: string }>}
 */
export async function generate(prompt, opts = {}) {
  if (typeof prompt !== 'string' || !prompt.trim()) {
    throw new Error('Поле "prompt" должно быть непустой строкой');
  }

  const finalPrompt = buildPrompt(prompt, opts.character);
  const size = opts.size || defaultSize;
  const n = Math.min(Math.max(parseInt(opts.n, 10) || 1, 1), 4);
  const negativePrompt = opts.negativePrompt || STYLE_NEGATIVE;

  let result;
  try {
    result = await client.images.generate({
      model: defaultModel,
      prompt: finalPrompt,
      negative_prompt: negativePrompt,
      size,
      n,
      response_format: 'b64_json',
    });
  } catch (err) {
    const status = err?.status ?? err?.response?.status;
    const detail = err?.error?.message || err?.message || String(err);
    if (status) {
      throw new Error(`Сервис иллюстраций вернул ${status}: ${detail}`);
    }
    throw new Error(
      `Не удалось подключиться к сервису иллюстраций (${baseURL}): ${detail}. ` +
        'Проверьте, что контейнер image-gen запущен и healthy.'
    );
  }

  const data = result?.data;
  if (!Array.isArray(data) || data.length === 0) {
    throw new Error('Сервис иллюстраций вернул пустой ответ');
  }

  const images = data.map((d) => {
    if (d.b64_json) return `data:image/png;base64,${d.b64_json}`;
    if (d.url) return d.url;
    throw new Error('Сервис иллюстраций не вернул ни b64_json, ни url');
  });

  return { images, model: defaultModel, size };
}
