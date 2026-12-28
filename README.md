# Mundalera

Mapa dos bairros, vilas e aglomerados de Belo Horizonte - MG (começa no Betânia): comércio, igrejas,
escolas, saúde, praças, turismo e serviços, com busca, filtro por categoria e atalhos para
ligar, WhatsApp e "Como chegar".
O seletor no topo troca a área (`/?area=vila-estrela`); `/?area=bh` mostra a cidade toda com os contornos
(comunidades em laranja, aglomerados tracejados) e todos os pontos como bolinhas por categoria: clique numa
área para abri-la ou numa bolinha para aproximar.
Tem também o **mural** (`/mural?area=...`): agenda de eventos da área com as abas Esta semana,
Este mês e Este ano.

Esta é a versão inicial (MVP). O que ficou para depois está em [FEATURES.md](FEATURES.md).

Um app SvelteKit só (front + API), com a mesma organização de pastas do Trade.
Banco com Prisma + SQLite; mapa com Leaflet e OpenStreetMap (sem chave de API).

## Como rodar

Requisito: Node.js 22.18+.

```bash
npm install
npm run db:setup   # só na primeira vez: cria o banco, importa os pontos do OSM e cadastra os eventos pesquisados
npm run dev
```

Abra http://localhost:5173.

Produção: `npm run build` e depois `node build`.
Testes: `npm test`.

## Pontos do mapa

Os pontos vêm do OpenStreetMap (dados abertos, licença ODbL):

```bash
npm run import:osm                       # Belo Horizonte inteira (padrão)
npm run import:osm -- "Contagem"          # outra cidade (nome do município no OSM)
```

Pode rodar de novo quando quiser atualizar: não duplica. O servidor público do OSM
às vezes fica lotado; o script tenta de novo sozinho por alguns minutos.
Quando o ponto não tem endereço no OSM, o script usa a rua em que o ponto cai (sem número).
O import salva também as **áreas** (tabela `Area`) e liga pontos e ruas a elas (`PlaceArea`, `StreetArea`):
- **bairro**: os bairros oficiais do OSM (nível 10), com a regional;
- **comunidade**: vilas e favelas (bairros com nome de vila marcada como assentamento informal, polígonos
  `residential=irregular_settlement` e as vilas dos aglomerados);
- **aglomerado**: contorno montado juntando as vilas listadas em `scripts/aglomerados.ts` (Serra, Morro das
  Pedras, Santa Lúcia). Confira e corrija a composição ali; vila não encontrada no OSM aparece no log.
Ponto cadastrado à mão só entra numa área no próximo import. Leva cerca de 3 min.
Informações que o OSM não tem (ex.: pontos turísticos) ficam em `OVERRIDES`, em `scripts/osm-tags.ts`.

Para cadastrar ou editar à mão, use o Prisma Studio (`npm run studio`).
Duplo cadastro: um ponto manual (sem `osmId`) que depois aparece no OSM com o mesmo nome, a até 100 m, passa
a usar os dados do OSM no próximo import (mantendo o id e os eventos). Nomes diferentes não casam: o import
avisa "Possível duplicado" e você apaga o manual no Studio.
`category` deve ser uma destas: `tourism`, `store`, `food`, `service`, `health`,
`education`, `religion`, `public`, `recreation`, `meeting_point`.
WhatsApp vai com DDI e DDD, só números (ex.: `5531999999999`).

## Sugestões e mural de eventos

Qualquer pessoa **sugere** um evento (`/mural`, "Sugerir evento"), um ponto novo (mapa, "Sugerir ponto") ou
uma alteração de ponto ("Sugerir ponto" → "Editar existente", ou o link "Sugerir alteração" no balão do ponto),
e manda melhorias, feedbacks, reclamações ou pedidos de contato pela página `/contato` ("Fale conosco").
Tudo chega no email; se a pessoa deixar um email, "Responder" no Gmail já vai para ela.
Nada é publicado direto: a sugestão chega por email em `NOTIFY_EMAIL`, e você cadastra o que aprovar
pelo Prisma Studio (tabelas `Event` e `Place`). O email traz os valores prontos para copiar e, para pontos,
um link do Google Maps para pegar latitude/longitude. Limite: 5 envios por hora por IP (somando todos os formulários).

Configuração (uma vez): copie `.env.example` para `.env` e preencha `SMTP_PASS` com uma
[senha de app do Google](https://myaccount.google.com/apppasswords) (precisa da verificação em duas etapas).
Sem isso os formulários respondem "Envio indisponível no momento".
Os eventos pesquisados (com link de fonte) ficam em `prisma/seed.ts` e em arquivos JSON carregados com
`npm run import:events -- scripts/events-bh-2026-12.json scripts/events-research` (arquivo ou pasta; campo
`area` = nome do bairro/comunidade no mapa, sem acento conta igual; sem área conhecida, o evento aparece só
em Toda BH). Rodar de novo não duplica. A mesma atração várias vezes na mesma semana vira um evento só, com
"Também em 16/12, 17/12..." na descrição.
Evento de uma área = marcado nela (`areaId`) ou num local (`placeId`) que fica nela.
Horário: `T00:00:00-03:00` = horário não informado (o site mostra só a data); evento à meia-noite de verdade
(missa da virada etc.) vai com `T00:00:01-03:00`.

Pesquisa feita por outra IA (ChatGPT etc.) passa antes pelo verificador:
`npm run check:events -- pesquisa.md --sections 1,2 --out scripts/events-research/<data>-<fonte>.json --report relatorio.md`
(aceita .md com blocos ```json ou .json). Ele recusa evento sem data, repetido ou que provavelmente já está no banco com
outro título, testa cada link (quebrado = recusado; bloqueado pela Sympla/Cloudflare = conferir no navegador) e avisa
quando o dia do evento não aparece na página da fonte ou a área não existe no mapa. `--strict` também recusa esses;
`--no-links` pula a rede. Depois, `npm run import:events` com o arquivo gerado.

Depois de importar (ou de cadastrar evento no Studio), `npm run geocode:events` põe o alfinete no mapa dos eventos
de hoje em diante que ainda não têm: local cadastrado → endereço no OpenStreetMap (1 busca/s; respostas guardadas
em `scripts/geocode-cache.json`, que vai no git) → meio da rua → centro do bairro (o balão avisa "local aproximado").
`--all` refaz todos (ex.: endereço corrigido). No mapa, os filtros 🏃 Corrida e 🎄 Natal mostram esses alfinetes;
o tema sai do título/descrição (`src/lib/utils/portal/eventThemes.ts`).

API (os POST enviam o email e respondem 202):
- `GET /api/portal/areas`: áreas com quantidade de pontos; `?outlines=1` com os contornos; `/areas/<slug>` uma só
- `GET /api/portal/places`: `?area=<slug>`, `?bounds=sul,oeste,norte,leste` (até 0,06°) ou `?q=padaria`;
  `/places/<começo do id>` traz o ponto e outros parecidos
- `GET /api/portal/events`: todos; `?area=<slug>` só os da área
- `POST /api/portal/events`: `{ title, startsAt, neighborhood, street?, location?, placeId?, description? }`
- `POST /api/portal/contact`: `{ kind: improvement|feedback|complaint|contact, message, name?, contact? }`
- `GET /api/portal/streets`: `?area=<slug>` ruas da área; `?q=meca` busca na cidade (as da `area` primeiro, até 15)
- `POST /api/portal/places`: `{ name, category, neighborhood, street, detail?, phone?, description? }`;
  com `placeId` (e `closed?`) vira sugestão de alteração, e o email lista só o que mudou

## Publicar (Fly.io)

Uma máquina em Ashburn, EUA (`iad`: a Fly não oferece São Paulo) com um volume de 1 GB para o banco SQLite; desliga sem visitas.
Arquivos: `Dockerfile`, `docker-start.sh`, `fly.toml`. No primeiro deploy o volume vazio recebe o
`prisma/dev.db` que vai na imagem; depois o banco do volume é mantido entre deploys.

```sh
fly auth signup                                  # ou fly auth login
fly apps create vilahub                          # se o nome estiver em uso, troque aqui e em app no fly.toml
fly volumes create vilahub_data --region iad --size 1
grep -E "^(SMTP_USER|SMTP_PASS|NOTIFY_EMAIL)=" .env | fly secrets import
fly deploy --ha=false                            # SQLite = uma máquina só
```

Domínio: `www.mundalera.com.br` (DNS no registro.br: A/AAAA de `@` e `www` com os IPs de `fly ips list`; certificados com
`fly certs add`). `fly secrets set CANONICAL_HOST=www.mundalera.com.br` faz os outros endereços (sem `www`, `hubcity.com.br`,
`mundarela.com.br` e outras variações do nome e `vilahub.fly.dev`) redirecionarem (301) para ele.

Atualizar o site: `fly deploy`. Backup do banco: `fly ssh sftp get /data/vilahub.db vilahub-backup.db`.

## Google (SEO)

Cada ponto tem página própria (`/lugar/<nome>-<id>`), cada bairro/comunidade tem lista por categoria
(`/lugares/<área>`, índice em `/lugares`) e
`/sitemap.xml` + `/robots.txt` são gerados do banco a cada pedido: cadastrou, já existe. As páginas levam
título, descrição, link canônico e dados estruturados (JSON-LD) de comércio local e de eventos futuros.

Ao publicar:
1. Rode atrás de HTTPS num domínio próprio e defina `ORIGIN=https://seu-dominio` (o adapter-node usa isso
   para montar os links do sitemap e o canônico quando está atrás de proxy).
2. No [Google Search Console](https://search.google.com/search-console), adicione o domínio e envie
   `https://seu-dominio/sitemap.xml`.
3. Teste uma página de lugar no [Teste de pesquisa aprimorada](https://search.google.com/test/rich-results).

## Estrutura

```
prisma/                              schema, migrations, seed e o banco SQLite (dev.db)
src/
├── lib/
│   ├── db/prisma.ts                 conexão com o banco
│   ├── types/portal/                tipos (places, events)
│   └── utils/portal/                categorias, links, busca, períodos e validação de eventos
└── routes/
    ├── (api)/api/portal/            API  → /api/portal/...
    │   ├── (controllers)/places/+server.ts   GET /api/portal/places
    │   ├── (controllers)/events/+server.ts   GET e POST /api/portal/events
    │   ├── (services)/                       regras de negócio
    │   └── (repositories)/                   acesso ao banco
    └── (portal)/                    FRONT → página /
        ├── +page.ts                 busca /api/portal/places
        ├── +page.svelte             tela
        ├── (components)/            PlacesMap (mapa) e CategoryFilter (filtros)
        └── mural/                   página /mural e EventForm
```

As pastas entre parênteses só organizam: não aparecem na URL.
Nos imports da API, use o alias `$api` (ex.: `$api/api/portal/(services)/places`).
