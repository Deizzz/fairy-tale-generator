FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

ENV PORT=3001
ENV LMSTUDIO_URL=http://host.docker.internal:1234/v1
ENV LMSTUDIO_MODEL=qwen/qwen3-4b-2507
ENV MAX_TOKENS=2000
ENV TTS_URL=http://tts:8020
ENV TTS_VOICE=baya

EXPOSE 3001

CMD ["npm", "run", "dev"]
