import OpenAI from 'openai';

const baseURL = process.env.LMSTUDIO_URL || 'http://localhost:1234/v1';
const model = process.env.LMSTUDIO_MODEL || 'qwen/qwen3-4b-2507';
const maxTokens = Number(process.env.MAX_TOKENS) || 2000;

const client = new OpenAI({
  baseURL,
  apiKey: 'lm-studio',
});

/**
 * Вызывает локальную LLM через LMStudio (OpenAI-совместимый API)
 * и возвращает сырой текст ответа.
 *
 * @param {{system: string, user: string}} prompt — промпт из talePrompt.js
 * @returns {Promise<string>}
 */
export async function generate(prompt) {
  const completion = await client.chat.completions.create({
    model,
    messages: [
      { role: 'system', content: prompt.system },
      { role: 'user', content: prompt.user },
    ],
    temperature: 0.9,
    max_tokens: maxTokens,
    chat_template_kwargs: { enable_thinking: false },
  });

  const text = completion.choices?.[0]?.message?.content;
  if (!text) {
    throw new Error('LMStudio вернул пустой ответ');
  }
  return text;
}
