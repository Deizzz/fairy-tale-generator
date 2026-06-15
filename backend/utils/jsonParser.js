/**
 * Защитный парсинг JSON ответа от LLM.
 *
 * LLM может:
 * - Обернуть JSON в ```json ... ``` блок
 * - Добавить пояснения до/после JSON
 * - Сгенерировать обрезанный JSON (если упёрся в max_tokens)
 *
 * Возвращает нормализованный объект сказки или бросает ошибку с понятным сообщением.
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

  // Ищем конец каждой сцены — "},\n" или "}\n  ]" или "}\n]"
  // Стратегия: найти все позиции "}" и пробовать закрыть JSON на каждой из них
  const closeCandidates = [];
  for (let i = 0; i < fromStart.length; i++) {
    if (fromStart[i] === '}') closeCandidates.push(i);
  }

  // Пробуем с самой последней закрывающей скобки и идём назад
  for (let i = closeCandidates.length - 1; i >= 0; i--) {
    const cutPos = closeCandidates[i] + 1;
    const fragment = fromStart.slice(0, cutPos);

    // Пробуем обернуть в массив сцен
    const tries = [
      fragment + ']}',
      fragment + '\n]}',
      fragment + '\n  ]}',
      fragment + '\n]}',
    ];

    for (const candidate of tries) {
      const parsed = tryParse(candidate);
      if (parsed && Array.isArray(parsed.scenes) && parsed.scenes.length > 0) {
        parsed._truncated = true;
        return parsed;
      }
    }

    // Если это последняя сцена в scenes, но сам JSON не закрыт:
    // ищем "}," или "}\n," — окончание сцены перед обрезом
    if (i > 0) {
      const prevClose = closeCandidates[i - 1];
      // Проверяем что между скобками был полный объект сцены
      const inner = fromStart.slice(prevClose + 1, cutPos);
      if (inner.includes('"text"') || inner.includes('text:')) {
        // Это похоже на конец сцены, но JSON дальше битый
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
 * Валидирует и нормализует структуру сказки.
 * @param {object} obj
 * @returns {{title: string, scenes: Array<{text: string, imagePrompt: string}>, _truncated?: boolean}}
 */
export function normalizeTale(obj) {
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
      const text = String(s.text || '').trim();
      const imagePrompt = String(s.imagePrompt || '').trim();
      if (!text) return null;
      // Если текст обрезан — обрезаем на последней полной строке
      const cleanText = text.endsWith('...') || text.length < 30
        ? text
        : text.replace(/\s+\S*$/, '').trim() || text;
      return {
        text: cleanText,
        imagePrompt: imagePrompt || `Children's book illustration of scene ${idx + 1}`,
      };
    })
    .filter(Boolean);

  if (scenes.length === 0) {
    throw new Error('Все сцены пустые');
  }

  const result = { title, scenes };
  if (obj._truncated) result._truncated = true;
  return result;
}

/**
 * Объединённый парсер: extractJson + normalizeTale.
 * @param {string} raw
 */
export function parseTale(raw) {
  const obj = extractJson(raw);
  return normalizeTale(obj);
}
