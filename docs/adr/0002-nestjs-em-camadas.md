# ADR 0002: NestJS com controller, service e repositório

- **Status:** Aceito
- **Data:** 2026-11-25

## Contexto

O modelo do professor separa as responsabilidades em camadas e concentra as regras de negócio em services que não conhecem HTTP. Com TypeScript ([ADR 0001](0001-typescript-como-linguagem.md)), as alternativas avaliadas foram NestJS, AdonisJS, Express e Next.js. Express exigiria montar a estrutura à mão, Next.js favorece um estilo mais funcional, e AdonisJS tem comunidade menor e não traz camada de service.

Para organizar as pastas, as opções eram agrupar por funcionalidade (uma pasta por área, com todas as suas camadas) ou por camada (todos os controllers juntos, todos os services juntos). Agrupar por camada espalha cada funcionalidade em várias pastas e vai contra o sistema de módulos do NestJS.

## Decisão

O backend é uma API em NestJS com três camadas: controllers recebem a requisição e devolvem a resposta, services concentram as regras de negócio, e repositórios acessam o banco. Services não recebem objetos de requisição nem retornam respostas HTTP.

O código é organizado em um módulo por funcionalidade (ex.: `auth/`, `criancas/`, `atividades/`), cada um com seu controller, service, entidades e testes.

## Consequências

- A separação em camadas do modelo do professor é mantida, e os services podem ser testados sem HTTP.
- A injeção de dependência permite trocar implementações nos testes e deixa visíveis abstração e polimorfismo.
- Cada funcionalidade fica em uma única pasta, como os apps do Django no modelo do professor.
- Código usado por vários módulos precisa de uma pasta compartilhada, e é preciso cuidado para ela não virar depósito de tudo.
- Cada funcionalidade gera mais arquivos (module, controller, service, DTO e entidade).
- Decorators e injeção de dependência exigem um período de aprendizado.
