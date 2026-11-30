# design.md — Trilha ABC (frontend)

Guia visual obrigatório para qualquer tela do `frontend/`. Leia antes de criar ou alterar um componente.

**Prioridade:** este arquivo > padrões do shadcn > plugin `frontend-design` > gosto pessoal.
Se algo aqui conflitar com uma sugestão de plugin ou de componente pronto, vale este arquivo.

Base: RNF-07 (visual calmo, cores de baixa saturação, letras grandes nas atividades; nada de som, vídeo automático ou animação piscando).

---

## 1. Princípios

1. **Calmo antes de bonito.** Público: crianças com TEA (4 a 8 anos) e os adultos que acompanham. Nada pode competir pela atenção.
2. **É um sistema, não uma landing page.** Telas densas e orientadas a tarefa. Sem hero, sem seções de marketing.
3. **Dois contextos com regras diferentes:**
   - **Painel** (gestor, professor, responsável): denso, com tabelas e menu lateral. Fonte Lexend.
   - **Atividade** (criança): uma coisa por tela, letra grande e alvos grandes. Fonte Andika.
4. **Decisão concreta vence adjetivo.** Use os tokens abaixo. Nunca invente cor, raio ou sombra fora deles.
5. **Siga a estrutura dos protótipos** do documento de requisitos (um por RF). O design.md define o estilo. O layout vem do protótipo.

---

## 2. Cores

Paleta "sálvia e areia". Só modo claro.

| Papel | Hex | Uso |
|---|---|---|
| Primária | `#4F7466` | Botão principal, item ativo do menu, seleção, links, anel de foco |
| Primária hover | `#42635A` | Hover do botão principal |
| Destaque (areia) | `#E9DDC4` | Feedback positivo na atividade, realces raros |
| Texto sobre destaque | `#6B5A35` | Texto em cima do destaque |
| Fundo da página | `#F6F4EF` | `body` |
| Superfície | `#FFFFFF` | Cards, tabelas, inputs, menu lateral |
| Neutro suave | `#EEEBE4` | Hover de linha/ghost, `secondary`, `muted`, fundo de skeleton |
| Borda | `#E2DED5` | Toda borda e divisória |
| Texto | `#2A2E2B` | Texto principal |
| Texto secundário | `#636963` | Legendas, metadados, placeholder |
| Sucesso | `#5E8A5A` | Ícone e borda de status positivo |
| Sucesso texto | `#3F6B3C` | Texto de status positivo |
| Aviso | `#B5893A` | Ícone e borda de aviso |
| Aviso texto | `#7A5A1E` | Texto de aviso |
| Erro | `#A9554A` | Botão destrutivo, borda de campo inválido |
| Erro texto | `#8A4036` | Mensagem de erro, texto de status negativo |

**Regras de cor**
- Status em badge ou alerta: fundo = cor base a 12% (`/12`), borda = cor base a 35%, **texto = a versão "texto"**. A cor base pura como texto não passa AA sobre fundo claro.
- Uma cor de status nunca aparece sozinha: sempre com texto ("Concluída", "Atrasada").
- **Vermelho nunca aparece na tela da criança.** Resposta errada usa borda neutra e texto de incentivo.
- Proibido: gradientes, cores fora da tabela, `bg-blue-*`/`text-red-*` e afins direto no componente. Toda cor sai das variáveis.

### 2.1 Variáveis (Tailwind v4 + shadcn)

As cores mudam **só** em `src/index.css`. Substitua o bloco `:root` do shadcn por este e **remova o bloco `.dark`**:

```css
:root {
  --radius: 0.5rem;

  --background: #F6F4EF;
  --foreground: #2A2E2B;
  --card: #FFFFFF;
  --card-foreground: #2A2E2B;
  --popover: #FFFFFF;
  --popover-foreground: #2A2E2B;

  --primary: #4F7466;
  --primary-foreground: #FFFFFF;
  --secondary: #EEEBE4;
  --secondary-foreground: #2A2E2B;
  --muted: #EEEBE4;
  --muted-foreground: #636963;
  --accent: #EEEBE4;            /* hover de ghost/menu no shadcn: neutro, NÃO areia */
  --accent-foreground: #2A2E2B;
  --destructive: #A9554A;

  --border: #E2DED5;
  --input: #E2DED5;
  --ring: #4F7466;

  /* tokens próprios */
  --primary-hover: #42635A;
  --highlight: #E9DDC4;
  --highlight-foreground: #6B5A35;
  --success: #5E8A5A;
  --success-foreground: #3F6B3C;
  --warning: #B5893A;
  --warning-foreground: #7A5A1E;
  --destructive-foreground: #8A4036;
}
```

No `@theme inline` que o shadcn já criou, mantenha o que existe e acrescente:

```css
@theme inline {
  --color-primary-hover: var(--primary-hover);
  --color-highlight: var(--highlight);
  --color-highlight-foreground: var(--highlight-foreground);
  --color-success: var(--success);
  --color-success-foreground: var(--success-foreground);
  --color-warning: var(--warning);
  --color-warning-foreground: var(--warning-foreground);
  --color-destructive-foreground: var(--destructive-foreground);

  --font-sans: "Lexend", system-ui, sans-serif;
  --font-atividade: "Andika", system-ui, sans-serif;
}
```

---

## 3. Tipografia

- Remover a Geist (pacote e import).
- Instalar e importar no `main.tsx`: `@fontsource/lexend/400.css`, `@fontsource/lexend/500.css`, `@fontsource/andika/400.css`. Sem Google Fonts.
- **Pesos:** só 400 e 500. Nada de `font-bold`/`font-semibold`.

**Painel (Lexend, `font-sans`)**

| Uso | Classe |
|---|---|
| Título da página | `text-2xl font-medium` |
| Título de seção | `text-lg font-medium` |
| Corpo, células de tabela, inputs | `text-base` (16px) |
| Metadado, legenda | `text-sm text-muted-foreground` |
| Mínimo absoluto | `text-xs` (12px), só em badge |

**Atividade (Andika, `font-atividade`)**

| Uso | Tamanho |
|---|---|
| Enunciado | `text-3xl` (30px), `leading-snug` |
| Texto da alternativa | mín. `text-3xl` |
| Progresso ("Questão 2 de 5") | `text-lg text-muted-foreground` |
| Feedback e botões | `text-xl` |
| Nada abaixo de | 18px |

---

## 4. Forma, espaço e profundidade

- **Raio:** `--radius: 0.5rem`. Controles (botão, input, badge) usam `rounded-lg` (8px). Cards, tabelas e alternativas da atividade usam `rounded-xl` (12px). Nada de `rounded-2xl`/`rounded-3xl`.
- **Bordas:** `border` de 1px em `border-border`. É a borda, não a sombra, que separa as superfícies.
- **Sombra:** nenhuma em card, tabela ou botão. Só Popover, DropdownMenu e Dialog usam `shadow-md`.
- **Espaço:** escala do Tailwind. Use só `2, 3, 4, 6, 8` (8/12/16/24/32px). Padding da página `p-6`, entre seções `space-y-6`, dentro de card `p-4`.
- **Nada de card dentro de card.**

---

## 5. Movimento

O shadcn usa `tw-animate-css`. Ao adicionar qualquer componente (Dialog, Popover, DropdownMenu, Select, Sheet, Tooltip, Accordion):

- **remova** as classes `zoom-in-*`, `zoom-out-*` e `slide-in-from-*`/`slide-out-to-*`;
- **mantenha** só `fade-in-0`/`fade-out-0`, com `duration-150`.

Proibido: `animate-pulse`, `animate-bounce`, `animate-ping`, confete, contadores animados, parallax e qualquer coisa piscando. O Skeleton do shadcn usa `animate-pulse`: troque por um bloco estático `bg-muted`.

Na tela da criança: sem spinner girando. Use o texto estático "Carregando…".

No `index.css`:

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
```

---

## 6. Layout

### 6.1 Painel
- **Menu lateral fixo** de 240px, fundo `bg-card`, borda à direita. Item ativo: `bg-primary/10 text-primary`. Inativos: `text-muted-foreground`.
- **Cabeçalho da página:** título à esquerda e no máximo **uma** ação primária à direita.
- **Listas são tabelas** (`Table` do shadcn) dentro de um container `rounded-xl border bg-card`. As linhas são separadas por borda, nunca por cards.
- **Formulários** em uma coluna, `max-w-xl`, com label sempre visível acima do campo.
- **Uma ação primária por tela.** As outras usam `outline` ou `ghost`.
- Alvo: desktop e tablet (largura mín. 768px). Mobile está fora do escopo.

### 6.2 Atividade (criança)
- **Tela cheia, sem menu lateral.** Topo mínimo: nome da atividade, "Questão X de Y" e um botão discreto "Sair".
- **Uma questão por tela.** Sem cronômetro visível.
- **Alternativas:** grid de 2 colunas, `gap-4`, cada uma com `min-h-24` (96px), `rounded-xl border-2 bg-card`.
  - Selecionada: `border-[3px] border-primary`.
  - Alvo de toque nunca menor que 64px.
- **Feedback de acerto:** faixa `bg-highlight text-highlight-foreground rounded-lg p-3 text-xl`, ex.: "Muito bem! Vamos para a próxima."
- **Feedback de erro:** sem vermelho e sem ícone de X. Alternativa com borda neutra e texto "Vamos tentar de novo."
- **Botão Continuar:** largura total, `h-16 text-xl rounded-xl`, primária.

---

## 7. Componentes — referência

**Botões**

| Variante | Quando |
|---|---|
| `default` (primária) | A ação principal da tela. Uma por tela |
| `outline` | Ações secundárias, Cancelar |
| `ghost` | Ações em linha de tabela, menu |
| `destructive` | Só excluir ou inativar, sempre com confirmação |

Sem botão desabilitado sem explicação. Se a ação não pode acontecer, mostre o motivo ao lado.

**Badge de status**

| Status | Classes |
|---|---|
| Concluída / Ativo | `bg-success/12 border-success/35 text-success-foreground` |
| Pendente | `bg-warning/12 border-warning/35 text-warning-foreground` |
| Atrasada | `bg-destructive/12 border-destructive/35 text-destructive-foreground` |
| Inativo / Rascunho | `bg-muted text-muted-foreground` |

Base: `inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium`.

**Ícones:** só `lucide-react`. 16px no painel, 24px na atividade. Entram só quando carregam significado (ação, status). Botão só com ícone exige `aria-label`. Nada de ícone decorativo ao lado de todo título.

---

## 8. Textos

- Português, frases curtas, sentence case ("Vincular atividade", não "Vincular Atividade").
- **Botões começam com verbo**, 1 a 3 palavras.
- **Erros dizem o que houve e o que fazer:** "Esse CPF já está cadastrado nesta escola. Confira o número." Nunca mostre mensagem crua da API.
- **Estados vazios são específicos:** "Nenhuma atividade vinculada ao Lucas ainda", seguido da ação "Vincular atividade".
- **Dados de exemplo realistas:** nomes brasileiros, turmas e séries do sistema (Pré I a 3º ano). Sem "Lorem ipsum" e sem "John Doe".
- Sem frases de marketing ("Bem-vindo à sua jornada", "Transforme o aprendizado").
- Exclamação só no feedback para a criança.

---

## 9. Acessibilidade

- Contraste mínimo AA (4,5:1 para texto). Os pares da seção 2 já passam. Não crie pares novos sem conferir.
- Foco visível em tudo: `focus-visible:ring-2 ring-ring ring-offset-2`.
- Todo input tem `<Label>`. Placeholder não substitui label.
- `eslint-plugin-jsx-a11y-x` no lint (fork do `eslint-plugin-jsx-a11y`, com as mesmas regras e suporte ao ESLint 10, decidido pelo grupo em 2026-11-30) e `@axe-core/playwright` nos testes de ponta a ponta.

---

## 10. Proibido (checklist rápido)

- [ ] Gradiente (de fundo ou de texto), glassmorphism, blur
- [ ] Roxo, índigo ou qualquer cor fora da seção 2
- [ ] Emoji no lugar de ícone, ✨ ou ícones de "IA"
- [ ] Seção hero, grid de 3 cards iguais, card dentro de card
- [ ] Sombra em card, botão ou tabela
- [ ] `rounded-2xl` ou maior
- [ ] `font-bold`/`font-semibold`, Inter, Geist
- [ ] Animação além de fade de até 150 ms
- [ ] Classes `dark:` e bloco `.dark`
- [ ] Vermelho, som, cronômetro ou animação na tela da criança
- [ ] Texto genérico, Lorem ipsum, mais de uma ação primária por tela

---

## 11. Como trabalhar (Claude Code)

1. Antes de uma tela, leia este arquivo e o protótipo do RF correspondente.
2. A **primeira tela** (lista de crianças) vira a referência. As próximas telas do painel seguem o padrão dela.
3. Componentes do shadcn: adicione pelo MCP do shadcn e **ajuste na hora** (seção 5: remover zoom e slide; seção 2: cores só por variável).
4. Ao terminar uma tela, abra no navegador (Playwright MCP), tire um print e confira contra este arquivo e o protótipo. Liste as violações da seção 10 antes de dar a tela como pronta.

---

## 12. Decisões sobre conflitos (2026-11-30)

Ao ler este arquivo, a IA apontou conflitos com o PRD, o documento de requisitos e as specs. O grupo decidiu, e estas decisões valem sobre o texto acima:

- **Layout do painel:** vale este arquivo, com menu lateral fixo e formulários em uma coluna (`max-w-xl`). Do protótipo de cada RF ficam os campos, os blocos e a ordem, não o menu no topo nem as colunas.
- **Atividade de Questões:** vale a Spec 0011. O responsável marca a resposta sem feedback de certo ou errado, com "Questão anterior", "Próxima questão" e "Concluir atividade", e a tela não recebe qual é a resposta correta. A faixa de acerto, o "Vamos tentar de novo" e o botão Continuar da seção 6.2 não são usados. O estilo da seção 6.2 (Andika, letras grandes, alternativas em grid) vale.
- **Tempo:** nenhum tempo aparece durante a atividade. O tempo é medido e aparece apenas na tela de feedback do responsável e no acompanhamento da escola.
- **Mensagens de erro:** valem as mensagens do documento de requisitos, que a API devolve prontas para o usuário. "Mensagem crua" é um erro técnico, que nunca aparece: vira a mensagem da RG13.
- **Listas vazias:** listagens com pesquisa usam "Nenhum registro encontrado" (RG09), e as mensagens específicas que o documento já tem continuam (ex.: "Nenhuma atividade realizada"). Nenhuma mensagem nova sem aprovação do grupo.
- **Tela de referência (seção 11):** a primeira tela de cadastro com lista, Profissionais (Spec 0004), vira o padrão do painel, no lugar da lista de crianças.
