export default function ColorSwatches({
  options,
  value,
  onChange,
  allowNone = false,
  noneLabel = '—',
}) {
  const handleClick = (next) => {
    if (next === value) {
      onChange('');
    } else {
      onChange(next);
    }
  };

  return (
    <div className="swatches" role="radiogroup">
      {allowNone && (
        <button
          type="button"
          role="radio"
          aria-checked={!value}
          className={`swatch swatch--none ${!value ? 'swatch--selected' : ''}`}
          onClick={() => onChange('')}
          title="Не указано"
        >
          <span className="swatch__chip swatch__chip--empty">{noneLabel}</span>
        </button>
      )}
      {options.map((opt) => {
        const selected = value === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={selected}
            className={`swatch ${selected ? 'swatch--selected' : ''}`}
            onClick={() => handleClick(opt.value)}
            title={opt.label}
          >
            <span
              className="swatch__chip"
              style={{ backgroundColor: opt.color }}
            />
            <span className="swatch__label">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
