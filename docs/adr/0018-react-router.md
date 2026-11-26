# ADR 0018: React Router para a navegação do frontend

- **Status:** Proposto
- **Data:** 2026-11-25

## Contexto

O frontend é uma aplicação React separada ([ADR 0005](0005-react-vite.md)) com várias telas, algumas restritas a perfis. As opções eram o React Router e o TanStack Router. O TanStack Router é da mesma família do TanStack Query ([ADR 0012](0012-tanstack-query.md)) e tem rotas totalmente tipadas, mas tem menos material e exige mais configuração.

## Decisão

A navegação entre as telas do frontend usa o React Router.

## Consequências

- É a biblioteca de rotas mais usada com React, com muito material, e o autor do projeto já a conhece.
- Permite proteger telas por perfil no próprio roteamento.
- Os parâmetros das rotas não são tipados de ponta a ponta como no TanStack Router.
