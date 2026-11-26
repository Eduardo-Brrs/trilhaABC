# ADR 0013: shadcn/ui e Tailwind na interface

- **Status:** Aceito
- **Data:** 2026-11-25

## Contexto

O PRD exige interface em português, visual calmo e, nas telas de atividade, nenhum som ou vídeo automático e nenhuma animação piscando. Há bibliotecas de componentes prontos em React, e o [ADR 0009](0009-uso-de-mcps.md) prevê um MCP do shadcn/ui. A alternativa era deixar a escolha da biblioteca de interface para quando o frontend começasse.

## Decisão

A interface usa componentes shadcn/ui, estilizados com Tailwind CSS.

## Consequências

- Os componentes são copiados para o projeto e podem ser editados, o que facilita ajustar cores e animações às regras do PRD.
- Os componentes do shadcn/ui são acessíveis por padrão.
- A geração de componentes pode ser feita pelo MCP do shadcn/ui.
- Componentes copiados não recebem atualizações automáticas da biblioteca.
- Tailwind exige aprender a escrever estilos por classes utilitárias.
