import { useEffect, useState } from 'react';
import { GENRES } from '../api/genres.js';

export default function GenreModal({ onConfirm, onCancel }) {
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel]);

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget) onCancel();
  };

  return (
    <div className="modal-backdrop" onClick={handleBackdropClick}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="genre-modal-title">
        <h2 id="genre-modal-title" className="modal__title">
          Выберите жанр
        </h2>
        <p className="modal__subtitle">
          Какой будет ваша сказка?
        </p>

        <div className="genre-grid">
          {GENRES.map((g) => (
            <button
              key={g.id}
              type="button"
              className={`genre-card ${selected === g.id ? 'genre-card--selected' : ''}`}
              onClick={() => setSelected(g.id)}
            >
              <span className="genre-card__emoji">{g.emoji}</span>
              <span className="genre-card__name">{g.name}</span>
              <span className="genre-card__desc">{g.description}</span>
            </button>
          ))}
        </div>

        <div className="modal__actions">
          <button type="button" className="btn btn--ghost" onClick={onCancel}>
            Отмена
          </button>
          <button
            type="button"
            className="btn btn--primary"
            disabled={!selected}
            onClick={() => selected && onConfirm(selected)}
          >
            Создать сказку
          </button>
        </div>
      </div>
    </div>
  );
}
