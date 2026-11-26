# ADR 0009: Uso de MCPs no desenvolvimento

- **Status:** Aceito
- **Data:** 2026-11-25

## Contexto

O desenvolvimento é feito com o Claude Code, que pode usar servidores MCP (Model Context Protocol) para acessar ferramentas externas. MCPs não fazem parte do sistema entregue, mas ajudam a evitar código com APIs desatualizadas, a gerar componentes de interface e a conferir as telas. Ligar todos de uma vez não é possível, porque alguns dependem de partes do projeto que ainda não existem.

## Decisão

São adotados os MCPs abaixo. Cada um é ligado quando sua dependência existir, adicionando a sua entrada ao arquivo `.mcp.json` versionado. Um MCP fora desta lista exige atualizar este ADR antes de ser ligado.

| MCP | Uso | Quando entra |
|---|---|---|
| Context7 | Documentação atualizada de NestJS, TypeORM, React e demais bibliotecas | Desde o início |
| shadcn/ui | Geração de componentes de interface | Quando o projeto React existir |
| Playwright | Conferir as telas contra os protótipos e ajudar a escrever os testes ponta a ponta | Quando existirem as primeiras telas |
| PostgreSQL | Conferir a trigger, a view e os dados | Opcional, depois que o banco existir, apenas em modo leitura e apenas no banco local |

## Consequências

- A configuração versionada documenta para os professores quais ferramentas de IA foram usadas.
- Os testes Playwright do projeto não dependem do MCP e rodam localmente e na CI.
- Cada MCP é mais um processo e mais permissões no ambiente de desenvolvimento, que o usuário precisa aprovar.
- Um MCP de banco com escrita poderia alterar dados sem passar pelos services, por isso fica restrito à leitura.
