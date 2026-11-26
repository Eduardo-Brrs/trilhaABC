# Spec 0001: Fundação do projeto

- **Status:** Proposto
- **Requisitos:** RNF-01, RNF-06 e RNF-10 do [PRD 0001](../prd/0001-trilhaabc.md)
- **Decisões:** [ADR 0001](../adr/0001-typescript-como-linguagem.md), [ADR 0002](../adr/0002-nestjs-em-camadas.md), [ADR 0003](../adr/0003-typeorm.md), [ADR 0004](../adr/0004-postgresql.md), [ADR 0005](../adr/0005-react-vite.md), [ADR 0006](../adr/0006-monorepo.md), [ADR 0008](../adr/0008-testes-e-ci.md), [ADR 0013](../adr/0013-shadcn-ui-e-tailwind.md), [ADR 0016](../adr/0016-dtos-com-class-validator.md), [ADR 0018](../adr/0018-react-router.md)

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
| Banco de teste | Variável de ambiente `DATABASE_URL_TESTE`, usada pelos testes de rota |
| Segredo do JWT | Variável de ambiente `JWT_SECRET` |
| TypeORM | `synchronize: false` e migrations versionadas em `backend/src/migrations/` |
| Fuso horário | Datas gravadas como `TIMESTAMPTZ`, em UTC |
| Lint e formatação | ESLint e Prettier |

### Frontend

| Configuração | Valor |
|---|---|
| `tsconfig.json` | `"strict": true`, sem desligar nenhuma verificação do `strict` |
| Proxy do Vite | Repassa `/api` para o backend, para o cookie de sessão funcionar na mesma origem ([ADR 0007](../adr/0007-autenticacao-jwt.md)) |
| Bibliotecas | React Router, TanStack Query, Tailwind e shadcn/ui inicializados |
| `index.html` | `<html lang="pt-BR">` |
| Lint e formatação | ESLint e Prettier |

### `.env.example`

Lista as quatro variáveis do backend (`DATABASE_URL`, `DATABASE_URL_ADMIN`, `DATABASE_URL_TESTE` e `JWT_SECRET`), com um comentário explicando cada uma e sem valores reais. O `.env` não vai para o Git.

## Estrutura

```text
package.json              # workspaces e scripts da raiz
.env.example
.github/workflows/ci.yml
backend/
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

1. um arquivo `*.controller.ts` importar um repositório ou o pacote `typeorm`;
2. um arquivo `*.service.ts` importar objetos de requisição ou resposta HTTP (`Req`, `Res`, `Request`, `Response`) ou exceções HTTP do NestJS (`HttpException` e suas subclasses);
3. uma classe em um arquivo `*.entity.ts` declarar um método ([ADR 0014](../adr/0014-regras-de-negocio-nos-services.md)).

## CI (`.github/workflows/ci.yml`)

| Item | Valor |
|---|---|
| Gatilhos | Todo push, em qualquer branch, e todo pull request para a `master` |
| Ambiente | Node 24 e um serviço PostgreSQL 17 |
| Passos | Instalação com `npm ci`, verificação de tipos, lint, formatação e testes de back e front, incluindo os testes de rota contra o banco de teste |

Os testes ponta a ponta com Playwright entram na CI quando existirem as primeiras telas.

## Critérios de aceite

- [ ] `npm ci` na raiz instala as dependências do backend e do frontend.
- [ ] O backend e o frontend compilam com `strict` sem erros.
- [ ] O lint e a formatação passam nos dois projetos.
- [ ] O backend conecta ao PostgreSQL pela `DATABASE_URL`.
- [ ] O teste de arquitetura passa, e cada uma das três regras tem um caso que demonstra a falha.
- [ ] A CI roda e fica verde no GitHub.
