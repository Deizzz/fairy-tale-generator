"""Silero TTS микро-сервис для генератора сказок."""

import io
import logging
import re
from typing import Optional

import numpy as np
import soundfile as sf
import torch
from fastapi import FastAPI, HTTPException
from fastapi.responses import Response
from pydantic import BaseModel, Field

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("tts")

VOICES = ["aidar", "baya", "kseniya", "xenia", "irina", "ruslan"]

DEFAULT_VOICE = "baya"
SAMPLE_RATE = 24000
MAX_INPUT_CHARS = 30000
CHUNK_HARD_LIMIT = 900

app = FastAPI(title="Silero TTS", version="1.0.0")

_model = None


def get_model():
    """Ленивая загрузка модели Silero. Скачивается один раз через torch.hub."""
    global _model
    if _model is None:
        logger.info("Загружаю Silero TTS через torch.hub...")
        _model, _ = torch.hub.load(
            repo_or_dir="snakers4/silero-models",
            model="silero_tts",
            language="ru",
            speaker="ru_v3",
        )
        logger.info("Silero TTS загружен")
    return _model


class SynthesizeRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=MAX_INPUT_CHARS)
    voice: Optional[str] = None


def split_into_chunks(text: str, limit: int = CHUNK_HARD_LIMIT) -> list[str]:
    """Разбивает текст по границам предложений, не превышая лимит символов на чанк."""
    text = text.strip()
    if not text:
        return []

    sentences = re.split(r"(?<=[.!?…])\s+", text)
    chunks: list[str] = []
    current = ""

    for sentence in sentences:
        sentence = sentence.strip()
        if not sentence:
            continue

        if len(sentence) > limit:
            parts = re.split(r"(?<=[:,;])\s+", sentence)
            for part in parts:
                part = part.strip()
                if not part:
                    continue
                if len(part) > limit:
                    for i in range(0, len(part), limit):
                        sub = part[i : i + limit].strip()
                        if sub:
                            if current and len(current) + 1 + len(sub) > limit:
                                chunks.append(current)
                                current = sub
                            elif current:
                                current = f"{current} {sub}"
                            else:
                                current = sub
                else:
                    if current and len(current) + 1 + len(part) > limit:
                        chunks.append(current)
                        current = part
                    elif current:
                        current = f"{current} {part}"
                    else:
                        current = part
        else:
            if current and len(current) + 1 + len(sentence) > limit:
                chunks.append(current)
                current = sentence
            elif current:
                current = f"{current} {sentence}"
            else:
                current = sentence

    if current:
        chunks.append(current)

    return chunks


def synthesize_chunks(text: str, voice: str) -> np.ndarray:
    """Синтезирует текст, возвращает numpy-массив аудио."""
    model = get_model()
    chunks = split_into_chunks(text)
    if not chunks:
        raise HTTPException(status_code=400, detail="Текст пустой после нормализации")

    logger.info("Синтез: %d чанк(ов), голос=%s, длина=%d символов", len(chunks), voice, len(text))

    audio_pieces: list[torch.Tensor] = []
    for idx, chunk in enumerate(chunks, 1):
        try:
            piece = model.apply_tts(text=chunk + " ", speaker=voice, sample_rate=SAMPLE_RATE)
        except Exception as exc:
            logger.exception("Ошибка Silero на чанке %d", idx)
            raise HTTPException(status_code=500, detail=f"Silero упал на чанке {idx}: {exc}") from exc
        audio_pieces.append(piece)
        logger.info("  чанк %d/%d готов (%d символов)", idx, len(chunks), len(chunk))

    return torch.cat(audio_pieces).numpy()


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/voices")
def voices():
    return VOICES


@app.post("/synthesize")
def synthesize(req: SynthesizeRequest):
    voice = req.voice or DEFAULT_VOICE
    if voice not in VOICES:
        raise HTTPException(
            status_code=400,
            detail=f"Голос '{voice}' не найден. Доступные: {', '.join(VOICES)}",
        )

    audio = synthesize_chunks(req.text, voice)

    buf = io.BytesIO()
    sf.write(buf, audio, SAMPLE_RATE, format="WAV", subtype="PCM_16")
    buf.seek(0)

    return Response(content=buf.read(), media_type="audio/wav")


@app.on_event("startup")
def preload():
    """Прогрев модели при старте, чтобы первый запрос не ждал."""
    try:
        get_model()
    except Exception as exc:
        logger.warning("Не удалось прогреть модель при старте: %s", exc)
