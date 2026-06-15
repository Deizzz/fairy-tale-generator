FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

ENV VITE_HOST=0.0.0.0
ENV BACKEND_URL=http://backend:3001

EXPOSE 5173

CMD ["npm", "run", "dev"]
