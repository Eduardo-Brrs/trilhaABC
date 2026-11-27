# ADR 0018: React Router em data mode para a navegação do frontend

- **Status:** Aceito
- **Data:** 2026-11-25

## Contexto

O frontend é uma aplicação React separada, criada com Vite ([ADR 0005](0005-react-vite.md)), com várias telas, algumas restritas a perfis, e busca dados com o TanStack Query ([ADR 0012](0012-tanstack-query.md)). As opções de biblioteca eram o React Router e o TanStack Router. O TanStack Router tem rotas totalmente tipadas, mas tem menos material e exige mais configuração.

O React Router, na versão 7, tem três modos:

- **Declarativo:** rotas em JSX com `<BrowserRouter>` e `<Routes>`, o jeito clássico, sem os recursos de dados do roteador.
- **Data mode:** rotas declaradas em objetos com `createBrowserRouter`, com carregamento de dados e proteção de rotas no próprio roteador.
- **Framework:** o React Router como framework completo, com renderização no servidor. Substituiria o Vite puro do ADR 0005 e é mais do que um MVP precisa.

## Decisão

A navegação entre as telas do frontend usa o React Router em data mode, com as rotas criadas por `createBrowserRouter`.

Os dados das telas são sempre carregados pelo TanStack Query. Os loaders do roteador servem apenas para conferir se o usuário está logado e se tem o perfil exigido pela rota, redirecionando quando não tiver.

## Consequências

- É a biblioteca de rotas mais usada com React, com muito material, e o autor do projeto já a conhece.
- As rotas ficam em um único lugar, e telas restritas a perfis podem ser bloqueadas no próprio roteador.
- A proteção de telas por perfil no roteamento é apenas de interface: evita mostrar telas que o usuário não pode usar. A segurança de verdade fica no backend, no Guard de perfis e nos services ([ADR 0011](0011-guard-de-perfis.md)).
- Os parâmetros das rotas não são tipados de ponta a ponta como no TanStack Router.
- O carregamento de dados do roteador se sobreporia ao do TanStack Query. Com a regra única (dados no TanStack Query, loader só para login e perfil), todas as telas carregam dados do mesmo jeito, e o cache, o estado de carregamento e a atualização depois de uma alteração ficam em um só lugar.
- Abre-se mão do carregamento antecipado dos loaders: os dados de uma tela começam a ser buscados quando ela é exibida, não durante a navegação.
