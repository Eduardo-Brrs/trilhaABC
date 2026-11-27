# Spec 0001: Fundação do projeto

- **Status:** Aceito
- **Requisitos:** RNF-01, RNF-06 e RNF-10 do [PRD 0001](../prd/0001-trilhaabc.md)
- **Decisões:** [ADR 0001](../adr/0001-typescript-como-linguagem.md), [ADR 0002](../adr/0002-nestjs-em-camadas.md), [ADR 0003](../adr/0003-typeorm.md), [ADR 0004](../adr/0004-postgresql.md), [ADR 0005](../adr/0005-react-vite.md), [ADR 0006](../adr/0006-monorepo.md), [ADR 0019](../adr/0019-gatilhos-da-ci.md), [ADR 0013](../adr/0013-shadcn-ui-e-tailwind.md), [ADR 0016](../adr/0016-dtos-com-class-validator.md), [ADR 0018](../adr/0018-react-router.md)

Esta especificação deve ser implementada primeiro. Ela cria o monorepo, o backend e o frontend vazios, a conexão com o banco, o teste de arquitetura e a CI, sem nenhuma funcionalidade. As tabelas ficam na [Spec 0002](0002-modelo-de-dados.md).

## Versões

| Ferramenta | Versão |
|---|---|
| Node.js | 24, declarado em `engines` no `package.json` da raiz |
| PostgreSQL | 17, no desenvolvimento e na CI |
| Gerenciador de pacotes | npm, com workspaces |

## Configurações

### Raiz (`package.json`)

| Configuração | Valor |
|---|---|
| `workspaces` | `["backend", "frontend"]` |
| Scripts | Verificação de tipos, lint, formatação e testes de back e front, rodáveis a partir da raiz |

### Backend

| Configuração | Valor |
|---|---|
| `tsconfig.json` | `"strict": true`, sem desligar nenhuma verificação do `strict` |
| Prefixo global das rotas | `/api` |
| Validação | `ValidationPipe` global |
| Conexão com o banco | Variável de ambiente `DATABASE_URL`, com a conta `trilha_app`, usada pela API ([Spec 0002](0002-modelo-de-dados.md)) |
| Conexão administrativa | Variável de ambiente `DATABASE_URL_ADMIN`, com a conta `trilha_admin`, usada pelas migrations e pelo seed |
| Banco de teste | Variáveis de ambiente `DATABASE_URL_TESTE`, com a conta `trilha_app`, e `DATABASE_URL_TESTE_ADMIN`, com a conta `trilha_admin`. Os testes rodam as migrations com a conta admin e testam a API e as permissões com a `trilha_app` |
| `data-source.ts` | Usa a conta `trilha_admin`, pois serve às migrations. Escolhe a variável pelo ambiente: `DATABASE_URL_TESTE_ADMIN` quando `NODE_ENV=test`, e `DATABASE_URL_ADMIN` nos demais casos. Do mesmo jeito, a API usa `DATABASE_URL_TESTE` nos testes e `DATABASE_URL` nos demais casos |
| Segredo do JWT | Variável de ambiente `JWT_SECRET` |
| TypeORM | `synchronize: false` e migrations versionadas em `backend/src/migrations/` |
| Fuso horário | Datas gravadas como `TIMESTAMPTZ`, em UTC |
| Lint e formatação | ESLint e Prettier |

### Frontend

| Configuração | Valor |
|---|---|
| `tsconfig.json` | `"strict": true`, sem desligar nenhuma verificação do `strict` |
| Proxy do Vite | Repassa `/api` para o backend, para o cookie de sessão funcionar na mesma origem ([ADR 0007](../adr/0007-autenticacao-jwt.md)) |
| Bibliotecas | React Router em data mode (`createBrowserRouter`), TanStack Query, Tailwind e shadcn/ui inicializados |
| `index.html` | `<html lang="pt-BR">` |
| Lint e formatação | ESLint e Prettier |

### `.env.example`

Lista as cinco variáveis do backend (`DATABASE_URL`, `DATABASE_URL_ADMIN`, `DATABASE_URL_TESTE`, `DATABASE_URL_TESTE_ADMIN` e `JWT_SECRET`), com um comentário explicando cada uma e sem valores reais.

### `.gitignore`

O `.gitignore` da raiz, que já existe, continua ignorando `materiais/`, `node_modules/`, as pastas de build, os arquivos `.env` (exceto o `.env.example`) e os relatórios de teste.

## Preparação do banco (`backend/preparar-banco.sql`)

Passo único, feito uma vez em cada máquina e na CI, antes da primeira migration, com o superusuário `postgres` da instalação. Fica versionado e descrito no README. As contas valem para a instalação inteira do PostgreSQL, e não para um banco, por isso são criadas aqui e não nas migrations. As permissões de cada conta ficam na [Spec 0002](0002-modelo-de-dados.md).

- Cria as contas `trilha_admin`, `trilha_app` e `trilha_relatorio`, sem senha escrita no arquivo.
- As senhas podem vir de variáveis do psql: `psql -v senha_admin=... -v senha_app=... -v senha_relatorio=... -f preparar-banco.sql`. Na CI, os valores vêm de secrets do GitHub.
- Cada conta é criada dentro de um `\if :{?senha_admin}` (e `:{?senha_app}`, `:{?senha_relatorio}`): com a variável, o script roda `CREATE ROLE ... PASSWORD :'senha_...'`; sem ela, roda `CREATE ROLE` sem senha. O `\if` é obrigatório, pois sem a variável o psql deixaria o texto `:'senha_admin'` literal no comando, e o `CREATE ROLE` daria erro de sintaxe.
- A senha passada com `-v` fica no histórico do terminal. Por isso, na máquina de desenvolvimento, o recomendado é omitir as variáveis e definir as senhas depois com `\password`, que não deixa a senha no histórico. Na CI o problema não existe, pois o valor vem de um secret e o GitHub o esconde nos logs.
- Cria o banco de desenvolvimento e o banco de teste, com `trilha_admin` como dono.

## Estrutura

```text
package.json              # workspaces e scripts da raiz
.env.example
.github/workflows/ci.yml
backend/
  preparar-banco.sql      # contas e bancos, rodado pelo superusuário
  src/
    main.ts
    app.module.ts
    data-source.ts        # configuração do TypeORM usada pelas migrations
    migrations/
    compartilhado/        # código usado por mais de um módulo
    arquitetura.spec.ts   # teste de arquitetura
  test/                   # testes de rota com Supertest
frontend/
  index.html
  src/
    main.tsx
    App.tsx
    components/ui/        # componentes do shadcn/ui
```

Os módulos de cada funcionalidade (`backend/src/<modulo>/`) e as telas são criados nas specs seguintes.

## Teste de arquitetura

`backend/src/arquitetura.spec.ts` percorre os arquivos do backend e falha se:

1. um arquivo `*.controller.ts` importar um repositório, o pacote `typeorm` ou o pacote `@nestjs/typeorm` (que fornece o `@InjectRepository`);
2. um arquivo `*.service.ts` importar objetos de requisição ou resposta HTTP (`Req`, `Res`, `Request`, `Response`) ou exceções HTTP do NestJS (`HttpException` e suas subclasses). No lugar delas, o service lança exceções de domínio, que o controller converte ([ADR 0015](../adr/0015-excecoes-convertidas-no-controller.md));
3. uma classe em um arquivo `*.entity.ts` declarar construtor, getter, setter ou método. Entidades têm apenas propriedades e decorators do TypeORM ([ADR 0014](../adr/0014-regras-de-negocio-nos-services.md)).

## CI (`.github/workflows/ci.yml`)

| Item | Valor |
|---|---|
| Gatilhos | Push na `master` e pull request para a `master` ([ADR 0019](../adr/0019-gatilhos-da-ci.md)) |
| Banco | Antes dos testes, a CI roda o `preparar-banco.sql` no serviço PostgreSQL, com as senhas passadas por variáveis do psql a partir de secrets |
| Ambiente | Node 24 e um serviço PostgreSQL 17 |
| Passos | Instalação com `npm ci`, verificação de tipos, lint, formatação e testes de back e front, incluindo os testes de rota contra o banco de teste |

Os testes ponta a ponta com Playwright entram na CI quando existirem as primeiras telas.

## Critérios de aceite

- [ ] `npm ci` na raiz instala as dependências do backend e do frontend.
- [ ] O backend e o frontend compilam com `strict` sem erros.
- [ ] O lint e a formatação passam nos dois projetos.
- [ ] O `preparar-banco.sql` cria as três contas e os dois bancos, com as senhas recebidas por variáveis do psql, e também roda sem erro quando as variáveis são omitidas, criando as contas sem senha.
- [ ] O backend conecta ao PostgreSQL pela `DATABASE_URL`, com a conta `trilha_app`.
- [ ] Com `NODE_ENV=test`, o `data-source.ts` e a API usam as variáveis do banco de teste.
- [ ] O teste de arquitetura passa, e cada uma das três regras tem um caso que demonstra a falha.
- [ ] A CI roda e fica verde no GitHub.
