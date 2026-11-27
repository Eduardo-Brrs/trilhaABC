# ADR 0019: Testes com Jest, Supertest e Playwright, e CI em push e pull request para a master

- **Status:** Aceito
- **Data:** 2026-11-26

## Contexto

O [ADR 0008](0008-testes-e-ci.md) definiu os testes e a CI, com a CI rodando em todo push e em todo pull request para a `master`. Com esses gatilhos, cada pull request roda a CI duas vezes: uma pelo push na branch e outra pelo pull request.

Rodar só em push na `master` e em pull request para a `master` evita a repetição. Como os commits vão direto para a `master`, a CI continua rodando em todo push.

O restante do ADR 0008 continua igual: os testes de rota rodam contra um PostgreSQL real, e não contra repositórios simulados, porque os simulados não testam constraints, trigger nem view, justamente o que a disciplina de Banco de Dados avalia.

## Decisão

- Regras de negócio e services são testados com Jest.
- As rotas da API são testadas com Supertest, contra um banco PostgreSQL de teste, separado do banco de desenvolvimento.
- As telas são testadas ponta a ponta com Playwright, a partir do momento em que existirem.
- A CI roda no GitHub Actions em push na `master` e em pull request para a `master`, com checagem de tipos (`tsc`), lint e formatação (ESLint e Prettier) e os testes, usando um PostgreSQL como serviço.
- Nenhum commit é feito sem que as mesmas verificações passem localmente, e a CI confirma depois do push.

## Consequências

- Cada pull request roda a CI uma vez só.
- Branches sem pull request não passam pela CI até que o pull request seja aberto.
- Os testes de rota pegam erros de SQL, constraints, trigger e view que testes com banco simulado não pegariam.
- Os testes de rota são mais lentos e precisam do PostgreSQL rodando, inclusive na máquina de desenvolvimento.
- A CI fica mais lenta por subir um PostgreSQL e, depois, um navegador.
- Antes da primeira configuração da CI, nenhum commit de código pode ser feito.
