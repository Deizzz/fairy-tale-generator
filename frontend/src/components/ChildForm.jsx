import ColorSwatches from './ColorSwatches.jsx';

const HAIR_COLORS = [
  { value: 'blond', label: 'блонд', color: '#f0d9a8' },
  { value: 'brown', label: 'русый', color: '#a47a4a' },
  { value: 'chestnut', label: 'каштановый', color: '#6b3f1d' },
  { value: 'red', label: 'рыжий', color: '#c9542a' },
  { value: 'black', label: 'чёрный', color: '#1f1a17' },
  { value: 'white', label: 'белый', color: '#f5f1ea' },
  { value: 'gray', label: 'седой', color: '#b8b8b8' },
];

const EYE_COLORS = [
  { value: 'blue', label: 'голубые', color: '#7ab8d6' },
  { value: 'dark-blue', label: 'синие', color: '#2e5d8a' },
  { value: 'gray', label: 'серые', color: '#8a9aa6' },
  { value: 'green', label: 'зелёные', color: '#6ea05a' },
  { value: 'brown', label: 'карие', color: '#6b3f1d' },
  { value: 'black', label: 'чёрные', color: '#1f1a17' },
];

const FAVORITE_COLORS = [
  { value: 'red', label: 'красный', color: '#e25c5c' },
  { value: 'orange', label: 'оранжевый', color: '#ff8b4a' },
  { value: 'yellow', label: 'жёлтый', color: '#f5c84a' },
  { value: 'green', label: 'зелёный', color: '#6ea05a' },
  { value: 'light-blue', label: 'голубой', color: '#7ab8d6' },
  { value: 'blue', label: 'синий', color: '#5470e8' },
  { value: 'purple', label: 'фиолетовый', color: '#9b6cc4' },
  { value: 'pink', label: 'розовый', color: '#f48fb1' },
  { value: 'white', label: 'белый', color: '#f5f1ea' },
  { value: 'black', label: 'чёрный', color: '#3d2f24' },
];

const HAIR_TYPES = [
  { value: 'straight', label: 'Прямые' },
  { value: 'curly', label: 'Кудрявые' },
  { value: 'wavy', label: 'Волнистые' },
];

export default function ChildForm({ values, onChange, disabled, onGenerate }) {
  const v = values || {};

  const update = (field, value) => {
    onChange({ ...v, [field]: value });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const name = (v.name || '').trim();
    if (!name) return;
    onGenerate({
      name,
      age: Number(v.age) || 5,
      gender: v.gender || 'boy',
      toys: (v.toys || '').trim(),
      characters: (v.characters || '').trim(),
      moral: (v.moral || '').trim(),
      hairColor: v.hairColor || '',
      hairType: v.hairType || '',
      eyeColor: v.eyeColor || '',
      features: (v.features || '').trim(),
      favoriteColor: v.favoriteColor || '',
    });
  };

  const canSubmit = !disabled && (v.name || '').trim().length > 0;

  return (
    <form className="child-form" onSubmit={handleSubmit}>
      <div className="child-form__row">
        <label className="field">
          <span className="field__label">Имя ребёнка *</span>
          <input
            type="text"
            value={v.name || ''}
            onChange={(e) => update('name', e.target.value)}
            placeholder="Маша"
            maxLength={40}
            required
            disabled={disabled}
            className="field__input"
          />
        </label>

        <label className="field field--age">
          <span className="field__label">Возраст</span>
          <input
            type="number"
            value={v.age ?? 5}
            onChange={(e) => update('age', e.target.value)}
            min={1}
            max={16}
            required
            disabled={disabled}
            className="field__input"
          />
        </label>

        <div className="field field--gender">
          <span className="field__label">Пол</span>
          <div className="radio-group">
            <label className={`radio ${v.gender === 'boy' ? 'radio--checked' : ''}`}>
              <input
                type="radio"
                name="gender"
                value="boy"
                checked={v.gender === 'boy'}
                onChange={() => update('gender', 'boy')}
                disabled={disabled}
              />
              <span>👦 Мальчик</span>
            </label>
            <label className={`radio ${v.gender === 'girl' ? 'radio--checked' : ''}`}>
              <input
                type="radio"
                name="gender"
                value="girl"
                checked={v.gender === 'girl'}
                onChange={() => update('gender', 'girl')}
                disabled={disabled}
              />
              <span>👧 Девочка</span>
            </label>
          </div>
        </div>
      </div>

      <div className="child-form__appearance">
        <h3 className="child-form__section-title">Внешность</h3>

        <label className="field">
          <span className="field__label">
            Цвет волос <span className="field__hint">(опционально)</span>
          </span>
          <ColorSwatches
            options={HAIR_COLORS}
            value={v.hairColor || ''}
            onChange={(val) => update('hairColor', val)}
            allowNone
          />
        </label>

        <div className="field">
          <span className="field__label">
            Тип волос <span className="field__hint">(опционально)</span>
          </span>
          <div className="radio-group">
            {HAIR_TYPES.map((t) => (
              <label
                key={t.value}
                className={`radio ${v.hairType === t.value ? 'radio--checked' : ''}`}
              >
                <input
                  type="radio"
                  name="hairType"
                  value={t.value}
                  checked={v.hairType === t.value}
                  onChange={() => update('hairType', t.value)}
                  disabled={disabled}
                />
                <span>{t.label}</span>
              </label>
            ))}
            {v.hairType && (
              <button
                type="button"
                className="radio radio--reset"
                onClick={() => update('hairType', '')}
                disabled={disabled}
                title="Сбросить"
              >
                ✕
              </button>
            )}
          </div>
        </div>

        <label className="field">
          <span className="field__label">
            Цвет глаз <span className="field__hint">(опционально)</span>
          </span>
          <ColorSwatches
            options={EYE_COLORS}
            value={v.eyeColor || ''}
            onChange={(val) => update('eyeColor', val)}
            allowNone
          />
        </label>

        <label className="field">
          <span className="field__label">
            Особенности внешности{' '}
            <span className="field__hint">(опционально, шрамы, родинки)</span>
          </span>
          <input
            type="text"
            value={v.features || ''}
            onChange={(e) => update('features', e.target.value)}
            placeholder="родинка на щеке, веснушки, шрам на лбу"
            maxLength={200}
            disabled={disabled}
            className="field__input"
          />
        </label>

        <label className="field">
          <span className="field__label">
            Любимый цвет <span className="field__hint">(опционально)</span>
          </span>
          <ColorSwatches
            options={FAVORITE_COLORS}
            value={v.favoriteColor || ''}
            onChange={(val) => update('favoriteColor', val)}
            allowNone
          />
        </label>
      </div>

      <h3 className="child-form__section-title">Интересы</h3>

      <label className="field">
        <span className="field__label">Любимые игрушки</span>
        <input
          type="text"
          value={v.toys || ''}
          onChange={(e) => update('toys', e.target.value)}
          placeholder="мишка Тедди, кукла Аня, конструктор Лего"
          maxLength={200}
          disabled={disabled}
          className="field__input"
        />
      </label>

      <label className="field">
        <span className="field__label">Любимые персонажи или животные</span>
        <input
          type="text"
          value={v.characters || ''}
          onChange={(e) => update('characters', e.target.value)}
          placeholder="котёнок, динозавры, принцессы, роботы"
          maxLength={200}
          disabled={disabled}
          className="field__input"
        />
      </label>

      <label className="field">
        <span className="field__label">
          Поучительный посыл{' '}
          <span className="field__hint">(опционально)</span>
        </span>
        <textarea
          value={v.moral || ''}
          onChange={(e) => update('moral', e.target.value)}
          placeholder="Например: честность, дружба, смелость, бережное отношение к природе"
          maxLength={300}
          rows={2}
          disabled={disabled}
          className="field__input field__input--textarea"
        />
      </label>

      <button type="submit" className="btn btn--primary btn--lg" disabled={!canSubmit}>
        ✨ Сгенерировать сказку
      </button>
    </form>
  );
}
