import { AlternativasRepetidas } from '../excecoes/alternativas-repetidas';
import { CampoDoFormatoObrigatorio } from '../excecoes/campo-do-formato-obrigatorio';
import { LinkInvalido } from '../excecoes/link-invalido';
import { QuantidadeDeQuestoesInvalida } from '../excecoes/quantidade-de-questoes-invalida';
import { QuestaoSemRespostaCorreta } from '../excecoes/questao-sem-resposta-correta';
import { FORMATOS, type DadosDaAtividade, type DadosDaQuestao } from '../tipos';
import { FormatoDeAtividade } from './formato-de-atividade';
import { FormatoDinamica } from './formato-dinamica';
import { FormatoQuestoes } from './formato-questoes';
import { FormatoTexto } from './formato-texto';
import { FormatoVideo } from './formato-video';

const questao = (alternativas: [string, boolean][]): DadosDaQuestao => ({
  pergunta: 'Qual palavra começa com B?',
  alternativas: alternativas.map(([texto, correta]) => ({ texto, correta })),
});
const QUESTAO_OK = questao([
  ['Bola', true],
  ['Casa', false],
]);

function dados(extra: Partial<DadosDaAtividade> = {}): DadosDaAtividade {
  return {
    titulo: 'Sílabas com B',
    conteudoId: 1,
    formato: 'TEXTO',
    enunciado: 'Leia com a criança',
    texto: 'Texto da atividade',
    linkVideo: 'https://exemplo.com/video',
    questoes: [QUESTAO_OK],
    duracaoMinutos: 10,
    orientacoes: null,
    visibilidade: 'GERAL',
    criancaId: null,
    ...extra,
  };
}

describe('Formatos de atividade', () => {
  it('FormatoTexto e FormatoDinamica lançam CampoDoFormatoObrigatorio sem texto e apagam link e questões', () => {
    for (const formato of [new FormatoTexto(), new FormatoDinamica()]) {
      expect(() => formato.validar(dados({ texto: ' ' }))).toThrow(CampoDoFormatoObrigatorio);
      expect(formato.normalizar(dados())).toMatchObject({ linkVideo: null, questoes: [] });
    }
  });

  it('FormatoVideo lança CampoDoFormatoObrigatorio sem link e LinkInvalido com link http://, e apaga texto e questões', () => {
    const video = new FormatoVideo();
    expect(() => video.validar(dados({ linkVideo: null }))).toThrow(CampoDoFormatoObrigatorio);
    expect(() => video.validar(dados({ linkVideo: 'http://exemplo.com' }))).toThrow(LinkInvalido);
    expect(video.normalizar(dados())).toMatchObject({ texto: null, questoes: [] });
  });

  it('FormatoQuestoes lança QuantidadeDeQuestoesInvalida com 0 ou 6 questões e com 1 ou 5 alternativas', () => {
    const questoes = new FormatoQuestoes();
    for (const lista of [[], Array(6).fill(QUESTAO_OK)]) {
      expect(() => questoes.validar(dados({ questoes: lista }))).toThrow(
        QuantidadeDeQuestoesInvalida,
      );
    }
    const uma = questao([['Bola', true]]);
    const cinco = questao([
      ['A', true],
      ['B', false],
      ['C', false],
      ['D', false],
      ['E', false],
    ]);
    for (const q of [uma, cinco]) {
      expect(() => questoes.validar(dados({ questoes: [q] }))).toThrow(
        QuantidadeDeQuestoesInvalida,
      );
    }
  });

  it('FormatoQuestoes lança QuestaoSemRespostaCorreta sem correta ou com duas corretas', () => {
    const questoes = new FormatoQuestoes();
    for (const q of [
      questao([
        ['Bola', false],
        ['Casa', false],
      ]),
      questao([
        ['Bola', true],
        ['Casa', true],
      ]),
    ]) {
      expect(() => questoes.validar(dados({ questoes: [q] }))).toThrow(QuestaoSemRespostaCorreta);
    }
  });

  it('FormatoQuestoes lança AlternativasRepetidas para "Bola" e "bóla" na mesma questão', () => {
    const repetidas = questao([
      ['Bola', true],
      ['bóla', false],
    ]);
    expect(() => new FormatoQuestoes().validar(dados({ questoes: [repetidas] }))).toThrow(
      AlternativasRepetidas,
    );
  });

  it('FormatoQuestoes aceita questões válidas e apaga texto e link', () => {
    const questoes = new FormatoQuestoes();
    expect(() => questoes.validar(dados())).not.toThrow();
    expect(questoes.normalizar(dados())).toMatchObject({ texto: null, linkVideo: null });
  });

  it('as quatro herdam de FormatoDeAtividade, e cada formato é atendido por exatamente uma delas', () => {
    const todos = [
      new FormatoTexto(),
      new FormatoQuestoes(),
      new FormatoDinamica(),
      new FormatoVideo(),
    ];
    for (const formato of todos) expect(formato).toBeInstanceOf(FormatoDeAtividade);
    for (const formato of FORMATOS) {
      expect(todos.filter((f) => f.atende(formato))).toHaveLength(1);
    }
  });
});
