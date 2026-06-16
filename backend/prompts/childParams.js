/**
 * Общие словари переводов для обоих промптов (scenario + scene),
 * чтобы при изменении палитры/свойств не приходилось править в двух местах.
 */

export const HAIR_COLOR_LABELS = {
  blond: 'блонд',
  brown: 'русые',
  chestnut: 'каштановые',
  red: 'рыжие',
  black: 'чёрные',
  white: 'белые',
  gray: 'седые',
};

export const HAIR_TYPE_LABELS = {
  straight: 'прямые',
  curly: 'кудрявые',
  wavy: 'волнистые',
};

export const EYE_COLOR_LABELS = {
  blue: 'голубые',
  'dark-blue': 'синие',
  gray: 'серые',
  green: 'зелёные',
  brown: 'карие',
  black: 'чёрные',
};

export const FAVORITE_COLOR_LABELS = {
  red: 'красный',
  orange: 'оранжевый',
  yellow: 'жёлтый',
  green: 'зелёный',
  'light-blue': 'голубой',
  blue: 'синий',
  purple: 'фиолетовый',
  pink: 'розовый',
  white: 'белый',
  black: 'чёрный',
};

/**
 * Жанры сказок: id → отображаемое имя + инструкция для промпта.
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
 * Собирает блок «параметры ребёнка» для пользовательского промпта.
 * Используется и в scenario, и в scene.
 *
 * @param {{
 *   name: string,
 *   age: number,
 *   gender: 'boy'|'girl',
 *   toys?: string,
 *   characters?: string,
 *   moral?: string,
 *   hairColor?: string,
 *   hairType?: string,
 *   eyeColor?: string,
 *   features?: string,
 *   favoriteColor?: string,
 * }} params
 * @returns {string} многострочный блок для user-промпта
 */
export function buildChildParamsBlock(params) {
  const {
    name, age, gender,
    toys, characters, moral,
    hairColor, hairType, eyeColor, features, favoriteColor,
  } = params;

  const parts = [
    `Создай историю со следующими параметрами:`,
    ``,
    `- Имя главного героя: ${name}`,
    `- Возраст ребёнка (целевая аудитория): ${age} лет`,
    `- Пол: ${gender === 'boy' ? 'мальчик' : 'девочка'}`,
  ];

  const appearanceParts = [];
  if (hairColor && HAIR_COLOR_LABELS[hairColor]) {
    appearanceParts.push(`Цвет волос: ${HAIR_COLOR_LABELS[hairColor]}`);
  } else if (hairColor && hairColor.trim()) {
    appearanceParts.push(`Цвет волос: ${hairColor.trim()}`);
  }
  if (hairType && HAIR_TYPE_LABELS[hairType]) {
    appearanceParts.push(`Тип волос: ${HAIR_TYPE_LABELS[hairType]}`);
  } else if (hairType && hairType.trim()) {
    appearanceParts.push(`Тип волос: ${hairType.trim()}`);
  }
  if (eyeColor && EYE_COLOR_LABELS[eyeColor]) {
    appearanceParts.push(`Цвет глаз: ${EYE_COLOR_LABELS[eyeColor]}`);
  } else if (eyeColor && eyeColor.trim()) {
    appearanceParts.push(`Цвет глаз: ${eyeColor.trim()}`);
  }
  if (features && features.trim()) {
    appearanceParts.push(`Особенности внешности: ${features.trim()}`);
  }
  if (favoriteColor && FAVORITE_COLOR_LABELS[favoriteColor]) {
    appearanceParts.push(`Любимый цвет ребёнка: ${FAVORITE_COLOR_LABELS[favoriteColor]}`);
  } else if (favoriteColor && favoriteColor.trim()) {
    appearanceParts.push(`Любимый цвет ребёнка: ${favoriteColor.trim()}`);
  }

  if (appearanceParts.length) {
    parts.push(``, `Внешность героя (опиши в сказке при первом появлении):`);
    appearanceParts.forEach((p) => parts.push(`- ${p}`));
  }

  if (toys && toys.trim()) {
    parts.push(`- Любимые игрушки ребёнка: ${toys.trim()}`);
  }
  if (characters && characters.trim()) {
    parts.push(`- Любимые персонажи или животные: ${characters.trim()}`);
  }

  if (moral && moral.trim()) {
    parts.push(``, `Поучительный посыл, который нужно воплотить в истории: ${moral.trim()}`);
  } else {
    parts.push(``, `Мораль: придумай добрую, понятную ребёнку мораль, связанную с темой истории.`);
  }

  return parts.join('\n');
}
