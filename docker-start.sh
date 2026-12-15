#!/bin/sh
set -e
# Primeiro deploy: o volume está vazio, então começa com o banco que já vem na imagem
# (pontos do OSM e eventos pesquisados). Nos deploys seguintes o banco do volume é mantido.
DB_FILE="${DATABASE_URL#file:}"
if [ ! -f "$DB_FILE" ]; then
	mkdir -p "$(dirname "$DB_FILE")"
	cp prisma/dev.db "$DB_FILE"
fi
npx prisma migrate deploy
exec node build
