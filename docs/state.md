# Estado atual

Atualizado em: 2026-11-30

Este arquivo guarda apenas o que não está em outro lugar. Mantenha-o com cerca de 30 linhas e retire o que estiver resolvido. O status de cada documento fica no próprio documento, e o histórico fica no Git.

## Onde paramos

- Entrega de Banco de Dados concluída: `docs/bd/TrilhaABC.pdf` e `docs/bd/trilhaabc.sql`.
- Specs 0001 (fundação) e 0002 (modelo de dados) implementadas. Elas são base e não contam como funcionalidade.
- **Spec 0003 (RF-01, autenticação) implementada**: login, logout, expiração, bloqueio, troca da senha provisória, Guards de sessão e de perfis, menu lateral por perfil e a base visual do `frontend/design.md`. Testes com Jest, Supertest e Playwright (com axe), e o passo de Playwright na CI.
- Specs 0004 a 0012 (RF-02 a RF-10) escritas e aprovadas, ainda não implementadas.

## Próximos passos (foco em POO; prazo: 2026-11-30 às 23:59, com apresentação)

1. Implementar o bloco 2: Specs 0004 (profissionais) e 0005 (turmas), quando o usuário ativar o plan mode e pedir. Depois, os blocos 3 (0006 e 0007), 4 (0008 e 0009, que completa as 7 funcionalidades mínimas) e 5 (0010 a 0012).
2. A tela de Profissionais (0004) vira a referência do painel (`frontend/design.md`, seção 12). Cada spec acrescenta o seu item em `frontend/src/menu/itens-do-menu.ts`.
3. Sempre consultar o documento de requisitos e ler o `frontend/design.md` antes das telas.
4. Depois de cada spec implementada, resumir os pilares de POO e onde estão no código.

## Pendências

- MCPs Context7 e shadcn/ui ligados no `.mcp.json` (ADR 0009). Em cada máquina, aprove-os ao abrir o Claude Code. O do shadcn usa `sh -c`, que não roda no Windows. O Playwright MCP entra quando houver telas.
- O README pede o PostgreSQL 17, mas o segundo PC usa o 18 e funciona. Atualizar o README.

- Deixar o repositório público (o usuário fará). É obrigatório na entrega de POO.
- Adaptar ao TypeScript a skill `seguranca-owasp` do professor e substituir as de Python e Django.
- As migrations leem os `.sql` de `src/migrations/sql/`, e o `tsc` não copia esses arquivos para `dist/`. Hoje rodam com ts-node; um deploy precisará copiar a pasta.
- 19 vulnerabilidades moderadas do `npm audit` em `glob` e `minimatch`, vindas do TypeORM 0.3 e de ferramentas de desenvolvimento.
