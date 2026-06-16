import { useCallback, useState } from 'react';
import ChildForm from './components/ChildForm.jsx';
import GenreModal from './components/GenreModal.jsx';
import TaleDisplay from './components/TaleDisplay.jsx';
import HistorySidebar from './components/HistorySidebar.jsx';
import Loader from './components/Loader.jsx';
import { useTalePipeline } from './hooks/useTalePipeline.js';
import { useLocalStorage } from './hooks/useLocalStorage.js';
import { api } from './api/client.js';

const HISTORY_KEY = 'fairy-tales-history';
const PARAMS_KEY = 'fairy-child-params';

const DEFAULT_PARAMS = {
  name: '',
  age: 5,
  gender: 'boy',
  toys: '',
  characters: '',
  moral: '',
  hairColor: '',
  hairType: '',
  eyeColor: '',
  features: '',
  favoriteColor: '',
};

export default function App() {
  const [childParams, setChildParams] = useLocalStorage(PARAMS_KEY, DEFAULT_PARAMS);
  const [pendingGenreId, setPendingGenreId] = useState(null);
  const [history, setHistory] = useLocalStorage(HISTORY_KEY, []);
  const [viewingHistoryId, setViewingHistoryId] = useState(null);

  const { phase, scenario, scenes, error, params, start, reset, PHASES } = useTalePipeline();

  // Локальные overrides поверх pipeline-стейта — нужны для точечной
  // перегенерации иллюстрации/аудио без потери остальных полей.
  const [sceneOverrides, setSceneOverrides] = useState({});

  const updateSceneAt = useCallback((index, patch) => {
    setSceneOverrides((prev) => ({
      ...prev,
      [index]: { ...(prev[index] || {}), ...patch },
    }));
  }, []);

  const resetOverride = useCallback(() => setSceneOverrides({}), []);

  const isLoading = phase === PHASES.SCENARIO || phase === PHASES.GENERATING;

  const handleGenerateClick = useCallback(
    (params) => {
      setChildParams(params);
      setViewingHistoryId(null);
      resetOverride();
      setPendingGenreId('__pick__');
    },
    [setChildParams, resetOverride]
  );

  const handleGenreConfirm = useCallback(
    async (genreId) => {
      setPendingGenreId(null);
      reset();
      resetOverride();
      try {
        const fullParams = { ...childParams, genre: genreId };
        const result = await start(fullParams);
        if (result) {
          const entry = {
            id: crypto.randomUUID(),
            createdAt: new Date().toISOString(),
            childName: childParams.name,
            childAge: childParams.age,
            genre: genreId,
            title: result.scenario.title,
            scenario: result.scenario,
            scenes: result.scenes.map((s) => ({
              description: s.description,
              imagePromptHint: s.imagePromptHint,
              text: s.text,
              imagePrompt: s.imagePrompt,
              // imageUrl / audioUrl НЕ сохраняем: blob'ы не переживают перезапуск
            })),
            params: fullParams,
          };
          setHistory((prev) => [entry, ...prev].slice(0, 50));
        }
      } catch {
        /* error уже в state */
      }
    },
    [childParams, start, reset, resetOverride, setHistory]
  );

  const handleNew = useCallback(() => {
    reset();
    resetOverride();
    setViewingHistoryId(null);
  }, [reset, resetOverride]);

  const handleViewHistory = useCallback(
    (id) => {
      reset();
      resetOverride();
      setViewingHistoryId(id);
      // Запускаем перегенерацию медиа для открытой сказки
      const entry = history.find((t) => t.id === id);
      if (entry) {
        start(entry.params);
      }
    },
    [history, reset, resetOverride, start]
  );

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

  /**
   * Перегенерация иллюстрации одной сцены (без потери уже готового текста/аудио).
   */
  const handleRegenerateImage = useCallback(
    async (index) => {
      if (!params || !scenes[index]?.imagePrompt) return;
      try {
        const result = await api.image(scenes[index].imagePrompt, {
          size: '512x512',
          n: 1,
          character: {
            age: params.age,
            gender: params.gender,
            hairColor: params.hairColor,
            hairType: params.hairType,
            eyeColor: params.eyeColor,
          },
        });
        const url = result.images?.[0];
        if (!url) throw new Error('Сервис не вернул изображение');
        updateSceneAt(index, { imageUrl: url, imageError: null });
      } catch (err) {
        updateSceneAt(index, { imageError: err.message || 'Ошибка перегенерации' });
      }
    },
    [params, scenes, updateSceneAt]
  );

  /**
   * Перегенерация аудио одной сцены.
   */
  const handleRegenerateAudio = useCallback(
    async (index) => {
      const text = scenes[index]?.text;
      if (!text) return;
      try {
        const blob = await api.tts(text);
        const url = URL.createObjectURL(blob);
        updateSceneAt(index, { audioUrl: url, audioError: null });
      } catch (err) {
        updateSceneAt(index, { audioError: err.message || 'Ошибка озвучки' });
      }
    },
    [scenes, updateSceneAt]
  );

  // Мердж сцен из pipeline с override'ами
  const mergedScenes = scenes.map((s, i) => {
    const ov = sceneOverrides[i];
    return ov ? { ...s, ...ov } : s;
  });

  // Текущая сказка: либо live (из pipeline), либо из истории
  const currentTale = viewingHistoryId
    ? buildHistoryTale(history, viewingHistoryId, mergedScenes, scenario, params)
    : (scenario && scenes.length > 0
        ? {
            id: 'live',
            title: scenario.title,
            genre: params?.genre,
            params,
            scenario,
            scenes: mergedScenes,
          }
        : null);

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
            onRegenerateImage={handleRegenerateImage}
            onRegenerateAudio={handleRegenerateAudio}
          />
        ) : isLoading ? (
          <Loader
            phase={phase === PHASES.SCENARIO ? 'scenario' : 'generating'}
            scenes={scenes}
          />
        ) : (
          <ChildForm
            values={childParams}
            onChange={setChildParams}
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

/**
 * Собирает объект сказки из истории для TaleDisplay, объединяя сохранённые
 * тексты/описания с актуальными per-scene статусами из pipeline
 * (для перегенерации медиа при открытии).
 */
function buildHistoryTale(history, id, liveScenes, liveScenario, liveParams) {
  const entry = history.find((t) => t.id === id);
  if (!entry) return null;

  const scenes = (entry.scenes || []).map((saved, idx) => {
    const live = liveScenes[idx];
    if (live) {
      // Сцена из pipeline (идёт перегенерация при открытии)
      return {
        description: saved.description,
        text: live.text || saved.text,
        imageUrl: live.imageUrl,
        audioUrl: live.audioUrl,
        status: live.status,
        error: live.error,
        imageError: live.imageError,
        audioError: live.audioError,
      };
    }
    // Pipeline ещё не дошёл до этой сцены — показываем сохранённое
    return {
      description: saved.description,
      text: saved.text,
      imageUrl: null,
      audioUrl: null,
      status: 'pending',
      error: null,
    };
  });

  return {
    id: entry.id,
    title: entry.title,
    genre: entry.genre,
    params: entry.params,
    scenario: entry.scenario,
    scenes,
  };
}
