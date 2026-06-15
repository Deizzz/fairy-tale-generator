/**
 * Жанры сказок: id → отображаемое имя + подсказка для промпта.
 * Расширяйте по мере необходимости.
 */
export const GENRES = {
  classic: {
    id: 'classic',
    name: 'Классическая сказка',
    emoji: '🏰',
    description: 'Добрая сказка с волшебством, как у Андерсена или братьев Гримм',
    instruction: 'Классическая волшебная сказка с волшебными существами и превращениями.',
  },
  adventure: {
    id: 'adventure',
    name: 'Приключение',
    emoji: '🗺️',
    description: 'Захватывающее путешествие и поиск сокровищ',
    instruction: 'Приключенческая история с путешествиями, поиском и преодолением препятствий.',
  },
  educational: {
    id: 'educational',
    name: 'Обучающая',
    emoji: '📚',
    description: 'С познавательными фактами о мире, природе или науке',
    instruction: 'Познавательная сказка: герой узнаёт что-то новое о мире, природе, науке или профессии. Встрой 3-5 интересных фактов органично в сюжет.',
  },
  animals: {
    id: 'animals',
    name: 'Про животных',
    emoji: '🐾',
    description: 'Главные герои — говорящие животные',
    instruction: 'История про говоряющих животных, где главные герои — зверята, а ребёнок-наблюдатель или друг.',
  },
  fantasy: {
    id: 'fantasy',
    name: 'Фантастика',
    emoji: '🌌',
    description: 'Космос, роботы, другие миры',
    instruction: 'Фантастическая история: космос, другие планеты, роботы или волшебные технологии.',
  },
  detective: {
    id: 'detective',
    name: 'Детектив',
    emoji: '🕵️',
    description: 'Расследование загадки с разгадкой',
    instruction: 'Детский детектив: загадка, подсказки, друзья вместе раскрывают тайну.',
  },
};

export const GENRE_LIST = Object.values(GENRES);

/**
 * Собирает системный и пользовательский промпты для генерации сказки.
 *
 * @param {object} params
 * @param {string} params.name        — имя ребёнка
 * @param {number} params.age         — возраст
 * @param {'boy'|'girl'} params.gender
 * @param {string} [params.toys]      — любимые игрушки (свободный текст)
 * @param {string} [params.characters]— любимые персонажи/животные
 * @param {string} [params.moral]     — поучительный посыл
 * @param {string} params.genreId     — ключ из GENRES
 */
export function buildTalePrompt(params) {
  const { name, age, gender, toys, characters, moral, genreId } = params;

  const genre = GENRES[genreId] || GENRES.classic;

  const systemPrompt = `Ты — детский писатель. Твоя задача — создавать добрые, безопасные и увлекательные сказки для детей.

ПРАВИЛА БЕЗОПАСНОСТИ (строго):
- Никакого насилия, страшных образов, пугающих тем, смерти персонажей.
- Добрый юмор, тепло, уют.
- Всегда счастливая или добрая развязка.

ЯЗЫК И СТИЛЬ:
- Пиши на русском языке.
- Простой, понятный язык для ребёнка ${age} лет.
- Короткие предложения, диалоги, живые описания.
- Общий объём текста — примерно 1000 слов (5-7 минут чтения вслух).

ЖАНР:
- ${genre.instruction}

ФОРМАТ ОТВЕТА (строго):
Ответь ТОЛЬКО валидным JSON-объектом без markdown-обёрток, без пояснений до или после.
Структура:
{
  "title": "Название сказки (2-5 слов)",
  "scenes": [
    {
      "text": "Текст сцены (2-4 абзаца). Это первая часть истории — завязка, знакомство с героем.",
      "imagePrompt": "Detailed English description for illustration. Children's book style, warm pastel colors, friendly atmosphere, no scary elements. Describe the main character, setting and action of this scene."
    },
    {
      "text": "Текст следующей сцены (2-4 абзаца). Развитие сюжета, приключение, испытание.",
      "imagePrompt": "Detailed English description of this scene for illustration. Children's book style."
    }
  ]
}

Сделай от 3 до 5 сцен. Суммарный объём текста всех сцен — около 1000 слов.
В каждой сцене должна быть своя ключевая визуальная сцена для иллюстрации.
imagePrompt — на английском, 1-2 предложения, конкретный и описательный.`;

  const userPromptParts = [
    `Создай сказку со следующими параметрами:`,
    ``,
    `- Имя главного героя: ${name}`,
    `- Возраст ребёнка (целевая аудитория): ${age} лет`,
    `- Пол: ${gender === 'boy' ? 'мальчик' : 'девочка'}`,
  ];

  if (toys && toys.trim()) {
    userPromptParts.push(`- Любимые игрушки ребёнка: ${toys.trim()}`);
  }
  if (characters && characters.trim()) {
    userPromptParts.push(`- Любимые персонажи или животные: ${characters.trim()}`);
  }

  userPromptParts.push(`- Жанр: ${genre.name}`);
  userPromptParts.push(``);

  if (moral && moral.trim()) {
    userPromptParts.push(`Поучительный посыл, который нужно воплотить в сказке: ${moral.trim()}`);
  } else {
    userPromptParts.push(`Мораль: придумай добрую, понятную ребёнку мораль, связанную с темой истории.`);
  }

  userPromptParts.push(``);
  userPromptParts.push(`Помни: ответ — только JSON, без markdown.`);

  return {
    system: systemPrompt,
    user: userPromptParts.join('\n'),
  };
}
