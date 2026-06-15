/**
 * Синтез речи через локальный Silero TTS-сервис (FastAPI).
 * Контракт: POST {TTS_URL}/synthesize {text, voice} → audio/wav (binary).
 */

const ttsUrl = (process.env.TTS_URL || 'http://localhost:8020').replace(/\/$/, '');
const defaultVoice = process.env.TTS_VOICE || 'baya';
const REQUEST_TIMEOUT_MS = 5 * 60 * 1000;

export class NotImplementedError extends Error {
  constructor(feature) {
    super(`${feature} ещё не реализован`);
    this.status = 501;
    this.code = 'NOT_IMPLEMENTED';
  }
}

/**
 * @param {string} text — текст для озвучки
 * @param {{ voice?: string }} [opts]
 * @returns {Promise<Buffer>} — wav-байты
 */
export async function synthesize(text, opts = {}) {
  if (typeof text !== 'string' || !text.trim()) {
    throw new Error('Поле "text" должно быть непустой строкой');
  }

  const voice = opts.voice || defaultVoice;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  let response;
  try {
    response = await fetch(`${ttsUrl}/synthesize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, voice }),
      signal: controller.signal,
    });
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new Error('TTS-сервис не ответил за 5 минут');
    }
    throw new Error(`Не удалось подключиться к TTS-сервису (${ttsUrl}): ${err.message}`);
  } finally {
    clearTimeout(timer);
  }

  if (!response.ok) {
    let detail = `HTTP ${response.status}`;
    try {
      const data = await response.json();
      if (data?.detail) detail = data.detail;
    } catch {
      /* ignore */
    }
    throw new Error(`TTS-сервис вернул ошибку: ${detail}`);
  }

  const arrayBuffer = await response.arrayBuffer();
  return Buffer.from(arrayBuffer);
}
