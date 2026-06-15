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

export const api = {
  generateTale(params) {
    return request('/api/generate', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  },

  /**
   * Озвучка текста. Возвращает Blob (audio/mpeg).
   * @param {string} text
   * @param {{ voice?: string }} [opts]
   * @returns {Promise<Blob>}
   */
  tts(text, opts = {}) {
    return fetch('/api/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, ...opts }),
    }).then((res) => {
      if (!res.ok) {
        return res.json().then((data) => {
          const err = new Error(data?.error || `HTTP ${res.status}`);
          err.status = res.status;
          throw err;
        }).catch(() => {
          const err = new Error(`HTTP ${res.status}`);
          err.status = res.status;
          throw err;
        });
      }
      return res.blob();
    });
  },

  image(prompt, opts = {}) {
    return request('/api/image', {
      method: 'POST',
      body: JSON.stringify({ prompt, ...opts }),
    });
  },
};
