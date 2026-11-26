# Estado atual

Atualizado em: 2026-11-25

Este arquivo guarda apenas o que não está em outro lugar. Mantenha-o com cerca de 30 linhas e retire o que estiver resolvido. O status de cada documento fica no próprio documento, e o histórico fica no Git.

## Em andamento

- Spec 0001 (fundação) escrita, aguardando revisão. ADRs 0017 e 0018 com status Proposto. PRD 0001 com status Proposto.
- Decisões já tomadas para a Spec 0002: só tabelas do MVP, sem RLS, chaves `IDENTITY`, `profissional_perfil`, listas de Conteúdo e Estado em tabelas com FK, `ON DELETE RESTRICT` (exceto exclusões do PRD), seed SQL separado e auditoria em `historico_nivel_crianca`.

## Próximos passos

1. Spec 0002: modelo de dados do MVP, com trigger, view, índice, contas e permissões e seed.
2. Specs de RF-01, RF-02 e RF-03.
3. Implementação, sempre iniciada pelo usuário em plan mode.

## Pendências

- Criar o `design.md` para guiar as telas (no Claude do navegador ou por protótipo, a decidir). As specs descrevem só o comportamento.
- Adaptar ao TypeScript a skill `seguranca-owasp` do professor e substituir as de Python e Django.
- Colocar o `psql` do PostgreSQL 17 no PATH (o serviço já está instalado e rodando).
- Entrega de BD em 2026-11-27 e de POO em 2026-12-01. O repositório precisa estar público na entrega de POO.
