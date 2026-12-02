# Proffy API

T4 de Programação para Internet · Lincoln Costa Silva · Sistemas de Informação

Backend do Proffy em TypeScript, Fastify e PostgreSQL. O cadastro e o login são públicos. A criação de aulas exige um JWT válido e associa a aula ao usuário identificado pelo token.

## Executar localmente

Para executar, use Node.js 22.9 ou superior (preferencialmente LTS), npm, Docker e Docker Compose.

```bash
git clone https://github.com/Dev-Linn/api-proffy-2026.git
cd api-proffy-2026
npm ci
cp .env.example .env
docker compose up -d
npm run db:migrate
npm run dev
```

No PowerShell, use `Copy-Item .env.example .env` no lugar de `cp`. No arquivo `.env`, substitua os exemplos de `JWT_TOKEN` e `COOKIE_SECRET` por valores aleatórios distintos. O `DATABASE_URL` do exemplo aponta para o PostgreSQL do Docker Compose. Para chamar a API de outro endereço no navegador com cookies, configure `WEB_ORIGIN` com a origem do frontend, como `http://localhost:5173`.

A API inicia em `http://localhost:3333`. A documentação interativa fica em [localhost:3333/docs](http://localhost:3333/docs). Use `npm run typecheck` para conferir os tipos.

## Rotas

| Método e rota | Acesso | Resultado |
| --- | --- | --- |
| `POST /users` | Público | Cadastra o usuário e retorna `201` com `userId`. |
| `POST /sessions` | Público | Valida a senha com Argon2 e retorna `200` com um JWT válido por 24 horas. |
| `POST /classes` | Autenticado | Persiste a aula e retorna `201` com `classId` e `userId`. |

No login mobile, o JSON contém `token`. No login com `x-platform: web`, a resposta contém `Set-Cookie: token=…` com `HttpOnly`; o JSON é vazio (`{}`). Para uma rota protegida, o Fastify valida o corpo com Zod, executa `checkRequestJWT` no `preHandler` e só então chama o handler. O hook procura o JWT no cookie `token` e, na ausência dele, lê o valor bruto do cabeçalho `Authorization`. O handler usa `getAuthenticatedUserFromRequest` para obter `sub`, o identificador do dono da aula.

## Conferir os quatro cenários em `/docs`

Crie um usuário de demonstração em `POST /users` com este corpo. Em um banco que já tenha esse e-mail, use as credenciais cadastradas ou troque o e-mail nos dois exemplos.

```json
{
  "name": "Maria Silva",
  "email": "maria@example.com",
  "password": "senha-local-de-demonstracao",
  "whatsapp": "31999999999"
}
```

| Cenário | Como testar no painel de requisições | Resultado esperado |
| --- | --- | --- |
| Login válido | Em `POST /sessions`, envie `x-platform: mobile` e use o e-mail e a senha de demonstração. | `200` com `{"token":"…"}`. |
| Criação com JWT válido | Em `POST /classes`, informe o JWT recebido em `Authorization` na opção `tokenHeader` e use `{"subject":"Matemática","cost":75.5}`. Cole somente o token. | `201` com `classId` e o mesmo `userId` retornado pelo cadastro. |
| Criação sem JWT | Limpe a autenticação no painel antes de repetir o mesmo corpo. Se já tiver feito login web, apague também o cookie `token` ou teste em uma janela anônima. | `401` com corpo vazio. O handler não roda. |
| Criação com JWT inválido | Em `Authorization`, informe `token-invalido` e mande o mesmo corpo, sem o cookie `token`. | `401` com corpo vazio. |

### Exemplos equivalentes com curl

```bash
# 1. Login mobile -> 200 e JSON com token
curl -i http://localhost:3333/sessions \
  -H 'Content-Type: application/json' -H 'x-platform: mobile' \
  -d '{"email":"maria@example.com","password":"senha-local-de-demonstracao"}'

# Substitua o valor abaixo pelo token retornado pelo login.
TOKEN='cole-o-token-aqui'

# 2. Token válido -> 201
curl -i http://localhost:3333/classes \
  -H 'Content-Type: application/json' -H "Authorization: $TOKEN" \
  -d '{"subject":"Matemática","cost":75.5}'

# 3. Sem token -> 401 com corpo vazio
curl -i http://localhost:3333/classes \
  -H 'Content-Type: application/json' \
  -d '{"subject":"Matemática","cost":75.5}'

# 4. Token inválido -> 401 com corpo vazio
curl -i http://localhost:3333/classes \
  -H 'Content-Type: application/json' -H 'Authorization: token-invalido' \
  -d '{"subject":"Matemática","cost":75.5}'
```

## Banco de dados

O schema em `src/database/schema.ts` define usuários, aulas, horários e conexões. As migrações ficam em `drizzle/`. Use `npm run db:generate` após uma mudança de schema e `npm run db:studio` para inspecionar o banco local.
