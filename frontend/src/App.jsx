import { useCallback, useState } from 'react';
import ChildForm from './components/ChildForm.jsx';
import GenreModal from './components/GenreModal.jsx';
import TaleDisplay from './components/TaleDisplay.jsx';
import HistorySidebar from './components/HistorySidebar.jsx';
import Loader from './components/Loader.jsx';
import { useTaleGenerator } from './hooks/useTaleGenerator.js';
import { useLocalStorage } from './hooks/useLocalStorage.js';
import { getGenre } from './api/genres.js';

const HISTORY_KEY = 'fairy-tales-history';

export default function App() {
  const [childParams, setChildParams] = useState({
    name: '',
    age: 5,
    gender: 'boy',
    toys: '',
    characters: '',
    moral: '',
  });
  const [pendingGenreId, setPendingGenreId] = useState(null);
  const [history, setHistory] = useLocalStorage(HISTORY_KEY, []);
  const [viewingHistoryId, setViewingHistoryId] = useState(null);

  const { state, tale, error, generate, reset, STATES } = useTaleGenerator();

  const isLoading = state === STATES.LOADING;

  const handleGenerateClick = useCallback(
    (params) => {
      setChildParams(params);
      setPendingGenreId(null);
      setViewingHistoryId(null);
      setPendingGenreId('__pick__');
    },
    []
  );

  const handleGenreConfirm = useCallback(
    async (genreId) => {
      setPendingGenreId(null);
      try {
        const result = await generate({ ...childParams, genre: genreId });
        if (result) {
          const entry = {
            id: crypto.randomUUID(),
            createdAt: new Date().toISOString(),
            childName: childParams.name,
            childAge: childParams.age,
            genre: genreId,
            title: result.title,
            scenes: result.scenes,
            params: { ...childParams, genre: genreId },
          };
          setHistory((prev) => [entry, ...prev].slice(0, 50));
        }
      } catch {
        /* error уже в state */
      }
    },
    [childParams, generate, setHistory]
  );

  const handleNew = useCallback(() => {
    reset();
    setViewingHistoryId(null);
  }, [reset]);

  const handleViewHistory = useCallback((id) => {
    setViewingHistoryId(id);
    reset();
  }, [reset]);

  const handleDeleteHistory = useCallback(
    (id) => {
      setHistory((prev) => prev.filter((t) => t.id !== id));
      setViewingHistoryId((cur) => (cur === id ? null : cur));
    },
    [setHistory]
  );

  const handleClearHistory = useCallback(() => {
    if (window.confirm('Очистить всю историю сказок?')) {
      setHistory([]);
      setViewingHistoryId(null);
    }
  }, [setHistory]);

  const currentTale = viewingHistoryId
    ? history.find((t) => t.id === viewingHistoryId)
    : tale;

  return (
    <div className="app">
      <HistorySidebar
        items={history}
        activeId={viewingHistoryId}
        onSelect={handleViewHistory}
        onDelete={handleDeleteHistory}
        onClear={handleClearHistory}
      />

      <main className="main">
        <header className="header">
          <h1 className="header__title">📖 Сказочник</h1>
          <p className="header__subtitle">
            Генератор добрых сказок для детей на 5-7 минут
          </p>
        </header>

        {currentTale ? (
          <TaleDisplay
            tale={currentTale}
            onNew={handleNew}
            isFromHistory={Boolean(viewingHistoryId)}
          />
        ) : isLoading ? (
          <Loader />
        ) : (
          <ChildForm
            initial={childParams}
            disabled={isLoading}
            onGenerate={handleGenerateClick}
          />
        )}

        {error && !isLoading && (
          <div className="error-banner" role="alert">
            <strong>Ошибка:</strong> {error}
            <button className="btn btn--ghost" onClick={handleNew}>
              Попробовать снова
            </button>
          </div>
        )}
      </main>

      {pendingGenreId === '__pick__' && (
        <GenreModal
          onConfirm={handleGenreConfirm}
          onCancel={() => setPendingGenreId(null)}
        />
      )}
    </div>
  );
}
