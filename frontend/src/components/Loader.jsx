import { useEffect, useState } from 'react';

const SCENARIO_MESSAGES = [
  'Готовлю сценарий…',
  'Придумываю героев…',
  'Создаю волшебный мир…',
  'Подбираю мудрую мораль…',
  'Раскладываю по сценам…',
];

const SCENE_MESSAGES = [
  'Раскрываю сюжет…',
  'Подбираю слова…',
  'Раскрашиваю слова…',
  'Оживляю персонажей…',
];

/**
 * Универсальный лоадер с фазами.
 *
 * Props:
 *   - phase: 'scenario' | 'generating'
 *   - scenes: [{ status: 'pending'|'text'|'media'|'done'|'error' }]
 */
export default function Loader({ phase = 'scenario', scenes = [] }) {
  const [msgIdx, setMsgIdx] = useState(0);
  const [elapsed, setElapsed] = useState(0);

  const messages = phase === 'scenario' ? SCENARIO_MESSAGES : SCENE_MESSAGES;

  useEffect(() => {
    setMsgIdx(0);
  }, [phase]);

  useEffect(() => {
    const msgTimer = setInterval(() => {
      setMsgIdx((i) => (i + 1) % messages.length);
    }, 4000);
    const tickTimer = setInterval(() => {
      setElapsed((e) => e + 1);
    }, 1000);
    return () => {
      clearInterval(msgTimer);
      clearInterval(tickTimer);
    };
  }, [messages.length]);

  const total = scenes.length || 0;
  const done = scenes.filter((s) => s.status === 'done' || s.status === 'error').length;

  return (
    <div className="loader" role="status" aria-live="polite">
      <div className="loader__spinner" aria-hidden="true">
        <span></span>
        <span></span>
        <span></span>
      </div>
      <p className="loader__message">{messages[msgIdx]}</p>
      {phase === 'generating' && total > 0 ? (
        <p className="loader__progress">
          Сцен готово: {done} / {total}
        </p>
      ) : null}
      <p className="loader__hint">
        {phase === 'scenario'
          ? 'Сначала появится короткий план (~10-20 сек)'
          : 'Полная генерация занимает обычно 1-3 минуты'}
        {elapsed > 0 && <> · прошло {elapsed} сек</>}
      </p>
    </div>
  );
}
