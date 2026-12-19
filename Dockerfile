# Amigo: a small image that runs the Slack bot (Socket Mode, so no ports are exposed).
FROM node:20-slim
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY src ./src
COPY assets ./assets
COPY config.json ./
RUN mkdir -p /app/data && chown -R node:node /app
ENV NODE_ENV=production AMIGO_DATA_DIR=/app/data
EXPOSE 3000
USER node
CMD ["node", "src/app.js"]
