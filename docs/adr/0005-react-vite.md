# ADR 0005: React com Vite no frontend

- **Status:** Aceito
- **Data:** 2026-11-25

## Contexto

O autor do projeto domina React, e há bibliotecas de componentes prontos em React, como o shadcn/ui. O backend é uma API separada ([ADR 0002](0002-nestjs-em-camadas.md)). O Next.js também foi considerado, mas duplicaria o papel de servidor.

## Decisão

O frontend é uma aplicação React separada, criada com Vite, que consome a API do backend.

## Consequências

- Build rápido e configuração simples.
- Front e back são dois projetos, com dois processos para rodar no desenvolvimento.
- Componentes prontos e animações precisam respeitar as regras de interface do PRD: visual calmo e, nas telas de atividade, nenhum som ou vídeo automático e nenhuma animação piscando.
