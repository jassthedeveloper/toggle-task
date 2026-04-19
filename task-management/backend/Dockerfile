FROM node:20-alpine

WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm ci --omit=dev

COPY src ./src

EXPOSE 5000

CMD ["sh","-c","node src/config/migrate.js && node src/index.js"]

FROM node:20-alpine

WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm ci --omit=dev

COPY src ./src

EXPOSE 5000

CMD ["sh","-c","node src/config/migrate.js && node src/index.js"]

