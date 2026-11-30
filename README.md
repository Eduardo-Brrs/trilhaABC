# TrilhaABC

Projeto acadêmico (3AF, Cesmac): plataforma de apoio à alfabetização de crianças com TEA (4 a 8 anos) fora da escola, conectando escola, responsáveis e criança.

- Documentação: [PRD](docs/prd/), [ADRs](docs/adr/), [specs](docs/specs/) e [arquitetura](docs/arquitetura.md).
- Script do banco para entrega: [docs/bd/trilhaabc.sql](docs/bd/trilhaabc.sql).
- Uso de IA: [docs/ia/registro-de-uso.md](docs/ia/registro-de-uso.md).

## Requisitos

- Node.js 24 e npm.
- PostgreSQL 17, com o `psql` no PATH.

## Preparar o banco (uma vez por máquina)

1. Crie as contas e os bancos com o superusuário:

   ```
   psql -U postgres -f backend/preparar-banco.sql
   ```

2. Defina as senhas das contas, sem deixá-las no histórico do terminal:

   ```
   psql -U postgres
   \password trilha_admin
   \password trilha_app
   \password trilha_relatorio
   ```

3. Copie `.env.example` para `.env` e preencha as senhas.

## Instalar e verificar

```
npm ci
npx playwright install chromium   # uma vez por máquina
npm run typecheck
npm run lint
npm run format:check
npm test
npm run test:e2e                  # telas, com Playwright, no banco de teste
```

## SQL do banco

- `npm run sql:aplicar -- up` aplica as migrations SQL no banco de desenvolvimento (`down` desfaz; `--teste` usa o banco de teste).
- `psql "<DATABASE_URL_ADMIN>" -f backend/seed.sql` cria a escola, o primeiro gestor e as listas padrão. A senha do gestor é pedida pelo `\prompt`.
- `npm run sql:entrega` gera o `docs/bd/trilhaabc.sql`, o script único da entrega, sem comandos do psql.
