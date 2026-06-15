import { NotImplementedError } from './ttsService.js';

/**
 * Заглушка для генерации изображений через LMStudio.
 *
 * План реализации:
 * - LMStudio поддерживает OpenAI-совместимый endpoint /v1/images/generations
 * - Подходящие модели: Stable Diffusion XL, FLUX.1-schnell GGUF и др.
 * - Запрос: { model, prompt, size, n } → { data: [{ url | b64_json }] }
 * - На вход: imagePrompt из сцены сказки (уже на английском)
 * - Возвращаем клиенту URL (если LMStudio отдаёт URL) или base64
 * - На фронте: <img src={url} alt={...} />
 *
 * Альтернатива: использовать отдельный движок (Fooocus/AUTOMATIC1111) через
 * их API, если LMStudio не справляется с SD/FLUX моделями.
 */

export async function generate(_prompt, _opts = {}) {
  throw new NotImplementedError('Image generation (иллюстрации)');
}
