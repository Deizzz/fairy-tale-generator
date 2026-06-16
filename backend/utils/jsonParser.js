/**
 * Защитный парсинг JSON-ответов от LLM.
 *
 * LLM может:
 * - Обернуть JSON в ```json ... ``` блок
 * - Добавить пояснения до/после JSON
 * - Сгенерировать обрезанный JSON (если упёрся в max_tokens)
 *
 * Возвращает нормализованные объекты или бросает ошибку с понятным сообщением.
 */

/**
 * Извлекает JSON-объект из произвольного текста.
 * Если встретился обрезанный JSON — пытается восстановить то, что есть.
 * @param {string} text
 * @returns {object}
 */
export function extractJson(text) {
  if (!text || typeof text !== 'string') {
    throw new Error('Пустой ответ от LLM');
  }

  const trimmed = text.trim();

  const direct = tryParse(trimmed);
  if (direct) return direct;

  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced) {
    const parsed = tryParse(fenced[1].trim());
    if (parsed) return parsed;
  }

  const firstBrace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    const candidate = trimmed.slice(firstBrace, lastBrace + 1);
    const parsed = tryParse(candidate);
    if (parsed) return parsed;
  }

  const recovered = recoverTruncated(trimmed);
  if (recovered) {
    console.warn('[jsonParser] JSON был обрезан, восстановлено частично');
    return recovered;
  }

  const preview = trimmed.slice(0, 500);
  throw new Error(`Не удалось распарсить JSON из ответа LLM. Начало ответа: ${preview}…`);
}

/**
 * Пытается восстановить данные из обрезанного JSON.
 * Ищет последнюю полностью закрытую сцену и обрезает до неё.
 */
function recoverTruncated(text) {
  const firstBrace = text.indexOf('{');
  if (firstBrace === -1) return null;

  const fromStart = text.slice(firstBrace);

  const closeCandidates = [];
  for (let i = 0; i < fromStart.length; i++) {
    if (fromStart[i] === '}') closeCandidates.push(i);
  }

  for (let i = closeCandidates.length - 1; i >= 0; i--) {
    const cutPos = closeCandidates[i] + 1;
    const fragment = fromStart.slice(0, cutPos);

    const tries = [
      fragment + ']}',
      fragment + '\n]}',
      fragment + '\n  ]}',
      fragment + '\n]}',
    ];

    for (const candidate of tries) {
      const parsed = tryParse(candidate);
      if (parsed && (Array.isArray(parsed.scenes) || parsed.text)) {
        parsed._truncated = true;
        return parsed;
      }
    }

    if (i > 0) {
      const prevClose = closeCandidates[i - 1];
      const inner = fromStart.slice(prevClose + 1, cutPos);
      if (inner.includes('"text"') || inner.includes('text:')) {
        const candidate = fromStart.slice(0, cutPos) + ']}';
        const parsed = tryParse(candidate);
        if (parsed && Array.isArray(parsed.scenes) && parsed.scenes.length > 0) {
          parsed._truncated = true;
          return parsed;
        }
      }
    }
  }

  return null;
}

function tryParse(s) {
  try {
    return JSON.parse(s);
  } catch {
    return null;
  }
}

/**
 * Валидирует и нормализует СЦЕНАРИЙ: { title, scenes: [{ description, imagePromptHint }] }.
 * @param {object} obj
 * @returns {{ title: string, scenes: Array<{ description: string, imagePromptHint: string }>, _truncated?: boolean }}
 */
export function normalizeScenario(obj) {
  if (!obj || typeof obj !== 'object') {
    throw new Error('Ответ не является объектом');
  }

  const title = String(obj.title || '').trim() || 'Без названия';

  if (!Array.isArray(obj.scenes) || obj.scenes.length === 0) {
    throw new Error('В ответе нет сцен (scenes)');
  }

  const scenes = obj.scenes
    .map((s, idx) => {
      if (!s || typeof s !== 'object') return null;
      const description = String(s.description || '').trim();
      const imagePromptHint = String(s.imagePromptHint || '').trim();
      if (!description) return null;
      return {
        description,
        imagePromptHint:
          imagePromptHint || `Children's book illustration of scene ${idx + 1}, watercolor, friendly`,
      };
    })
    .filter(Boolean);

  if (scenes.length === 0) {
    throw new Error('Все сцены в сценарии пустые');
  }

  const result = { title, scenes };
  if (obj._truncated) result._truncated = true;
  return result;
}

/**
 * Обрезает текст до последнего полного предложения, если он заканчивается
 * не на знак препинания (т.е. был обрезан моделью по лимиту токенов).
 * Возвращает { text, truncated }.
 */
function trimToLastSentence(text) {
  if (!text) return { text: '', truncated: false };

  // Уже оканчивается на . ! ? или многоточие — оставляем как есть.
  const trimmed = text.replace(/\s+$/, '');
  if (/[.!?…]$/.test(trimmed)) {
    return { text: trimmed, truncated: false };
  }

  // Ищем последний завершающий знак препинания
  const lastDot = Math.max(
    trimmed.lastIndexOf('. '),
    trimmed.lastIndexOf('! '),
    trimmed.lastIndexOf('? '),
    trimmed.lastIndexOf('."'),
    trimmed.lastIndexOf('!"'),
    trimmed.lastIndexOf('?"'),
    trimmed.lastIndexOf('.\n'),
    trimmed.lastIndexOf('!\n'),
    trimmed.lastIndexOf('?\n'),
    trimmed.lastIndexOf('.'),
    trimmed.lastIndexOf('!'),
    trimmed.lastIndexOf('?')
  );

  if (lastDot < 30) {
    // Текст слишком короткий или нет ни одной точки — оставляем как есть,
    // пометив truncated=true чтобы вызывающий мог решить, что делать
    return { text: trimmed, truncated: true };
  }

  // Берём текст до последнего знака + сам знак
  let cut = trimmed.slice(0, lastDot + 1);

  // Подчистим многоточие/обрезанные кавычки в конце
  cut = cut.replace(/[,;:]\s*$/, '');

  return { text: cut, truncated: true };
}

/**
 * Валидирует и нормализует ОДНУ СЦЕНУ: { text, imagePrompt }.
 * Если текст обрезан на полуслове — обрезает до последнего полного предложения
 * и помечает _truncated=true, чтобы вызывающий мог retry-нуть.
 *
 * @param {object} obj
 * @returns {{ text: string, imagePrompt: string, _truncated?: boolean }}
 */
export function normalizeScene(obj) {
  if (!obj || typeof obj !== 'object') {
    throw new Error('Ответ не является объектом');
  }

  const text = String(obj.text || '').trim();
  if (!text) {
    throw new Error('В ответе нет текста сцены (text)');
  }

  const imagePrompt = String(obj.imagePrompt || '').trim();

  const trimmed = trimToLastSentence(text);
  let cleanText = trimmed.text;
  let wasTruncated = trimmed.truncated;

  // Гарантируем, что сцена не пустая после очистки
  if (!cleanText || cleanText.length < 30) {
    throw new Error('Текст сцены слишком короткий или пустой после очистки');
  }

  const result = {
    text: cleanText,
    imagePrompt:
      imagePrompt || `Children's book illustration of a fairy tale scene, watercolor, friendly, warm`,
  };
  if (wasTruncated || obj._truncated) result._truncated = true;
  return result;
}

/**
 * Объединённый парсер сценария: extractJson + normalizeScenario.
 * @param {string} raw
 */
export function parseScenario(raw) {
  const obj = extractJson(raw);
  return normalizeScenario(obj);
}

/**
 * Объединённый парсер одной сцены: extractJson + normalizeScene.
 * @param {string} raw
 */
export function parseScene(raw) {
  const obj = extractJson(raw);
  return normalizeScene(obj);
}
