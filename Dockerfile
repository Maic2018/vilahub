# Imagem da Mundalera para a Fly.io (ver fly.toml e "Publicar" no README).
FROM node:22-slim AS build
WORKDIR /app
# O Prisma precisa do OpenSSL.
RUN apt-get update -y && apt-get install -y openssl && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npx prisma generate && npm run build

FROM node:22-slim
WORKDIR /app
RUN apt-get update -y && apt-get install -y openssl && rm -rf /var/lib/apt/lists/*
ENV NODE_ENV=production
# shortcut: leva o node_modules inteiro (inclui o CLI do Prisma para o migrate deploy); dá para enxugar depois.
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/build ./build
COPY --from=build /app/package.json ./
COPY --from=build /app/prisma ./prisma
COPY docker-start.sh ./
EXPOSE 3000
CMD ["sh", "docker-start.sh"]
