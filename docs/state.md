# Estado atual

Atualizado em: 2026-11-26

Este arquivo guarda apenas o que não está em outro lugar. Mantenha-o com cerca de 30 linhas e retire o que estiver resolvido. O status de cada documento fica no próprio documento, e o histórico fica no Git.

## Em andamento

- Implementação das Specs 0001 e 0002. Feitos: SQL do banco testado localmente, `docs/bd/trilhaabc.sql` da entrega, fundação do backend e do frontend e CI.
- Falta da Spec 0002: migrations TypeORM que leem os `.sql`, entidades de todas as tabelas e os testes Jest do banco.

## Próximos passos

1. Fase 3 do plano: migrations TypeORM, entidades e testes do banco.
2. Montar o documento da entrega de BD (PDF ou txt) a partir do `trilhaabc.sql` e do registro de uso de IA.
3. Specs de RF-01, RF-02 e RF-03.

## Pendências

- O banco de desenvolvimento foi montado pelo `npm run sql:aplicar`, sem a tabela de controle do TypeORM. Antes do primeiro `migration:run`, limpe o schema (`npm run sql:aplicar -- limpar`).
- Criar o `design.md` para guiar as telas. As specs descrevem só o comportamento.
- Adaptar ao TypeScript a skill `seguranca-owasp` do professor e substituir as de Python e Django.
- 19 vulnerabilidades moderadas do `npm audit` em `glob` e `minimatch`, vindas do TypeORM 0.3 e de ferramentas de desenvolvimento.
- Entrega de BD em 2026-11-27 e de POO em 2026-12-01. O repositório precisa estar público na entrega de POO.
