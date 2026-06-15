import { useEffect, useRef, useState } from 'react';
import SceneBlock from './SceneBlock.jsx';
import { getGenre } from '../api/genres.js';
import { api } from '../api/client.js';

export default function TaleDisplay({ tale, onNew, isFromHistory }) {
  const [copyState, setCopyState] = useState('idle');
  const [audioState, setAudioState] = useState('idle');
  const [audioUrl, setAudioUrl] = useState(null);
  const [audioError, setAudioError] = useState(null);
  const lastUrlRef = useRef(null);

  useEffect(() => {
    return () => {
      if (lastUrlRef.current) URL.revokeObjectURL(lastUrlRef.current);
    };
  }, []);

  if (!tale) return null;

  const genre = getGenre(tale.genre);
  const plainText = tale.scenes.map((s) => s.text).join('\n\n');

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

  const handleNarrate = async () => {
    setAudioError(null);
    setAudioState('loading');
    try {
      const blob = await api.tts(plainText);
      if (lastUrlRef.current) URL.revokeObjectURL(lastUrlRef.current);
      const url = URL.createObjectURL(blob);
      lastUrlRef.current = url;
      setAudioUrl(url);
      setAudioState('ready');
    } catch (err) {
      setAudioError(err.message || 'Не удалось озвучить');
      setAudioState('error');
    }
  };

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
          <button
            className="btn"
            onClick={handleNarrate}
            disabled={audioState === 'loading'}
            title="Озвучить сказку целиком через локальную TTS"
          >
            {audioState === 'loading' ? '⏳ Синтезируем…' : '🔊 Озвучить'}
          </button>
          <button className="btn btn--primary" onClick={onNew}>
            ✨ Новая сказка
          </button>
        </div>
        {audioState === 'ready' && audioUrl && (
          <div className="tale__audio">
            <audio controls src={audioUrl} className="tale__audio-player" />
          </div>
        )}
        {audioState === 'error' && audioError && (
          <div className="tale__audio tale__audio--error" role="alert">
            ⚠️ {audioError}
          </div>
        )}
      </header>

      <div className="tale__scenes">
        {tale.scenes.map((scene, idx) => (
          <SceneBlock
            key={idx}
            index={idx}
            scene={scene}
            total={tale.scenes.length}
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
