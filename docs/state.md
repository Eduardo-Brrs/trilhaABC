# Estado atual

Atualizado em: 2026-11-30

Este arquivo guarda apenas o que não está em outro lugar. Mantenha-o com cerca de 30 linhas e retire o que estiver resolvido. O status de cada documento fica no próprio documento, e o histórico fica no Git.

## Onde paramos

- Entrega de Banco de Dados concluída: `docs/bd/TrilhaABC.pdf` e `docs/bd/trilhaabc.sql`.
- **As 11 funcionalidades do PRD (RF-01 a RF-11) estão implementadas** (Specs 0003 a 0013), com testes Jest, Supertest e Playwright e a CI verde. O ciclo completo dos critérios de conclusão do PRD funciona pelo navegador: cadastros pelo gestor, conteúdo pelo professor, atividade e vínculo pelo cuidador, realização com feedback pelo responsável e acompanhamento pela escola.

## Próximos passos (entrega de POO em 2026-12-01, com apresentação)

1. README da entrega pronto. Reiniciar o banco de desenvolvimento (só escola, primeiro gestor e listas padrão) e deixar o repositório público no GitHub.
2. Preparar a apresentação: os resumos de POO de cada spec estão na conversa de 2026-11-30 e podem virar um roteiro. Os exemplos principais são `RegraDePerfil`, `RegraDeDesativacao`, `VisibilidadeDeCriancas` e `FormatoDeAtividade` e `QuadroDoPerfil` (polimorfismo), `CadastroDeUsuarioService` (herança), `UsuarioAutenticado` (encapsulamento) e os contratos em classe abstrata (abstração e injeção de dependência).
3. Opcionais, só se sobrar tempo e com decisão do usuário: Docker e deploy (exigem ADR), página de apresentação do sistema (exige requisito no PRD, spec e exceção no `design.md`).

## Pendências

- MCPs Context7 e shadcn/ui ligados no `.mcp.json` (ADR 0009). Em cada máquina, aprove-os ao abrir o Claude Code. O do shadcn usa `sh -c`, que não roda no Windows. O Playwright MCP entra quando houver telas.
- O README pede o PostgreSQL 17, mas o segundo PC usa o 18 e funciona. Atualizar o README.

- Deixar o repositório público (o usuário fará). É obrigatório na entrega de POO.
- Adaptar ao TypeScript a skill `seguranca-owasp` do professor e substituir as de Python e Django.
- As migrations leem os `.sql` de `src/migrations/sql/`, e o `tsc` não copia esses arquivos para `dist/`. Hoje rodam com ts-node; um deploy precisará copiar a pasta.
- 19 vulnerabilidades moderadas do `npm audit` em `glob` e `minimatch`, vindas do TypeORM 0.3 e de ferramentas de desenvolvimento.
