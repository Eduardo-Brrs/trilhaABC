# Estado atual

Atualizado em: 2026-11-30

Este arquivo guarda apenas o que não está em outro lugar. Mantenha-o com cerca de 30 linhas e retire o que estiver resolvido. O status de cada documento fica no próprio documento, e o histórico fica no Git.

## Onde paramos

- Entrega de Banco de Dados concluída: `docs/bd/TrilhaABC.pdf` (o usuário envia) e `docs/bd/trilhaabc.sql`.
- Specs 0001 (fundação) e 0002 (modelo de dados) implementadas, com CI verde. Backend NestJS 11, frontend React + Vite e o banco com migrations, entidades de todas as tabelas e 137 testes.
- Nenhuma funcionalidade (RF-01 a RF-10) implementada ainda. As Specs 0001 e 0002 são base (fundação e banco), não contam como funcionalidade.

## Próximos passos (foco em POO; prazo: 2026-11-30 às 23:59, com apresentação)

1. Todas as specs estão escritas e aprovadas: 0003 a 0012 cobrem RF-01 a RF-10. Nenhuma foi implementada ainda.
2. Implementar em ordem (0003 → 0012), pois cada spec depende das anteriores, quando o usuário ativar o plan mode e pedir (ex.: "implemente a spec 0003"). Sempre consultar o documento de requisitos.
3. O usuário vai adicionar um `design.md` antes da primeira tela (Spec 0003).
4. Depois de cada spec implementada, resumir os pilares de POO e onde estão no código.

## Pendências

- MCPs Context7 e shadcn/ui ligados no `.mcp.json` (ADR 0009). Em cada máquina, aprove-os ao abrir o Claude Code. O do shadcn usa `sh -c`, que não roda no Windows. O Playwright MCP entra quando houver telas.
- O README pede o PostgreSQL 17, mas o segundo PC usa o 18 e funciona. Atualizar o README.

- Deixar o repositório público (o usuário fará). É obrigatório na entrega de POO.
- O usuário vai adicionar o `design.md` para guiar as telas. O shadcn/ui está com o preset padrão (Nova).
- Adaptar ao TypeScript a skill `seguranca-owasp` do professor e substituir as de Python e Django.
- As migrations leem os `.sql` de `src/migrations/sql/`, e o `tsc` não copia esses arquivos para `dist/`. Hoje rodam com ts-node; um deploy precisará copiar a pasta.
- 19 vulnerabilidades moderadas do `npm audit` em `glob` e `minimatch`, vindas do TypeORM 0.3 e de ferramentas de desenvolvimento.
