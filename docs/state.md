# Estado atual

Atualizado em: 2026-11-27

Este arquivo guarda apenas o que não está em outro lugar. Mantenha-o com cerca de 30 linhas e retire o que estiver resolvido. O status de cada documento fica no próprio documento, e o histórico fica no Git.

## Em andamento

- Specs 0001 e 0002 implementadas, com os critérios de aceite marcados.

## Próximos passos

1. Montar o documento da entrega de BD (PDF ou txt) a partir do `docs/bd/trilhaabc.sql` e do registro de uso de IA. Entrega hoje, 2026-11-27.
2. Specs de RF-01, RF-02 e RF-03.
3. Implementação, sempre iniciada pelo usuário em plan mode.

## Pendências

- O banco de desenvolvimento está com as migrations e sem o seed. Rode `psql "<DATABASE_URL_ADMIN>" -f backend/seed.sql` e digite a senha provisória do gestor.
- As migrations leem os `.sql` de `src/migrations/sql/`, e o `tsc` não copia esses arquivos para `dist/`. Hoje as migrations rodam com ts-node; um deploy precisará copiar a pasta.
- Criar o `design.md` para guiar as telas. O shadcn/ui está com o preset padrão (Nova).
- Adaptar ao TypeScript a skill `seguranca-owasp` do professor e substituir as de Python e Django.
- 19 vulnerabilidades moderadas do `npm audit` em `glob` e `minimatch`, vindas do TypeORM 0.3 e de ferramentas de desenvolvimento.
- Entrega de POO em 2026-12-01. O repositório precisa estar público na entrega.
