# Estado atual

Atualizado em: 2026-12-02

Este arquivo guarda apenas o que não está em outro lugar. Mantenha-o com cerca de 30 linhas e retire o que estiver resolvido. O status de cada documento fica no próprio documento, e o histórico fica no Git.

## Onde paramos

- Entrega de Banco de Dados concluída: `docs/bd/TrilhaABC.pdf` e `docs/bd/trilhaabc.sql`.
- **As 11 funcionalidades do PRD (RF-01 a RF-11) estão implementadas** (Specs 0003 a 0013), com testes Jest, Supertest e Playwright e a CI verde. O ciclo completo dos critérios de conclusão do PRD funciona pelo navegador: cadastros pelo gestor, conteúdo pelo professor, atividade e vínculo pelo cuidador, realização com feedback pelo responsável e acompanhamento pela escola.

## Próximos passos

1. Entrega de POO feita (repositório público em https://github.com/Eduardo-Brrs/trilhaABC). Falta a apresentação: o roteiro segue os critérios (arquitetura em camadas e pilares de POO) e usa a `docs/arquitetura.md` (exemplos conferidos com o código em 2026-12-02) e a tabela de pilares do README. Os exemplos principais são `FormatoDeAtividade` e `VisibilidadeDeCriancas` (polimorfismo), `CadastroDeUsuarioService` e `ErroDeDominio` (herança), `UsuarioAutenticado` (encapsulamento), os contratos em classe abstrata (abstração e injeção de dependência) e o `arquitetura.spec.ts`, que cobra as camadas na CI.
2. Opcionais, só se sobrar tempo e com decisão do usuário: Docker e deploy (exigem ADR), página de apresentação do sistema (exige requisito no PRD, spec e exceção no `design.md`).

## Pendências

- MCPs Context7 e shadcn/ui ligados no `.mcp.json` (ADR 0009). Em cada máquina, aprove-os ao abrir o Claude Code. O do shadcn usa `sh -c`, que não roda no Windows. O Playwright MCP entra quando houver telas.

- Adaptar ao TypeScript a skill `seguranca-owasp` do professor e substituir as de Python e Django.
- As migrations leem os `.sql` de `src/migrations/sql/`, e o `tsc` não copia esses arquivos para `dist/`. Hoje rodam com ts-node; um deploy precisará copiar a pasta.
- 19 vulnerabilidades moderadas do `npm audit` em `glob` e `minimatch`, vindas do TypeORM 0.3 e de ferramentas de desenvolvimento.
