# 📖 Сказочник — генератор детских сказок

Локальный веб-сервис, который генерирует добрые детские сказки на 5-7 минут с помощью локальной LLM (через **LMStudio**). Полностью бесплатно и приватно — никакие данные не уходят в интернет.

## ✨ Возможности

- 📝 **Параметры ребёнка**: имя, возраст, пол, любимые игрушки, любимые персонажи, мораль
- 🎭 **6 жанров**: классическая, приключение, обучающая, про животных, фантастика, детектив
- 📚 **Структурированный вывод**: 3-5 сцен с разделёнными `text` и `imagePrompt`
- 💾 **История** сказок хранится локально в браузере (`localStorage`)
- 📋 Копирование и скачивание `.txt`
- 🔊 **Озвучка**: локальная TTS через Silero (sidecar-сервис), одна кнопка «Озвучить сказку целиком»
- 🔜 Запланировано: генерация иллюстраций через LMStudio

## 🏗 Архитектура

```
React (Vite, :5173)  ───HTTP──▶  Express (Node, :3001)  ───HTTP──▶  LMStudio (Qwen3.5-9B, :1234)
      │                                  │
      │                                  └──HTTP──▶ Silero TTS (FastAPI, :8020)  → audio/wav
      └── localStorage                   ├── /api/generate  ✅
         (история сказок)                ├── /api/tts       ✅ audio/wav
                                         └── /api/image     🔜 501
```

## 🚀 Запуск

### Предварительно: LMStudio

1. Установите [LMStudio](https://lmstudio.ai/)
2. Загрузите **не-reasoning модель**, которая хорошо работает с русским языком. **Избегайте reasoning-моделей** (Qwen3+, DeepSeek-R1) — они тратят все токены на «размышления» и не успевают генерировать сказку:
   - ✅ **Рекомендуются**: `Qwen2.5-7B-Instruct`, `Mistral-7B-Instruct-v0.3`, `Llama-3.1-8B-Instruct`, `Gemma-2-9B-Instruct`
   - ❌ Не подходят: `Qwen3.5-9B`, `DeepSeek-R1-Distill-Llama-8B` (reasoning)
3. Запустите **Local Server** (вкладка «Developer» → «Start Server»):
   - Порт: **1234**
   - **Включите CORS** (Cross-Origin Resource Sharing) — иначе браузер не сможет обращаться
4. Убедитесь, что сервер запущен — `http://localhost:1234/v1/models` должен вернуть JSON

> **Если у вас уже стоит Qwen3.5 / DeepSeek-R1**: при загрузке модели в LMStudio в настройках модели (`Right Sidebar → Prompt Format` или `Model Settings`) найдите опцию **Enable Thinking** / **Reasoning Effort** и поставьте **Off**. После этого перезагрузите модель. Без этого сказка не сгенерируется — модель потратит все токены на внутренний «thinking».

---

### Вариант A: Docker Compose (рекомендуется)

Самый простой способ — всё (backend + frontend) поднимается одной командой.

**Требования:** [Docker Desktop](https://www.docker.com/products/docker-desktop/) (Windows / macOS / Linux).

```bash
docker compose up --build
```

После запуска:
- Frontend: <http://localhost:5173>
- Backend:  <http://localhost:3001>
- Health:   <http://localhost:3001/api/health>

**Полезные команды:**

```bash
# Запустить в фоне
docker compose up -d --build

# Посмотреть логи
docker compose logs -f

# Логи только backend
docker compose logs -f backend

# Перезапустить только backend (после изменения промпта, например)
docker compose restart backend

# Остановить
docker compose down

# Остановить и удалить volumes (node_modules и пр.)
docker compose down -v
```

**Как backend в Docker видит LMStudio на хосте:**

В `docker-compose.yml` у backend указано:
```yaml
extra_hosts:
  - "host.docker.internal:host-gateway"
```
Это работает на Docker Desktop (Win/Mac) и на Docker Engine ≥ 20.10 (Linux). LMStudio слушает на хосте `localhost:1234`, из контейнера это `host.docker.internal:1234`.

**TTS-сервис:** поднимается как отдельный контейнер `tts` в compose-сети, backend обращается к нему по имени `http://tts:8020`. Модель Silero (~50 МБ) скачивается автоматически при первом старте.

Если у вас **Linux со старым Docker** и `host-gateway` не работает, замените `extra_hosts` на:
```yaml
environment:
  - LMSTUDIO_URL=http://172.17.0.1:1234/v1
```
(это IP шлюза дефолтной Docker-сети `bridge`).

**Переменные окружения (опционально):**

Можно переопределить при запуске:

```bash
LMSTUDIO_MODEL=qwen3.5-9b MAX_TOKENS=2000 docker compose up
```

---

### Вариант B: Локальный запуск (Node.js)

Если не хочется возиться с Docker.

**Требования:** Node.js 18+ (рекомендуется 22).

```bash
# Из корня проекта — установить зависимости во всех подпроектах
npm install
npm --prefix backend install
npm --prefix frontend install

# Запустить backend и frontend параллельно одной командой
npm run dev
```

Или по отдельности:

```bash
# Терминал 1
cd backend
cp .env.example .env       # при необходимости отредактируйте
npm install
npm run dev                # http://localhost:3001

# Терминал 2
cd frontend
npm install
npm run dev                # http://localhost:5173
```

Откройте <http://localhost:5173> в браузере.

## ⚙️ Конфигурация (`backend/.env`)

```env
LMSTUDIO_URL=http://localhost:1234/v1   # URL локального сервера LMStudio
PORT=3001                                # порт backend
LMSTUDIO_MODEL=qwen3.5-9b                # модель для генерации текста
MAX_TOKENS=2000                          # лимит токенов в ответе
TTS_URL=http://tts:8020                  # URL Silero TTS (docker-compose)
TTS_VOICE=baya                           # голос Silero
```

## 📁 Структура проекта

```
fairy-tale-generator/
├── docker-compose.yml          # Оркестрация backend + frontend
├── package.json                # корневой — concurrently для npm-варианта
├── README.md
├── backend/
│   ├── Dockerfile              # node:22-alpine, dev mode с --watch
│   ├── server.js               # Express + CORS
│   ├── routes/
│   │   ├── generate.js         # POST /api/generate
│   │   ├── tts.js              # POST /api/tts → audio/wav
│   │   └── image.js            # POST /api/image (заглушка → 501)
│   ├── services/ai/
│   │   ├── index.js            # Фасад: ai.chat / ai.tts / ai.image
│   │   ├── chatService.js      # ✅ генерация текста через LMStudio
│   │   ├── ttsService.js       # ✅ синтез речи через sidecar Silero TTS
│   │   └── imageService.js     # 🔜 заглушка
│   └── utils/jsonParser.js     # Защитный парсинг JSON от LLM
└── tts/                          # Silero TTS sidecar (FastAPI, Python)
    ├── server.py
    ├── Dockerfile
    └── requirements.txt
└── frontend/
    ├── Dockerfile              # node:22-alpine, Vite dev с HMR
    ├── vite.config.js          # Прокси /api → backend (env-driven)
    ├── src/
    │   ├── App.jsx
    │   ├── components/
    │   │   ├── ChildForm.jsx
    │   │   ├── GenreModal.jsx
    │   │   ├── TaleDisplay.jsx
    │   │   ├── SceneBlock.jsx
    │   │   ├── HistorySidebar.jsx
    │   │   ├── Loader.jsx
    │   │   └── ComingSoonButton.jsx
    │   ├── hooks/
    │   │   ├── useLocalStorage.js
    │   │   └── useTaleGenerator.js
    │   └── api/
    │       ├── client.js
    │       └── genres.js
    └── public/favicon.svg
```

## 🔮 План развития

| Фича | Статус | Как работает |
|------|--------|--------------|
| Генерация текста | ✅ | LMStudio OpenAI API → `chat.completions` |
| История в браузере | ✅ | localStorage |
| Копировать / скачать | ✅ | Clipboard API + Blob |
| **Озвучка** | ✅ | Sidecar Silero TTS (FastAPI, WAV) → `<audio>` |
| **Иллюстрации** | 🔜 | LMStudio `/v1/images/generations` (SD XL, FLUX) |

### Как подключить озвучку

Озвучка работает через **отдельный Python-микросервис** (`tts/`), который поднимается автоматически вместе с backend в docker-compose. Никаких внешних сервисов или LMStudio для TTS не требуется.

1. **Docker Compose (рекомендуется):** озвучка заработает сама после `docker compose up --build`. Сервис `tts` соберётся из `./tts`, скачает модель Silero (~50 МБ) при первом старте и будет принимать запросы от backend.
2. **Локальный запуск без Docker:** запустите TTS-сервис вручную:
   ```bash
   cd tts
   python -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\activate
   pip install -r requirements.txt
   python server.py                                    # uvicorn стартует на :8020
   ```
   Backend по умолчанию ходит на `http://localhost:8020` (см. `TTS_URL` в `.env`).

#### Переменные окружения для озвучки (`backend/.env`)

```env
TTS_URL=http://tts:8020     # в docker-compose; для локального запуска — http://localhost:8020
TTS_VOICE=baya              # голос: aidar, baya, kseniya, xenia, irina, ruslan
```

#### Доступные голоса Silero

| Голос | Описание |
|---|---|
| `aidar`   | Мужской, спокойный — классический «сказочник» |
| `baya`    | Женский, мягкий — **используется по умолчанию** |
| `kseniya` | Женский, яркий |
| `xenia`   | Женский, нейтральный |
| `irina`   | Женский, тёплый |
| `ruslan`  | Мужской, басовитый |

> ✅ **Преимущество Silero перед Kokoro/XTTS**: нативный русский, ~50 МБ, работает на CPU без GPU, без сюрпризов с загрузкой модели.

#### Что под капотом

- `tts/server.py` — FastAPI с эндпоинтами `/health`, `/voices`, `POST /synthesize`
- Длинный текст (>900 символов) автоматически разбивается по предложениям и склеивается обратно в один WAV
- Формат ответа: **WAV 24 кГц mono 16-bit** (играется в браузере нативно)
- На сказку ~7 000 символов синтез занимает ~30–90 сек на CPU
- Первый запуск контейнера `tts` — скачивание модели через `torch.hub`, ~30 сек (учтено в healthcheck через `start_period: 30s`)

### Как подключить иллюстрации

1. Загрузите в LMStudio модель SD/FLUX (например, `FLUX.1-schnell-gguf`)
2. В `backend/services/ai/imageService.js` реализуйте `generate()` через `client.images.generate(...)`
3. В роуте `routes/image.js` возвращайте base64 или URL
4. Во фронте в `SceneBlock.jsx` замените `SceneImage`-плейсхолдер на реальный `<img src={url} alt="..." />`

## 🐛 Возможные проблемы

**Backend не подключается к LMStudio**
- Убедитесь, что LMStudio запущен и порт 1234 свободен
- Проверьте, что CORS включён в настройках сервера LMStudio
- Проверьте `LMSTUDIO_URL`:
  - При **локальном запуске**: `http://localhost:1234/v1`
  - При **запуске в Docker**: `http://host.docker.internal:1234/v1` (должно работать из коробки)

**Docker: backend не видит LMStudio (`Connection error`)**
- Убедитесь, что LMStudio запущен ДО старта контейнеров
- На Linux без `host-gateway` (Docker < 20.10) используйте IP шлюза: `LMSTUDIO_URL=http://172.17.0.1:1234/v1`
- Проверьте, что LMStudio слушает на `0.0.0.0:1234`, а не только `127.0.0.1:1234`

**Озвучка не работает / backend не видит TTS**
- В docker-compose всё поднимается само — проверьте `docker compose ps` (должен быть контейнер `fairy-tts` со статусом `healthy`).
- Если `unhealthy` дольше минуты — посмотрите `docker compose logs tts`: возможно, не скачалась модель Silero (проверьте интернет).
- Для локального запуска без Docker: убедитесь, что `python tts/server.py` запущен и слушает `:8020`. Проверка: `curl http://localhost:8020/health` → `{"status":"ok"}`.
- Проверьте `TTS_URL` в `backend/.env`: в Docker это `http://tts:8020`, локально — `http://localhost:8020`.

**Docker: изменения в коде не подхватываются**
- Тома `./backend:/app` и `./frontend:/app` монтируют исходники
- Backend использует `node --watch` — перезапуск автоматический
- Frontend Vite имеет HMR
- Если HMR не работает на Windows, добавьте в `docker-compose.yml` для сервиса `frontend`:
  ```yaml
  environment:
    - VITE_WATCH_POLLING=true
  ```

**LLM возвращает "Не удалось распарсить JSON" / "пустой ответ"**

Это типичная проблема **reasoning-моделей** (Qwen3 / Qwen3.5, DeepSeek-R1) — модель тратит все токены на внутренние рассуждения и не успевает сгенерировать сам ответ. Проверяется так:

```bash
curl -s -X POST http://localhost:1234/v1/chat/completions \
  -H "Content-Type: application/json" \
  -d '{"model":"qwen3.5-9b","messages":[{"role":"user","content":"Скажи привет"}],"max_tokens":100}' \
  | grep -o '"reasoning_tokens":[0-9]*'
```

Если `reasoning_tokens` близко к `max_tokens` — модель «думает» вместо того, чтобы отвечать.

**Решения (выберите одно):**

1. **Лучшее**: замените модель на non-reasoning instruct-модель:
   - `Qwen2.5-7B-Instruct` (отлично для русского)
   - `Mistral-7B-Instruct-v0.3`
   - `Llama-3.1-8B-Instruct`
2. **Быстрый фикс в LMStudio**: при загрузке модели в `Right Sidebar → Prompt Format` найдите **Enable Thinking** и выключите, затем **перезагрузите модель**
3. **В коде**: `chat_template_kwargs: { enable_thinking: false }` уже передаётся автоматически (`backend/services/ai/chatService.js:21`) — для Qwen3 это работает, для Qwen3.5 / DeepSeek-R1 может игнорироваться
4. **Увеличьте `MAX_TOKENS`** в `.env` (по умолчанию 3000). Для reasoning-моделей может потребоваться 5000+

**LLM возвращает невалидный JSON**
- Уже обработано в `backend/utils/jsonParser.js` — есть fallback (3 стратегии: прямой JSON, ```json``` fences, поиск {...} в тексте)
- Если LLM регулярно ломает схему, попробуйте другую модель или упростите системный промпт

**Долгая генерация (более 2 минут)**
- Это нормально для 9B модели на CPU
- Для ускорения можно использовать GPU-ускорение в LMStudio
- В Docker GPU LMStudio обычно недоступна — для ускорения запускайте LMStudio и backend на хосте (вариант B)

## 📝 Лицензия

MIT
