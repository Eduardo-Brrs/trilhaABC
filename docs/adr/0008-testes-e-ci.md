# ADR 0008: Testes com Jest, Supertest e Playwright, e CI no GitHub Actions

- **Status:** Aceito
- **Data:** 2026-11-25

## Contexto

O PRD exige que cada requisito funcional tenha pelo menos um teste automatizado e que a CI passe antes de cada commit. O NestJS já vem com o Jest configurado. As telas precisam de testes ponta a ponta no navegador.

Rodar a CI em todo push de qualquer branch e também em todo pull request faria cada pull request rodar a CI duas vezes. Rodar só em push na `master` e em pull request para a `master` evita a repetição, e, como os commits vão direto para a `master`, a CI continua rodando em todo push.

Os testes de rota podem rodar contra um PostgreSQL real ou contra repositórios simulados (mocks). Os simulados são mais rápidos, mas não testam constraints, trigger nem view, justamente o que a disciplina de Banco de Dados avalia.

## Decisão

- Regras de negócio e services são testados com Jest.
- As rotas da API são testadas com Supertest, contra um banco PostgreSQL de teste, separado do banco de desenvolvimento.
- As telas são testadas ponta a ponta com Playwright, a partir do momento em que existirem.
- A CI roda no GitHub Actions em push na `master` e em pull request para a `master`, com checagem de tipos (`tsc`), lint e formatação (ESLint e Prettier) e os testes, usando um PostgreSQL como serviço.
- Nenhum commit é feito sem que as mesmas verificações passem localmente, e a CI confirma depois do push.

## Consequências

- Os testes de rota pegam erros de SQL, constraints, trigger e view que testes com banco simulado não pegariam.
- Os testes de rota são mais lentos e precisam do PostgreSQL rodando, inclusive na máquina de desenvolvimento.
- A CI fica mais lenta por subir um PostgreSQL e, depois, um navegador.
- Branches sem pull request não passam pela CI até que o pull request seja aberto.
- Antes da primeira configuração da CI, nenhum commit de código pode ser feito.
