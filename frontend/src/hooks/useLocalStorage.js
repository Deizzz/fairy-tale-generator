import { useCallback, useEffect, useState } from 'react';

/**
 * Хук для синхронизации состояния с localStorage.
 * @template T
 * @param {string} key
 * @param {T} initial
 * @returns {[T, (v: T | ((prev: T) => T)) => void]}
 */
export function useLocalStorage(key, initial) {
  const [value, setValue] = useState(() => {
    try {
      const raw = window.localStorage.getItem(key);
      return raw != null ? JSON.parse(raw) : initial;
    } catch {
      return initial;
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* quota exceeded etc */
    }
  }, [key, value]);

  const update = useCallback(
    (next) => {
      setValue((prev) => (typeof next === 'function' ? next(prev) : next));
    },
    []
  );

  return [value, update];
}
