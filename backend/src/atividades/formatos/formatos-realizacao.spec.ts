import { RespostasInvalidas } from '../excecoes/respostas-invalidas';
import type { QuestaoGravada } from '../tipos';
import { FormatoDinamica } from './formato-dinamica';
import { FormatoQuestoes } from './formato-questoes';
import { FormatoTexto } from './formato-texto';
import { FormatoVideo } from './formato-video';

// Duas questões: na 1, a alternativa 10 é a correta; na 2, a 21.
const questoes: QuestaoGravada[] = [
  {
    id: 1,
    ordem: 1,
    pergunta: 'Qual começa com B?',
    alternativas: [
      { id: 10, ordem: 1, texto: 'Bola', correta: true },
      { id: 11, ordem: 2, texto: 'Casa', correta: false },
    ],
  },
  {
    id: 2,
    ordem: 2,
    pergunta: 'Qual começa com C?',
    alternativas: [
      { id: 20, ordem: 1, texto: 'Dado', correta: false },
      { id: 21, ordem: 2, texto: 'Cama', correta: true },
    ],
  },
];

describe('Formatos na realização', () => {
  const formatoQuestoes = new FormatoQuestoes();

  it('FormatoQuestoes.contarAcertos conta as corretas sobre o total, e uma questão sem resposta conta como não acertada', () => {
    expect(
      formatoQuestoes.contarAcertos(questoes, [
        { questaoId: 1, alternativaId: 10 },
        { questaoId: 2, alternativaId: 20 },
      ]),
    ).toEqual({ acertos: 1, total: 2 });
    expect(formatoQuestoes.contarAcertos(questoes, [{ questaoId: 2, alternativaId: 21 }])).toEqual({
      acertos: 1,
      total: 2,
    });
  });

  it('FormatoQuestoes.validarRespostas lança RespostasInvalidas para questão de outra atividade, alternativa de outra questão e duas respostas na mesma questão', () => {
    for (const respostas of [
      [{ questaoId: 9, alternativaId: 10 }],
      [{ questaoId: 1, alternativaId: 21 }],
      [
        { questaoId: 1, alternativaId: 10 },
        { questaoId: 1, alternativaId: 11 },
      ],
    ]) {
      expect(() => formatoQuestoes.validarRespostas(questoes, respostas)).toThrow(
        RespostasInvalidas,
      );
    }
    expect(() =>
      formatoQuestoes.validarRespostas(questoes, [{ questaoId: 1, alternativaId: 10 }]),
    ).not.toThrow();
  });

  it('os outros três formatos devolvem null em contarAcertos e lançam RespostasInvalidas se vier resposta', () => {
    for (const formato of [new FormatoTexto(), new FormatoDinamica(), new FormatoVideo()]) {
      expect(formato.contarAcertos([], [])).toBeNull();
      expect(() => formato.validarRespostas([], [])).not.toThrow();
      expect(() => formato.validarRespostas([], [{ questaoId: 1, alternativaId: 10 }])).toThrow(
        RespostasInvalidas,
      );
    }
  });
});
