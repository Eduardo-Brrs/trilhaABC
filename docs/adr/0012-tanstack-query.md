# ADR 0012: TanStack Query para os dados do frontend

- **Status:** Aceito
- **Data:** 2026-11-25

## Contexto

As telas do frontend buscam e alteram dados na API ([ADR 0005](0005-react-vite.md)). As opções eram usar `fetch` com `useEffect`, sem biblioteca extra, ou o TanStack Query. Sem biblioteca, cada tela trata à mão o carregamento, os erros e a atualização das listas depois de uma gravação.

## Decisão

O frontend busca e altera dados da API com o TanStack Query.

## Consequências

- Carregamento, erro, cache e atualização das listas depois de gravar são tratados pela biblioteca, com menos código repetido nas telas.
- É uma dependência a mais, com conceitos próprios (consultas, mutações e invalidação) a aprender.
