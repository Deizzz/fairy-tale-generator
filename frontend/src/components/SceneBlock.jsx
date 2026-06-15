import { useState } from 'react';
import ComingSoonButton from './ComingSoonButton.jsx';

/**
 * Рендер одной сцены сказки: чередует расположение иллюстрации (сверху/снизу).
 */
export default function SceneBlock({ index, scene, total }) {
  const [imageTop, setImageTop] = useState(index % 2 === 0);

  const paragraphs = scene.text.split(/\n\s*\n/).filter(Boolean);

  return (
    <section className="scene">
      <div className="scene__number">Сцена {index + 1} из {total}</div>

      <div className={`scene__layout ${imageTop ? 'scene__layout--img-top' : 'scene__layout--img-bottom'}`}>
        {imageTop && <SceneImage scene={scene} index={index} />}

        <div className="scene__text">
          {paragraphs.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>

        {!imageTop && <SceneImage scene={scene} index={index} />}
      </div>

      <div className="scene__footer">
        <button
          type="button"
          className="btn btn--ghost btn--sm"
          onClick={() => setImageTop((v) => !v)}
          title="Поменять местами иллюстрацию и текст"
        >
          🔄 Иллюстрация {imageTop ? 'снизу' : 'сверху'}
        </button>
        <ComingSoonButton
          label="🖼️ Создать иллюстрацию"
          hint="Генерация иллюстраций появится позже"
        />
      </div>
    </section>
  );
}

function SceneImage({ scene, index }) {
  return (
    <figure className="scene__image-placeholder" title={scene.imagePrompt}>
      <span className="scene__image-emoji">🖼️</span>
      <span className="scene__image-label">
        Иллюстрация к сцене {index + 1}
        <small>{scene.imagePrompt}</small>
      </span>
    </figure>
  );
}
