/**
 * Список жанров — должен совпадать с backend/prompts/talePrompt.js
 */
export const GENRES = [
  {
    id: 'classic',
    name: 'Классическая сказка',
    emoji: '🏰',
    description: 'Добрая сказка с волшебством',
  },
  {
    id: 'adventure',
    name: 'Приключение',
    emoji: '🗺️',
    description: 'Путешествие и поиск сокровищ',
  },
  {
    id: 'educational',
    name: 'Обучающая',
    emoji: '📚',
    description: 'С интересными фактами о мире',
  },
  {
    id: 'animals',
    name: 'Про животных',
    emoji: '🐾',
    description: 'Герои — говорящие зверята',
  },
  {
    id: 'fantasy',
    name: 'Фантастика',
    emoji: '🌌',
    description: 'Космос, роботы, другие миры',
  },
  {
    id: 'detective',
    name: 'Детектив',
    emoji: '🕵️',
    description: 'Расследование загадки',
  },
];

export function getGenre(id) {
  return GENRES.find((g) => g.id === id);
}
