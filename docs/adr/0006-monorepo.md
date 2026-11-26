# ADR 0006: Monorepo com npm workspaces

- **Status:** Aceito
- **Data:** 2026-11-25

## Contexto

O sistema tem um backend e um frontend ([ADR 0002](0002-nestjs-em-camadas.md) e [ADR 0005](0005-react-vite.md)). O projeto é acadêmico e pequeno, e a entrega exige um repositório público com o código e a documentação. Manter dois repositórios separados dobraria a configuração de CI e espalharia a documentação.

Para os pacotes, as opções eram npm com workspaces, pnpm e npm sem workspaces. O pnpm é mais rápido e econômico em disco, mas é mais uma ferramenta para instalar e configurar na CI. Sem workspaces, os comandos e a CI ficariam duplicados para cada pasta.

## Decisão

Backend e frontend ficam no mesmo repositório, nas pastas `backend/` e `frontend/`, com a documentação em `docs/`. Os pacotes são gerenciados com npm, usando workspaces declarados no `package.json` da raiz.

## Consequências

- Um único lugar para código, documentação, CI e histórico.
- Uma mudança que afeta front e back fica em um único commit.
- Os comandos de back e front podem ser rodados a partir da raiz, e a CI instala tudo de uma vez.
- Não há ferramenta extra para instalar, pois o npm já vem com o Node.
- O npm é mais lento e usa mais disco que o pnpm.
