import { useEffect, useState } from 'react';

const FUN_MESSAGES = [
  'Готовлю сказку…',
  'Придумываю героев…',
  'Создаю волшебный мир…',
  'Подбираю мудрую мораль…',
  'Раскрашиваю слова…',
];

export default function Loader() {
  const [msgIdx, setMsgIdx] = useState(0);
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const msgTimer = setInterval(() => {
      setMsgIdx((i) => (i + 1) % FUN_MESSAGES.length);
    }, 4000);
    const tickTimer = setInterval(() => {
      setElapsed((e) => e + 1);
    }, 1000);
    return () => {
      clearInterval(msgTimer);
      clearInterval(tickTimer);
    };
  }, []);

  return (
    <div className="loader" role="status" aria-live="polite">
      <div className="loader__spinner" aria-hidden="true">
        <span></span>
        <span></span>
        <span></span>
      </div>
      <p className="loader__message">{FUN_MESSAGES[msgIdx]}</p>
      <p className="loader__hint">
        Генерация сказки занимает обычно 30-90 секунд
        {elapsed > 0 && <> · прошло {elapsed} сек</>}
      </p>
    </div>
  );
}
