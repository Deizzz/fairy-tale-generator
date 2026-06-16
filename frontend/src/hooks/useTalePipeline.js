import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../api/client.js';

const PHASES = {
  IDLE: 'idle',
  SCENARIO: 'scenario',
  GENERATING: 'generating',
  DONE: 'done',
  ERROR: 'error',
};

const SCENE_STATUS = {
  PENDING: 'pending',
  TEXT: 'text',
  MEDIA: 'media',
  DONE: 'done',
  ERROR: 'error',
};

const DEFAULT_CONCURRENCY = 2;

/**
 * Хук генерации сказки в три фазы:
 *   1) scenario  — короткий план (POST /api/scenario)
 *   2) generating — параллельная генерация сцен (сценарий уже виден пользователю)
 *   3) done       — все сцены завершены (или с ошибками)
 *
 * На каждой сцене: сначала текст (POST /api/scene-text), затем параллельно
 * картинка (POST /api/image) и аудио (POST /api/tts).
 *
 * Concurrency ограничивает количество одновременно обрабатываемых сцен.
 *
 * @param {{ concurrency?: number }} [opts]
 */
export function useTalePipeline(opts = {}) {
  const concurrency = Number.isFinite(opts.concurrency)
    ? opts.concurrency
    : DEFAULT_CONCURRENCY;

  const [phase, setPhase] = useState(PHASES.IDLE);
  const [scenario, setScenario] = useState(null);
  const [scenes, setScenes] = useState([]);
  const [error, setError] = useState(null);
  const [params, setParams] = useState(null);

  const abortRef = useRef({ aborted: false });
  const audioUrlsRef = useRef([]);

  // Освобождаем Blob-URL'ы аудио при unmount / reset / новом запуске
  useEffect(() => {
    return () => {
      audioUrlsRef.current.forEach((u) => {
        try {
          URL.revokeObjectURL(u);
        } catch {
          /* ignore */
        }
      });
      audioUrlsRef.current = [];
    };
  }, []);

  const reset = useCallback(() => {
    abortRef.current.aborted = true;
    audioUrlsRef.current.forEach((u) => {
      try {
        URL.revokeObjectURL(u);
      } catch {
        /* ignore */
      }
    });
    audioUrlsRef.current = [];
    setPhase(PHASES.IDLE);
    setScenario(null);
    setScenes([]);
    setError(null);
    setParams(null);
  }, []);

  const updateScene = useCallback((index, patch) => {
    setScenes((prev) => {
      if (!prev[index]) return prev;
      const next = prev.slice();
      next[index] = { ...next[index], ...patch };
      return next;
    });
  }, []);

  /**
   * Генерирует одну сцену: сначала текст, затем параллельно картинку + аудио.
   * Принимает уже известные scenario и params (из state).
   * Уважает abortRef.
   */
  const generateScene = useCallback(
    async (index, scenarioValue, paramsValue) => {
      try {
        updateScene(index, { status: SCENE_STATUS.TEXT, error: null });

        const sceneText = await api.generateSceneText({
          params: paramsValue,
          scenario: scenarioValue,
          sceneIndex: index,
        });

        if (abortRef.current.aborted) return;

        updateScene(index, {
          text: sceneText.text,
          imagePrompt: sceneText.imagePrompt,
          status: SCENE_STATUS.MEDIA,
        });

        // Параллельно: картинка + аудио
        const [imageResult, audioBlob] = await Promise.allSettled([
          api.image(sceneText.imagePrompt, {
            size: '512x512',
            n: 1,
            character: {
              age: paramsValue.age,
              gender: paramsValue.gender,
              hairColor: paramsValue.hairColor,
              hairType: paramsValue.hairType,
              eyeColor: paramsValue.eyeColor,
            },
          }),
          api.tts(sceneText.text),
        ]);

        if (abortRef.current.aborted) return;

        const patch = { status: SCENE_STATUS.DONE };

        if (imageResult.status === 'fulfilled') {
          const url = imageResult.value?.images?.[0];
          if (url) patch.imageUrl = url;
        }
        if (audioResultIsOk(audioBlob)) {
          const blob = audioBlob.value;
          const url = URL.createObjectURL(blob);
          audioUrlsRef.current.push(url);
          patch.audioUrl = url;
        }

        const hasError =
          (imageResult.status === 'rejected' || !patch.imageUrl) ||
          (audioBlob.status === 'rejected' || !patch.audioUrl);

        if (imageResult.status === 'rejected') {
          patch.imageError = imageResult.reason?.message || 'Не удалось сгенерировать иллюстрацию';
        }
        if (audioBlob.status === 'rejected') {
          patch.audioError = audioBlob.reason?.message || 'Не удалось озвучить';
        }

        if (hasError) {
          patch.status = SCENE_STATUS.ERROR;
          patch.error =
            patch.imageError && patch.audioError
              ? `${patch.imageError}; ${patch.audioError}`
              : patch.imageError || patch.audioError;
        }

        updateScene(index, patch);
      } catch (err) {
        if (abortRef.current.aborted) return;
        updateScene(index, {
          status: SCENE_STATUS.ERROR,
          error: err.message || 'Ошибка генерации сцены',
        });
      }
    },
    [updateScene]
  );

  /**
   * Запуск полного пайплайна: сценарий → параллельная генерация сцен.
   * @param {object} childParams — параметры ребёнка + genre
   */
  const start = useCallback(
    async (childParams) => {
      // сброс предыдущего запуска
      audioUrlsRef.current.forEach((u) => {
        try {
          URL.revokeObjectURL(u);
        } catch {
          /* ignore */
        }
      });
      audioUrlsRef.current = [];
      abortRef.current = { aborted: false };

      setError(null);
      setScenario(null);
      setScenes([]);
      setParams(childParams);
      setPhase(PHASES.SCENARIO);

      let scenarioValue;
      try {
        scenarioValue = await api.generateScenario(childParams);
      } catch (err) {
        if (abortRef.current.aborted) return null;
        setError(err.message || 'Не удалось сгенерировать сценарий');
        setPhase(PHASES.ERROR);
        throw err;
      }

      if (abortRef.current.aborted) return null;

      setScenario(scenarioValue);

      // Инициализируем сцены в pending
      const initialScenes = scenarioValue.scenes.map((s) => ({
        description: s.description,
        imagePromptHint: s.imagePromptHint,
        status: SCENE_STATUS.PENDING,
        text: null,
        imagePrompt: null,
        imageUrl: null,
        audioUrl: null,
        error: null,
        imageError: null,
        audioError: null,
      }));
      setScenes(initialScenes);
      setPhase(PHASES.GENERATING);

      // Пул воркеров: concurrency штук параллельно
      let nextIndex = 0;
      const total = initialScenes.length;

      const workers = Array.from({ length: Math.min(concurrency, total) }, async () => {
        while (true) {
          if (abortRef.current.aborted) return;
          const myIndex = nextIndex++;
          if (myIndex >= total) return;
          await generateScene(myIndex, scenarioValue, childParams);
        }
      });

      await Promise.all(workers);

      if (abortRef.current.aborted) return scenarioValue;

      setPhase(PHASES.DONE);
      return { scenario: scenarioValue, scenes: initialScenes };
    },
    [concurrency, generateScene]
  );

  return { phase, scenario, scenes, error, params, start, reset, PHASES, SCENE_STATUS };
}

/**
 * Promise.allSettled-результат для tts (blob) — обёртка для семантики «есть url».
 */
function audioResultIsOk(result) {
  return result && result.status === 'fulfilled' && result.value instanceof Blob;
}
