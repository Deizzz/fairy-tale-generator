/**
 * Клиент к backend API.
 * Все запросы идут на /api/* — Vite проксирует на http://localhost:3001
 */

async function request(path, options = {}) {
  const res = await fetch(path, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    let message = `HTTP ${res.status}`;
    try {
      const data = await res.json();
      if (data?.error) message = data.error;
    } catch {
      /* ignore */
    }
    const err = new Error(message);
    err.status = res.status;
    throw err;
  }
  return res.json();
}

async function requestBlob(path, body) {
  const res = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    let message = `HTTP ${res.status}`;
    try {
      const data = await res.json();
      if (data?.error) message = data.error;
    } catch {
      /* ignore */
    }
    const err = new Error(message);
    err.status = res.status;
    throw err;
  }
  return res.blob();
}

export const api = {
  /**
   * Генерация короткого сценария (4-5 сцен с description + imagePromptHint).
   * @param {object} params
   * @returns {Promise<{ title: string, scenes: Array<{ description: string, imagePromptHint: string }> }>}
   */
  generateScenario(params) {
    return request('/api/scenario', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  },

  /**
   * Генерация полного текста одной сцены по сценарию.
   * @param {{ params: object, scenario: object, sceneIndex: number }} args
   * @returns {Promise<{ text: string, imagePrompt: string }>}
   */
  generateSceneText({ params, scenario, sceneIndex }) {
    return request('/api/scene-text', {
      method: 'POST',
      body: JSON.stringify({ params, scenario, sceneIndex }),
    });
  },

  /**
   * Озвучка текста. Возвращает Blob (audio/wav).
   * @param {string} text
   * @param {{ voice?: string }} [opts]
   * @returns {Promise<Blob>}
   */
  tts(text, opts = {}) {
    return requestBlob('/api/tts', { text, ...opts });
  },

  /**
   * Генерация иллюстрации.
   * @param {string} prompt
   * @param {{ size?: string, n?: number, character?: object }} [opts]
   * @returns {Promise<{ images: string[], model: string, size: string, count: number }>}
   */
  image(prompt, opts = {}) {
    return request('/api/image', {
      method: 'POST',
      body: JSON.stringify({ prompt, ...opts }),
    });
  },
};
