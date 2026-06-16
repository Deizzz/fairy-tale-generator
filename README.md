# 📖 Сказочник — генератор детских сказок

Локальный веб-сервис, который генерирует добрые детские сказки на 5-7 минут с помощью локальной LLM (через **LMStudio**). Полностью бесплатно и приватно — никакие данные не уходят в интернет.

## ✨ Возможности

- 📝 **Параметры ребёнка**: имя, возраст, пол, любимые игрушки, любимые персонажи, мораль, цвет/тип волос, цвет глаз, особенности внешности, любимый цвет
- 💾 Параметры ребёнка сохраняются в браузере (`localStorage`, ключ `fairy-child-params`) — не нужно вводить заново
- 🎭 **6 жанров**: классическая, приключение, обучающая, про животных, фантастика, детектив
- ⚡ **Сначала сценарий** — короткий план 4-5 сцен появляется через ~10-20 сек, не нужно ждать всю сказку
- 🎬 **Параллельная генерация** — текст, картинка и озвучка каждой сцены генерируются автоматически по мере готовности сценария (concurrency=2)
- 🔊 **Озвучка каждой сцены отдельно** — у каждой сцены свой плеер; генерируется автоматически (Silero TTS, sidecar)
- 🖼️ **Иллюстрации каждой сцены** — локальная генерация через [LocalAI](https://localai.io/) + SDXL (sidecar); кнопки «Перерисовать» / «Переозвучить» под сценой
- 💾 **История** сказок хранится локально в браузере (`localStorage`); картинки и аудио перегенерируются при открытии
- 📋 Копирование и скачивание `.txt`

## 🏗 Архитектура

```
React (Vite, :5173)  ───HTTP──▶  Express (Node, :3001)  ───HTTP──▶  LMStudio (Qwen2.5-7B-Instruct, :1234)
      │                                  │                          (на хосте)
      │                                  ├──HTTP──▶ Silero TTS (FastAPI, :8020)  → audio/wav
      │                                  └──HTTP──▶ LocalAI image-gen (:8080)    → image/png
      │                                              (SDXL / FLUX, GPU)
      └── localStorage                   ├── /api/scenario    ✅ {title, scenes:[{description, imagePromptHint}]}
          (история сказок)                ├── /api/scene-text  ✅ {text, imagePrompt}  — для одной сцены
                                          ├── /api/tts         ✅ audio/wav
                                          └── /api/image       ✅ image/png (base64)
```

### Поток генерации

1. **Сценарий** (`POST /api/scenario`) — LLM отдаёт короткий план 4-5 сцен с описаниями и imagePromptHint. ~10-20 сек.
2. **Текст сцены** (`POST /api/scene-text`) — для каждой сцены LLM пишет полный текст (2-4 абзаца) и детальный imagePrompt.
3. **Иллюстрация + озвучка** — параллельно для каждой готовой сцены:
   - `POST /api/image` → data-URL PNG
   - `POST /api/tts` → Blob WAV
4. На каждой сцене — свой `<audio controls>` плеер.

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
LMSTUDIO_MODEL=qwen3.5-9b MAX_TOKENS=2000 \
IMAGE_MODEL=stablediffusion IMAGE_SIZE=1024x1024 \
docker compose up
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
LMSTUDIO_MODEL=qwen/qwen3-4b-2507        # модель для генерации текста
MAX_TOKENS=5000                          # лимит токенов в ответе (по умолчанию)
TTS_URL=http://tts:8020                  # URL Silero TTS (docker-compose)
TTS_VOICE=baya                           # голос Silero
IMAGE_GEN_URL=http://image-gen:8080/v1   # URL LocalAI (docker-compose)
IMAGE_MODEL=stablediffusion              # модель в LocalAI
IMAGE_SIZE=512x512                       # размер иллюстраций (по умолчанию)
```

Лимиты токенов для конкретных промптов захардкожены в `prompts/scenarioPrompt.js` (800) и `prompts/scenePrompt.js` (1500).

## 📁 Структура проекта

```
fairy-tale-generator/
├── docker-compose.yml          # Оркестрация backend + frontend + tts + image-gen
├── package.json                # корневой — concurrently для npm-варианта
├── README.md
├── backend/
│   ├── Dockerfile              # node:22-alpine, dev mode с --watch
│   ├── server.js               # Express + CORS
│   ├── routes/
│   │   ├── scenario.js         # POST /api/scenario  → { title, scenes: [...] }
│   │   ├── scene.js            # POST /api/scene-text → { text, imagePrompt }
│   │   ├── tts.js              # POST /api/tts → audio/wav
│   │   └── image.js            # POST /api/image → { images: dataURL[] }
│   ├── prompts/
│   │   ├── childParams.js      # общие словари (волосы, глаза, цвета, жанры)
│   │   ├── scenarioPrompt.js   # билдер промпта для сценария
│   │   └── scenePrompt.js      # билдер промпта для одной сцены
│   ├── services/ai/
│   │   ├── index.js            # Фасад: ai.chat / ai.tts / ai.image
│   │   ├── chatService.js      # генерация текста через LMStudio (с maxTokens)
│   │   ├── ttsService.js       # синтез речи через sidecar Silero TTS
│   │   └── imageService.js     # генерация изображений через LocalAI (OpenAI SDK)
│   └── utils/jsonParser.js     # extractJson + parseScenario/parseScene
├── tts/                          # Silero TTS sidecar (FastAPI, Python)
│   ├── server.py
│   ├── Dockerfile
│   └── requirements.txt
├── image-gen/                    # LocalAI sidecar (готовый образ Docker Hub)
│   └── config.yaml             # Модель (SDXL) + параметры генерации
└── frontend/
    ├── Dockerfile              # node:22-alpine, Vite dev с HMR
    ├── vite.config.js          # Прокси /api → backend (env-driven)
    ├── src/
    │   ├── App.jsx             # Оркестратор: pipeline + history + overrides
    │   ├── components/
    │   │   ├── ChildForm.jsx
    │   │   ├── GenreModal.jsx
    │   │   ├── TaleDisplay.jsx        # без глобального TTS — только текст+сцены
    │   │   ├── SceneBlock.jsx        # описание + статус + текст + иллюстрация + audio-плеер
    │   │   ├── HistorySidebar.jsx
    │   │   ├── Loader.jsx            # показывает «Сцен готово: N / M»
    │   │   └── ComingSoonButton.jsx
    │   ├── hooks/
    │   │   ├── useLocalStorage.js
    │   │   └── useTalePipeline.js    # scenario → параллельная генерация сцен (concurrency=2)
    │   └── api/
    │       ├── client.js             # api.generateScenario / generateSceneText / tts / image
    │       └── genres.js
    └── public/favicon.svg
```

## 🔮 План развития

| Фича | Статус | Как работает |
|------|--------|--------------|
| Сценарий (план) | ✅ | LMStudio → `POST /api/scenario` (~10-20 сек) |
| Генерация текста сцен | ✅ | LMStudio → `POST /api/scene-text` (параллельно, concurrency=2) |
| История в браузере | ✅ | localStorage (текст + сценарий; медиа регенерируется) |
| Копировать / скачать | ✅ | Clipboard API + Blob |
| **Озвучка по сценам** | ✅ | Sidecar Silero TTS → `<audio>` под каждой сценой |
| **Иллюстрации по сценам** | ✅ | Sidecar LocalAI + SDXL → `<img>` под каждой сценой |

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

Иллюстрации работают через **отдельный сервис LocalAI** (`image-gen/`), который поднимается автоматически вместе с backend в docker-compose.

**Архитектура:**

```
SceneBlock (React) → POST /api/image (Express) → POST /v1/images/generations (LocalAI) → SDXL → PNG
                                                                                       (GPU)
```

**1. Docker Compose (рекомендуется):** всё поднимется само после `docker compose up --build` при условии, что Docker видит вашу NVIDIA GPU. Сервис `image-gen`:
- Использует готовый образ `localai/localai:latest-gpu-nvidia-cuda-12`
- Применяет конфиг `./image-gen/config.yaml` (модель, шаги, размер)
- Скачивает модель SDXL (~6.5 ГБ) при первом старте в volume `image-gen-models`
- Healthcheck `start_period: 180s` — первая загрузка занимает несколько минут

**Проверка GPU из Docker:**
```bash
docker run --rm --gpus all nvidia/cuda:12.0.0-base-ubuntu22.04 nvidia-smi
```
Если команда не работает — установите [NVIDIA Container Toolkit](https://docs.nvidia.com/datacenter/cloud-native/container-toolkit/install-guide.html) (Linux) или убедитесь, что Docker Desktop имеет доступ к GPU (Windows: Settings → Resources → WSL Integration / GPU).

**2. Локальный запуск без Docker:**

Запустите LocalAI отдельно ([инструкция](https://localai.io/basics/getting_started/)):
```bash
# Вариант A: бинарник
curl -Lo local-ai "https://github.com/mudler/LocalAI/releases/latest/download/local-ai-linux-amd64"
chmod +x local-ai
./local-ai # слушает :8080

# Вариант B: docker run
docker run -ti --name local-ai -p 8080:8080 \
  -v $PWD/image-gen/config.yaml:/etc/localai/config.yaml \
  -v $PWD/localai-models:/build/models \
  localai/localai:latest-gpu-nvidia-cuda-12
```

Backend по умолчанию ходит на `http://localhost:8080/v1` (см. `IMAGE_GEN_URL` в `.env`).

#### Переменные окружения для иллюстраций (`backend/.env`)

```env
IMAGE_GEN_URL=http://image-gen:8080/v1   # в docker-compose; локально — http://localhost:8080/v1
IMAGE_MODEL=stablediffusion              # имя модели в image-gen/config.yaml
IMAGE_SIZE=1024x1024                     # 512x512 | 768x768 | 1024x1024 | 1024x576 | 576x1024
```

#### Выбор модели в `image-gen/config.yaml`

По умолчанию используется **SDXL base** — универсальная модель, ~6.5 ГБ VRAM, подходит для 8+ ГБ GPU. Для замены отредактируйте файл:

```yaml
- name: stablediffusion
  backend: stablediffusion
  parameters:
    model: stabilityai/stable-diffusion-xl-base-1.0  # ← сюда
    img_size: 1024
    steps: 25
    guidance_scale: 7.5
```

**Альтернативы:**
- `stabilityai/sdxl-turbo` — в 4 шага, но качество ниже (подходит для слабых GPU)
- `stabilityai/stable-diffusion-xl-base-1.0` — **по умолчанию**
- Для FLUX нужна GGUF-сборка (`black-forest-labs/FLUX.1-schnell-gguf`) и свежая версия LocalAI

После смены модели:
```bash
docker compose restart image-gen
```

#### Что под капотом

- `image-gen/config.yaml` — декларативная конфигурация модели и параметров генерации
- `backend/services/ai/imageService.js` — обращение к LocalAI через официальный OpenAI SDK (`client.images.generate`) с добавлением стилевого суффикса для сказочного/акварельного вида
- `backend/routes/image.js` — валидация (`size`, `n`, длина промпта) и отдача data-URL фронту
- `frontend/src/components/SceneBlock.jsx` — кнопка «🖼️ Создать иллюстрацию» под каждой сценой, состояния `idle / loading / done / error`, ленивая подгрузка `<img loading="lazy">`

**Стилевой суффикс** автоматически добавляется в `imageService.js → buildPrompt`:
```
watercolor, soft pastel colors, gentle lighting, magical,
storybook art, friendly characters, whimsical, high quality
```
**Negative prompt** (тоже автоматически): `blurry, low quality, distorted, ugly, deformed, scary, violent, dark, horror, nsfw, text, watermark, signature`.

#### Производительность (RTX 3070 / 8 ГБ)

| Модель | Шаги | Время/картинка | VRAM |
|---|---|---|---|
| SDXL turbo | 4 | 3–5 сек | ~5 ГБ |
| SDXL base | 25 | 8–12 сек | ~6.5 ГБ |

На сказку из 5 сцен: **40–60 секунд** суммарно при последовательной генерации.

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

**Иллюстрации не генерируются / ошибка «Не удалось подключиться к сервису иллюстраций»**
- `docker compose ps` — контейнер `fairy-image-gen` должен быть `healthy`. Если `starting`/`unhealthy` дольше 3 минут — смотрите `docker compose logs image-gen`.
- Проверьте, что LocalAI ответил: `docker compose exec image-gen curl http://localhost:8080/readyz` → `OK`.
- Скачана ли модель: `docker compose exec image-gen ls /build/models` — должна быть папка с весами SDXL (~6.5 ГБ).
- Нет GPU в контейнере: `docker compose exec image-gen nvidia-smi` — должна показать вашу карту. Если команда не найдена или нет устройств, установите [NVIDIA Container Toolkit](https://docs.nvidia.com/datacenter/cloud-native/container-toolkit/install-guide.html).
- Проверьте `IMAGE_GEN_URL` в `backend/.env`: в Docker это `http://image-gen:8080/v1`, локально — `http://localhost:8080/v1`.
- Для локального запуска без Docker: убедитесь, что LocalAI запущен на `:8080`. Проверка: `curl http://localhost:8080/v1/models` → JSON со списком моделей.

**Иллюстрация «приходит» как чёрный квадрат / очень тёмная**
- Это типичная проблема SDXL на старте при «холодной» GPU. Подождите ~30 секунд после первого запуска и попробуйте снова.
- Если повторяется — уменьшите `img_size` до `768x768` в `image-gen/config.yaml`.

**Иллюстрация не соответствует стилю (слишком реалистичная / мрачная)**
- Стилевой суффикс добавляется автоматически в `imageService.js → buildPrompt`. Если нужно изменить стиль (например, на «мультяшный Pixar-style»), отредактируйте константы `STYLE_SUFFIX` и `STYLE_NEGATIVE` в этом файле.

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
