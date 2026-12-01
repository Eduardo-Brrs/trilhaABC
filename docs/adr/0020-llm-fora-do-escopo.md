# ADR 0020: LLM fora do escopo do MVP

- **Status:** Aceito
- **Data:** 2026-11-30

## Contexto

O documento de requisitos propõe duas funções com inteligência artificial: o assistente de IA (RF12), que responde às dúvidas do responsável com base no catálogo da escola, e as recomendações por IA (RF13), que sugerem quais atividades vinculadas à criança realizar primeiro. As duas dependem de um modelo de linguagem (LLM) externo.

Integrar um LLM ao MVP traria dois problemas:

- **Testes:** as respostas de um LLM variam a cada chamada e dependem de um serviço externo, o que impede testes automatizados com resultado previsível, localmente e na CI.
- **Custo:** cada chamada a um LLM é cobrada, e o projeto acadêmico não tem orçamento para isso.

## Decisão

O MVP não integra nenhum LLM. O assistente de IA (RF12) e as recomendações por IA (RF13) ficam fora do escopo e são registrados apenas na documentação: o [PRD](../prd/0001-trilhaabc.md) os lista fora do escopo, e o README mostra onde cada um entraria no sistema, com os dados que o MVP já guarda e o que faltaria.

## Consequências

- Todas as funcionalidades do MVP podem ser testadas com resultado previsível, e a CI não depende de serviço externo nem de chave de API.
- O projeto não tem custo de uso de LLM.
- O sistema fica sem uma das funções principais propostas no documento de requisitos: o responsável não recebe ajuda da IA nem recomendações.
- O MVP já guarda os dados que as recomendações usariam (vínculos, realizações com feedback e assuntos pendentes), o que reduz o trabalho de uma versão futura. O assistente exigiria tabelas novas no banco.
