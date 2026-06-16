import { useState } from 'react';
import SceneBlock from './SceneBlock.jsx';
import { getGenre } from '../api/genres.js';
import { api } from '../api/client.js';

/**
 * tale: {
 *   id, createdAt, title, genre,
 *   params,            // параметры ребёнка (для image character anchor)
 *   scenario,          // { title, scenes: [{ description, imagePromptHint }] }
 *   scenes,            // см. useTalePipeline.SCENE_STATUS
 * }
 */
export default function TaleDisplay({ tale, onNew, isFromHistory, onRegenerateImage, onRegenerateAudio }) {
  const [copyState, setCopyState] = useState('idle');

  if (!tale) return null;

  const genre = getGenre(tale.genre);
  const plainText = (tale.scenes || [])
    .filter((s) => s.text)
    .map((s) => s.text)
    .join('\n\n');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(`${tale.title}\n\n${plainText}`);
      setCopyState('done');
      setTimeout(() => setCopyState('idle'), 2000);
    } catch {
      setCopyState('error');
      setTimeout(() => setCopyState('idle'), 2000);
    }
  };

  const handleDownload = () => {
    const header = `${tale.title}\nЖанр: ${genre?.name || tale.genre}\n\n`;
    const blob = new Blob([header + plainText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const safeTitle = tale.title.replace(/[^\p{L}\p{N}\s-]/gu, '').slice(0, 50).trim() || 'fairy-tale';
    a.href = url;
    a.download = `${safeTitle}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const scenes = tale.scenes || [];

  return (
    <article className="tale">
      <header className="tale__header">
        <div className="tale__meta">
          {genre && <span className="tale__genre">{genre.emoji} {genre.name}</span>}
          {isFromHistory && <span className="tale__badge">Из истории</span>}
        </div>
        <h2 className="tale__title">{tale.title}</h2>
        <div className="tale__actions">
          <button className="btn" onClick={handleCopy} disabled={copyState !== 'idle'}>
            {copyState === 'done' ? '✓ Скопировано' : copyState === 'error' ? '✗ Ошибка' : '📋 Копировать'}
          </button>
          <button className="btn" onClick={handleDownload}>
            💾 Скачать .txt
          </button>
          <button className="btn btn--primary" onClick={onNew}>
            ✨ Новая сказка
          </button>
        </div>
      </header>

      <div className="tale__scenes">
        {scenes.map((scene, idx) => (
          <SceneBlock
            key={idx}
            index={idx}
            total={scenes.length}
            description={scene.description}
            status={scene.status}
            text={scene.text}
            imageUrl={scene.imageUrl}
            audioUrl={scene.audioUrl}
            imageError={scene.imageError}
            audioError={scene.audioError}
            error={scene.error}
            onRegenerateImage={onRegenerateImage ? () => onRegenerateImage(idx) : undefined}
            onRegenerateAudio={onRegenerateAudio ? () => onRegenerateAudio(idx) : undefined}
          />
        ))}
      </div>

      <div className="tale__footer">
        <button className="btn btn--primary" onClick={onNew}>
          ✨ Создать ещё сказку
        </button>
      </div>
    </article>
  );
}
