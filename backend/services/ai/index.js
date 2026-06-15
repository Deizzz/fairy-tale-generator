import * as chatService from './chatService.js';
import * as ttsService from './ttsService.js';
import * as imageService from './imageService.js';

/**
 * Единая точка входа для AI-возможностей.
 * Когда будем реализовывать TTS / изображения — меняются только
 * соответствующие сервисы, маршруты остаются стабильными.
 */
export const ai = {
  chat: chatService.generate,
  tts: ttsService.synthesize,
  image: imageService.generate,
};

export { NotImplementedError } from './ttsService.js';
