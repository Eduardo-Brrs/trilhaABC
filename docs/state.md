# Estado atual

Atualizado em: 2026-11-27

Este arquivo guarda apenas o que não está em outro lugar. Mantenha-o com cerca de 30 linhas e retire o que estiver resolvido. O status de cada documento fica no próprio documento, e o histórico fica no Git.

## Onde paramos

- Entrega de Banco de Dados concluída: `docs/bd/TrilhaABC-entrega-banco-de-dados.pdf` (o usuário envia) e `docs/bd/trilhaabc.sql`.
- Specs 0001 (fundação) e 0002 (modelo de dados) implementadas, com CI verde. Backend NestJS 11, frontend React + Vite e o banco com migrations, entidades de todas as tabelas e 137 testes.
- Nenhuma funcionalidade (RF-01 a RF-10) implementada ainda.

## Próximos passos (foco em POO, entrega em 2026-12-01, com apresentação)

1. Escrever com o usuário as specs de RF-01 (login), RF-02 (profissionais) e RF-03 (turmas), seguindo o modelo do professor. Podem ser várias de uma vez.
2. Implementar cada spec só quando o usuário ativar o plan mode e pedir.
3. Depois de cada spec implementada, resumir os pilares de POO usados e onde estão no código (material de estudo e roteiro da apresentação).
4. São necessárias no mínimo 7 funcionalidades completas para a nota de POO.

## Pendências

- Deixar o repositório público (o usuário fará). É obrigatório na entrega de POO.
- Criar o `design.md` para guiar as telas. O shadcn/ui está com o preset padrão (Nova).
- Adaptar ao TypeScript a skill `seguranca-owasp` do professor e substituir as de Python e Django.
- As migrations leem os `.sql` de `src/migrations/sql/`, e o `tsc` não copia esses arquivos para `dist/`. Hoje rodam com ts-node; um deploy precisará copiar a pasta.
- 19 vulnerabilidades moderadas do `npm audit` em `glob` e `minimatch`, vindas do TypeORM 0.3 e de ferramentas de desenvolvimento.
