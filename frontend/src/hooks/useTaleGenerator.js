import { useCallback, useRef, useState } from 'react';
import { api } from '../api/client.js';

const STATES = {
  IDLE: 'idle',
  LOADING: 'loading',
  DONE: 'done',
  ERROR: 'error',
};

/**
 * Хук генерации сказки.
 * Возвращает { state, tale, error, generate, reset }.
 */
export function useTaleGenerator() {
  const [state, setState] = useState(STATES.IDLE);
  const [tale, setTale] = useState(null);
  const [error, setError] = useState(null);
  const abortRef = useRef(null);

  const generate = useCallback(async (params) => {
    if (abortRef.current) {
      abortRef.current.abort();
    }
    const controller = new AbortController();
    abortRef.current = controller;

    setState(STATES.LOADING);
    setError(null);
    setTale(null);

    try {
      const result = await api.generateTale(params);
      if (controller.signal.aborted) return;
      setTale(result);
      setState(STATES.DONE);
      return result;
    } catch (e) {
      if (controller.signal.aborted) return;
      setError(e.message || 'Ошибка генерации');
      setState(STATES.ERROR);
      throw e;
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
    }
  }, []);

  const reset = useCallback(() => {
    if (abortRef.current) abortRef.current.abort();
    setState(STATES.IDLE);
    setTale(null);
    setError(null);
  }, []);

  return { state, tale, error, generate, reset, STATES };
}
