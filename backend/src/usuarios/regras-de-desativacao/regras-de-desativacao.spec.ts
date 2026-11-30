import { ConfirmacaoDeAlteracaoDeGuarda } from '../excecoes/confirmacao-de-alteracao-de-guarda';
import { UltimoResponsavelDaCrianca } from '../excecoes/ultimo-responsavel-da-crianca';
import { MOTIVOS_RESPONSAVEL } from '../tipos';
import { DesativacaoPadrao } from './desativacao-padrao';
import { DesativacaoPorAlteracaoDeGuarda } from './desativacao-por-alteracao-de-guarda';
import { RegraDeDesativacao } from './regra-de-desativacao';

const lucas = { id: 1, nome: 'Lucas Silva' };

describe('Regras de desativação', () => {
  const padrao = new DesativacaoPadrao();
  const guarda = new DesativacaoPorAlteracaoDeGuarda();

  it('DesativacaoPadrao lança UltimoResponsavelDaCrianca quando alguma criança ficaria sem responsável ativo e devolve lista vazia quando todas têm outro', () => {
    expect(() =>
      padrao.verificar({ criancasSemOutroResponsavel: [lucas], confirmado: false }),
    ).toThrow(UltimoResponsavelDaCrianca);
    expect(padrao.verificar({ criancasSemOutroResponsavel: [], confirmado: false })).toEqual([]);
  });

  it('DesativacaoPorAlteracaoDeGuarda lança ConfirmacaoDeAlteracaoDeGuarda com a lista sem confirmação e devolve as crianças com a confirmação', () => {
    let erro: unknown;
    try {
      guarda.verificar({ criancasSemOutroResponsavel: [lucas], confirmado: false });
    } catch (e) {
      erro = e;
    }
    expect(erro).toBeInstanceOf(ConfirmacaoDeAlteracaoDeGuarda);
    expect((erro as ConfirmacaoDeAlteracaoDeGuarda).criancas).toEqual([lucas]);
    expect((erro as Error).message).toContain('Lucas Silva');
    expect(guarda.verificar({ criancasSemOutroResponsavel: [lucas], confirmado: true })).toEqual([
      lucas,
    ]);
  });

  it('as duas regras herdam de RegraDeDesativacao, e cada motivo é atendido por exatamente uma delas', () => {
    expect(padrao).toBeInstanceOf(RegraDeDesativacao);
    expect(guarda).toBeInstanceOf(RegraDeDesativacao);
    for (const motivo of MOTIVOS_RESPONSAVEL) {
      expect([padrao, guarda].filter((regra) => regra.atende(motivo))).toHaveLength(1);
    }
  });
});
