# Features para depois

O MVP atual faz só uma coisa: **mostra no mapa as lojas e os pontos da região**
(lojas, lazer, pontos de encontro e serviços), com filtro por categoria e popup
com WhatsApp e "Como chegar".

Tudo abaixo existia no escopo original da Mundalera, antes chamada VilaHub, HubCity e Mundarela (ou como esboço no código), e
ficou de fora para manter o início simples. Ordem sugerida de retomada.

## 1. Cadastro de pontos pelo app
- Clicar no mapa → formulário para criar um ponto (nome, categoria, descrição, endereço, WhatsApp).
- Editar / desativar ponto.
- Moderação antes de publicar (depende de contas de usuário).
- Hoje: o público sugere pelo botão "Sugerir ponto" (vai por email) e o dono cadastra no Prisma Studio.
- Marcar o local clicando no mapa (hoje as coordenadas são pegas à mão pelo link do Google Maps do email).
- Campo `neighborhood` em Place quando houver mais de um bairro (hoje o seletor de bairro só tem Betânia e não filtra).

## 2. Contas de usuário
- `POST /auth/register`, `POST /auth/login` (JWT), `GET /auth/me`.
- Senha com `bcrypt`, token com `jsonwebtoken`.
- Perfil: `username`, avatar, bio, profissão, configurações (`settings` JSON).
- Páginas `/login` e `/register` no frontend.

## 3. Lojas completas
- Loja com dono (lojista), `slug`, logo, capa, ativa/inativa.
- Página da loja (`/lojas/:slug`).
- Endpoints planejados: `GET /stores/:slug`, `POST /stores`, `PATCH /stores/:id`.
- Hoje a loja é só um ponto no mapa com categoria `store`.

## 4. Catálogo de produtos
- Produtos por loja: nome, `slug`, descrição, preço, imagem, estoque, ativo.

## 5. Comunidades
- Uma comunidade por bairro: nome, `slug`, descrição, capa, tema visual (`themeConfig`).
- Usuário pertence a uma comunidade; lojas e pontos pertencem a uma comunidade.
- Endpoints planejados: `GET /communities`, `GET /communities/:slug`, `POST /communities`.
- Página `/communities` ("Explorar Comunidades").

## 6. Territórios hierárquicos
- Bairro → cidade → estado → país → continente → mundo (`parentId`).
- Escala padrão de território no perfil (`defaultTerritoryScale`).

## 7. Mais tipos de ponto
- Categoria `highlight` (destaque).
- Metadados livres por ponto (`metadata` JSON) e vínculo com a entidade de origem (`referenceId`, ex.: a loja).

## 8. Mural: segurança e moderação
- Hoje: sugestões chegam por email e o cadastro é manual no Prisma Studio; limite em memória de 5/hora por IP.
- Próximos passos: captcha (ex.: Turnstile), fila de aprovação com botão "aprovar" (sem copiar do email), campo de contato de quem sugeriu.
- Editar / apagar evento (hoje só pelo Prisma Studio).
- Eventos recorrentes (ex.: missa todo domingo) e horário de término.
- Mostrar eventos no mapa (pin do ponto vinculado).

## 9. Infra e qualidade
- Documentação da API com Swagger/OpenAPI.
- Validação de entrada com Zod nos endpoints que receberem dados.
- PostgreSQL via Docker para produção (antigo `docker-compose.yml`: `postgres:15-alpine`, banco `vilahub`, porta 5432). Trocar o `url` fixo do `prisma/schema.prisma` por `env("DATABASE_URL")`.
- Testes: Vitest (unitários) e Playwright (e2e).
- Frontend: TanStack Query para cache de dados, ícones `lucide-svelte`.

## Ideias novas (não estavam no escopo original)
- Lista lateral de pontos (a busca por nome já existe).
- Agrupar pins próximos (cluster) quando houver muitos pontos.
- Botão "perto de mim" (geolocalização).
- Horário de funcionamento das lojas.

---

## Referência: modelo de dados original

Schema Prisma completo antes da simplificação, para restaurar quando as features acima voltarem.

<details>
<summary>prisma/schema.prisma (original)</summary>

```prisma
model User {
  id        String   @id @default(uuid())
  name      String
  email     String   @unique
  password  String
  avatarUrl String?
  username  String   @unique
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  Profile Profile?
  Stores  Store[]
}

model Profile {
  id                    String   @id @default(uuid())
  userId                String   @unique
  bio                   String?
  profession            String?
  communityId           String?
  defaultTerritoryScale String?
  settings              Json?
  createdAt             DateTime @default(now())
  updatedAt             DateTime @updatedAt

  User      User       @relation(fields: [userId], references: [id])
  Community Community? @relation(fields: [communityId], references: [id])
}

model Territory {
  id        String   @id @default(uuid())
  name      String
  type      String // neighborhood, city, state, country, continent, world
  parentId  String?
  slug      String   @unique
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  Communities Community[]
  Parent      Territory?  @relation("TerritoryHierarchy", fields: [parentId], references: [id])
  Children    Territory[] @relation("TerritoryHierarchy")
}

model Community {
  id            String   @id @default(uuid())
  name          String
  slug          String   @unique
  description   String?
  territoryId   String
  coverImageUrl String?
  themeConfig   Json?
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt

  Territory Territory  @relation(fields: [territoryId], references: [id])
  Profiles  Profile[]
  Stores    Store[]
  MapPoints MapPoint[]
}

model Store {
  id            String   @id @default(uuid())
  communityId   String
  ownerUserId   String
  name          String
  slug          String   @unique
  description   String?
  whatsapp      String?
  address       String?
  coverImageUrl String?
  logoUrl       String?
  isActive      Boolean  @default(true)
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt

  Community Community @relation(fields: [communityId], references: [id])
  Owner     User      @relation(fields: [ownerUserId], references: [id])
  Products  Product[]
}

model Product {
  id          String   @id @default(uuid())
  storeId     String
  name        String
  slug        String   @unique
  description String?
  price       Float
  imageUrl    String?
  isActive    Boolean  @default(true)
  stock       Int      @default(0)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  Store Store @relation(fields: [storeId], references: [id])
}

model MapPoint {
  id          String   @id @default(uuid())
  communityId String
  type        String // store, recreation, meeting_point, service, highlight
  referenceId String?
  title       String
  latitude    Float
  longitude   Float
  metadata    Json?
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  Community Community @relation(fields: [communityId], references: [id])
}
```

</details>
