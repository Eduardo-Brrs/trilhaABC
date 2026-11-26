# ADR 0004: PostgreSQL como banco de dados

- **Status:** Aceito
- **Data:** 2026-11-25

## Contexto

O projeto de referência do professor usa SQLite, mas o SQLite não tem contas de usuário nem permissões, item avaliado pela disciplina de Banco de Dados. O documento de requisitos do grupo já define o PostgreSQL (RNF20).

## Decisão

O banco de dados é o PostgreSQL. No desenvolvimento, ele é instalado diretamente na máquina. Na CI, roda como serviço do GitHub Actions.

## Consequências

- Atende a todos os itens da disciplina de Banco de Dados, inclusive contas e permissões.
- Cada máquina de desenvolvimento precisa instalar e configurar o PostgreSQL.
- O uso de Docker para o banco fica como melhoria futura, caso sobre tempo.
