import { useState } from 'react';
import { api } from '../api/client.js';

const STATUS_LABELS = {
  pending: 'В очереди…',
  text: '⏳ Пишу текст…',
  media: '🎨 Рисую и озвучиваю…',
  done: '✓ Готово',
  error: '⚠️ Ошибка',
};

/**
 * Рендер одной сцены.
 *
 * Props:
 *   - index, total — позиция и общее число сцен
 *   - description  — строка из сценария (всегда есть)
 *   - status       — 'pending' | 'text' | 'media' | 'done' | 'error'
 *   - text         — полный текст сцены (или null)
 *   - imageUrl     — data-URL или http-URL иллюстрации (или null)
 *   - audioUrl     — Blob-URL озвучки (или null)
 *   - imageError, audioError, error — строки ошибок
 *   - onRegenerateImage, onRegenerateAudio — точечная перегенерация
 */
export default function SceneBlock({
  index,
  total,
  description,
  status = 'pending',
  text,
  imageUrl,
  audioUrl,
  imageError,
  audioError,
  error,
  onRegenerateImage,
  onRegenerateAudio,
}) {
  const [imageTop, setImageTop] = useState(index % 2 === 0);
  const [regenState, setRegenState] = useState({ image: false, audio: false });

  const handleRegenerateImage = async () => {
    if (!onRegenerateImage) return;
    setRegenState((s) => ({ ...s, image: true }));
    try {
      await onRegenerateImage();
    } finally {
      setRegenState((s) => ({ ...s, image: false }));
    }
  };

  const handleRegenerateAudio = async () => {
    if (!onRegenerateAudio) return;
    setRegenState((s) => ({ ...s, audio: true }));
    try {
      await onRegenerateAudio();
    } finally {
      setRegenState((s) => ({ ...s, audio: false }));
    }
  };

  const paragraphs = text ? text.split(/\n\s*\n/).filter(Boolean) : [];

  const imageNode = (
    <SceneImage
      imageUrl={imageUrl}
      status={status}
      imageError={imageError}
    />
  );

  return (
    <section className={`scene scene--${status}`}>
      <div className="scene__number">Сцена {index + 1} из {total}</div>

      <p className="scene__description">{description}</p>

      <div className="scene__statusbar" aria-live="polite">
        <span className={`scene__status scene__status--${status}`}>
          {STATUS_LABELS[status] || status}
        </span>
        {status === 'error' && error && (
          <span className="scene__status-error">{error}</span>
        )}
      </div>

      {text && (
        <div className={`scene__layout ${imageTop ? 'scene__layout--img-top' : 'scene__layout--img-bottom'}`}>
          {imageTop && imageNode}

          <div className="scene__text">
            {paragraphs.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>

          {!imageTop && imageNode}
        </div>
      )}

      {!text && imageNode}

      {audioUrl && (
        <div className="scene__audio">
          <span className="scene__audio-label">🔊 Озвучка сцены</span>
          <audio
            controls
            src={audioUrl}
            className="scene__audio-player"
            preload="none"
          />
        </div>
      )}

      {audioError && !audioUrl && (
        <div className="scene__audio scene__audio--error" role="alert">
          ⚠️ Озвучка: {audioError}
        </div>
      )}

      <div className="scene__footer">
        {text && (
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={() => setImageTop((v) => !v)}
            title="Поменять местами иллюстрацию и текст"
          >
            🔄 Иллюстрация {imageTop ? 'снизу' : 'сверху'}
          </button>
        )}

        {imageUrl && onRegenerateImage && (
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={handleRegenerateImage}
            disabled={regenState.image}
            title="Перегенерировать иллюстрацию"
          >
            {regenState.image ? '⏳ Рисую…' : '🖼 Перерисовать'}
          </button>
        )}

        {audioUrl && onRegenerateAudio && (
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={handleRegenerateAudio}
            disabled={regenState.audio}
            title="Перегенерировать озвучку"
          >
            {regenState.audio ? '⏳ Озвучиваю…' : '🔊 Переозвучить'}
          </button>
        )}
      </div>
    </section>
  );
}

function SceneImage({ imageUrl, status, imageError }) {
  if (imageUrl) {
    return (
      <figure className="scene__image scene__image--ready">
        <img src={imageUrl} alt="" loading="lazy" />
      </figure>
    );
  }

  if (status === 'media' || status === 'text') {
    return (
      <figure className="scene__image scene__image--loading" aria-live="polite">
        <div className="scene__image-spinner" aria-hidden="true" />
        <span>Готовлю иллюстрацию…</span>
      </figure>
    );
  }

  return (
    <figure className="scene__image-placeholder">
      <span className="scene__image-emoji">🖼️</span>
      <span className="scene__image-label">
        Иллюстрация к сцене
        {imageError && <small className="scene__image-error">⚠️ {imageError}</small>}
      </span>
    </figure>
  );
}
