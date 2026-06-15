import { useState } from 'react';

export default function ChildForm({ initial, disabled, onGenerate }) {
  const [name, setName] = useState(initial?.name || '');
  const [age, setAge] = useState(initial?.age ?? 5);
  const [gender, setGender] = useState(initial?.gender || 'boy');
  const [toys, setToys] = useState(initial?.toys || '');
  const [characters, setCharacters] = useState(initial?.characters || '');
  const [moral, setMoral] = useState(initial?.moral || '');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    onGenerate({
      name: name.trim(),
      age: Number(age),
      gender,
      toys: toys.trim(),
      characters: characters.trim(),
      moral: moral.trim(),
    });
  };

  return (
    <form className="child-form" onSubmit={handleSubmit}>
      <div className="child-form__row">
        <label className="field">
          <span className="field__label">Имя ребёнка *</span>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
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
            value={age}
            onChange={(e) => setAge(e.target.value)}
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
            <label className={`radio ${gender === 'boy' ? 'radio--checked' : ''}`}>
              <input
                type="radio"
                name="gender"
                value="boy"
                checked={gender === 'boy'}
                onChange={() => setGender('boy')}
                disabled={disabled}
              />
              <span>👦 Мальчик</span>
            </label>
            <label className={`radio ${gender === 'girl' ? 'radio--checked' : ''}`}>
              <input
                type="radio"
                name="gender"
                value="girl"
                checked={gender === 'girl'}
                onChange={() => setGender('girl')}
                disabled={disabled}
              />
              <span>👧 Девочка</span>
            </label>
          </div>
        </div>
      </div>

      <label className="field">
        <span className="field__label">Любимые игрушки</span>
        <input
          type="text"
          value={toys}
          onChange={(e) => setToys(e.target.value)}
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
          value={characters}
          onChange={(e) => setCharacters(e.target.value)}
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
          value={moral}
          onChange={(e) => setMoral(e.target.value)}
          placeholder="Например: честность, дружба, смелость, бережное отношение к природе"
          maxLength={300}
          rows={2}
          disabled={disabled}
          className="field__input field__input--textarea"
        />
      </label>

      <button type="submit" className="btn btn--primary btn--lg" disabled={disabled || !name.trim()}>
        ✨ Сгенерировать сказку
      </button>
    </form>
  );
}
