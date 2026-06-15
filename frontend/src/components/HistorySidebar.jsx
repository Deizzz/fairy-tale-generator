import { useState } from 'react';
import { getGenre } from '../api/genres.js';

function formatDate(iso) {
  try {
    const d = new Date(iso);
    return d.toLocaleString('ru-RU', {
      day: '2-digit',
      month: '2-digit',
      year: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export default function HistorySidebar({
  items,
  activeId,
  onSelect,
  onDelete,
  onClear,
}) {
  const [collapsed, setCollapsed] = useState(false);

  if (collapsed) {
    return (
      <button
        type="button"
        className="sidebar-toggle"
        onClick={() => setCollapsed(false)}
        title="Показать историю"
      >
        📚
        {items.length > 0 && <span className="sidebar-toggle__badge">{items.length}</span>}
      </button>
    );
  }

  return (
    <aside className="sidebar">
      <div className="sidebar__header">
        <h3 className="sidebar__title">📚 История</h3>
        <button
          type="button"
          className="sidebar__close"
          onClick={() => setCollapsed(true)}
          title="Скрыть"
          aria-label="Скрыть историю"
        >
          ✕
        </button>
      </div>

      {items.length === 0 ? (
        <p className="sidebar__empty">
          Здесь появятся сгенерированные сказки
        </p>
      ) : (
        <>
          <ul className="sidebar__list">
            {items.map((item) => {
              const genre = getGenre(item.genre);
              const isActive = item.id === activeId;
              return (
                <li
                  key={item.id}
                  className={`sidebar__item ${isActive ? 'sidebar__item--active' : ''}`}
                >
                  <button
                    type="button"
                    className="sidebar__item-main"
                    onClick={() => onSelect(item.id)}
                    title={item.title}
                  >
                    <span className="sidebar__item-genre">
                      {genre?.emoji || '📖'}
                    </span>
                    <span className="sidebar__item-body">
                      <span className="sidebar__item-title">{item.title}</span>
                      <span className="sidebar__item-meta">
                        {item.childName}, {item.childAge} лет · {formatDate(item.createdAt)}
                      </span>
                    </span>
                  </button>
                  <button
                    type="button"
                    className="sidebar__item-delete"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (window.confirm(`Удалить сказку «${item.title}»?`)) {
                        onDelete(item.id);
                      }
                    }}
                    title="Удалить"
                    aria-label="Удалить сказку"
                  >
                    ✕
                  </button>
                </li>
              );
            })}
          </ul>
          <button type="button" className="btn btn--ghost btn--sm sidebar__clear" onClick={onClear}>
            🗑️ Очистить историю
          </button>
        </>
      )}
    </aside>
  );
}
