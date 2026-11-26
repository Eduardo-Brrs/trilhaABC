# ADR 0015: Exceções de domínio convertidas no controller com try/catch

- **Status:** Aceito
- **Data:** 2026-11-25

## Contexto

O projeto de referência do professor ([labiv20262](https://github.com/own4rd/labiv20262)) define que os services comunicam falhas por exceções de domínio e que a view as converte em respostas HTTP, com `try/except` e preservando a causa (`raise Http404 from exc`).

No NestJS, a alternativa era um filtro de exceção global (`ExceptionFilter`), que mapearia cada classe de exceção de domínio para um status HTTP, deixando os controllers mais curtos.

## Decisão

Os services lançam exceções de domínio, declaradas no próprio módulo. Cada controller captura essas exceções com `try/catch` e as converte nas exceções HTTP do NestJS, preservando a causa, como no modelo do professor. Exceções inesperadas não são capturadas e seguem para o tratamento padrão do NestJS.

## Consequências

- O fluxo de erro fica explícito em cada rota, como no modelo do professor.
- Os services não conhecem HTTP.
- O mesmo bloco de conversão se repete em vários controllers.
- Uma exceção de domínio esquecida em um controller chega ao usuário como erro 500, então cada caminho de erro previsto na spec precisa de teste.
