import { CriancasFalsas, criancaFalsa } from '../../test/falsos/criancas-falsas';
import { RespostasInvalidas } from '../atividades/excecoes/respostas-invalidas';
import { FormatoDinamica } from '../atividades/formatos/formato-dinamica';
import { FormatoQuestoes } from '../atividades/formatos/formato-questoes';
import { FormatoTexto } from '../atividades/formatos/formato-texto';
import { FormatoVideo } from '../atividades/formatos/formato-video';
import { UsuarioAutenticado } from '../auth/usuario-autenticado';
import { CriancaNaoEncontrada } from '../criancas/excecoes/crianca-nao-encontrada';
import { VisibilidadeResponsavel } from '../criancas/visibilidade/visibilidade-responsavel';
import { AtividadeNaoDisponivel } from './excecoes/atividade-nao-disponivel';
import { EstadoInvalido } from './excecoes/estado-invalido';
import { InicioInvalido } from './excecoes/inicio-invalido';
import { PreparacaoNaoConfirmada } from './excecoes/preparacao-nao-confirmada';
import { RealizacaoRepositorio } from './realizacao.repositorio';
import { RealizacaoService, type DadosDaRealizacao } from './realizacao.service';
import type { AtividadeParaRealizar, AtividadePendente, DadosDoRegistro } from './tipos';

// Atividade 1 (Questões) pendente para a criança 1; estados 5 e 6.
class RealizacoesFalsas extends RealizacaoRepositorio {
  registros: DadosDoRegistro[] = [];
  async atividadesPendentes(): Promise<AtividadePendente[]> {
    return [];
  }
  async atividadeParaRealizar(criancaId: number, atividadeId: number) {
    if (criancaId !== 1 || atividadeId !== 1) return null;
    const atividade: AtividadeParaRealizar = {
      id: 1,
      titulo: 'Descobrindo a letra A',
      formato: 'QUESTOES',
      enunciado: 'Escolha',
      texto: null,
      linkVideo: null,
      orientacoes: null,
      duracaoMinutos: 10,
      questoes: [
        {
          id: 1,
          ordem: 1,
          pergunta: 'Qual começa com A?',
          alternativas: [
            { id: 10, ordem: 1, texto: 'Abelha', correta: true },
            { id: 11, ordem: 2, texto: 'Bola', correta: false },
          ],
        },
      ],
    };
    return atividade;
  }
  async estadosAtivos() {
    return [
      { id: 5, nome: 'Calma' },
      { id: 6, nome: 'Animada' },
    ];
  }
  async registrar(dados: DadosDoRegistro): Promise<number> {
    this.registros.push(dados);
    return 1;
  }
}

const responsavel = (responsavelId: number) =>
  new UsuarioAutenticado({
    id: 1,
    escolaId: 1,
    nome: 'Maria Silva',
    deveTrocarSenha: false,
    perfis: ['RESPONSAVEL'],
    profissionalId: null,
    responsavelId,
  });

describe('RealizacaoService', () => {
  let repo: RealizacoesFalsas;
  let service: RealizacaoService;
  const dados = (extra: Partial<DadosDaRealizacao> = {}): DadosDaRealizacao => ({
    preparacaoConfirmada: true,
    iniciadaEm: new Date(Date.now() - 60_000),
    respostas: [{ questaoId: 1, alternativaId: 10 }],
    atencao: 4,
    engajamento: 3,
    interesse: 5,
    estadoAntesId: 5,
    estadoDepoisId: 6,
    ...extra,
  });

  beforeEach(() => {
    repo = new RealizacoesFalsas();
    service = new RealizacaoService(
      repo,
      new CriancasFalsas([
        criancaFalsa(1, {}, [], [8]),
        criancaFalsa(2, { status: 'DESATIVADO' }, [], [8]),
      ]),
      [new VisibilidadeResponsavel()],
      [new FormatoTexto(), new FormatoQuestoes(), new FormatoDinamica(), new FormatoVideo()],
    );
  });

  it('abrir não devolve a marcação da alternativa correta', async () => {
    const atividade = await service.abrir(responsavel(8), 1, 1);
    expect(atividade.questoes[0].alternativas).toEqual([
      { id: 10, texto: 'Abelha' },
      { id: 11, texto: 'Bola' },
    ]);
  });

  it('registrar lança CriancaNaoEncontrada para criança de outro responsável ou desativada', async () => {
    await expect(service.registrar(responsavel(9), 1, 1, dados())).rejects.toThrow(
      CriancaNaoEncontrada,
    );
    await expect(service.registrar(responsavel(8), 2, 1, dados())).rejects.toThrow(
      CriancaNaoEncontrada,
    );
  });

  it('registrar lança AtividadeNaoDisponivel para atividade não vinculada ou já concluída', async () => {
    await expect(service.registrar(responsavel(8), 1, 2, dados())).rejects.toThrow(
      AtividadeNaoDisponivel,
    );
  });

  it('registrar lança PreparacaoNaoConfirmada, InicioInvalido e EstadoInvalido nos casos de cada uma', async () => {
    await expect(
      service.registrar(responsavel(8), 1, 1, dados({ preparacaoConfirmada: false })),
    ).rejects.toThrow(PreparacaoNaoConfirmada);
    await expect(
      service.registrar(responsavel(8), 1, 1, dados({ iniciadaEm: new Date(Date.now() + 60_000) })),
    ).rejects.toThrow(InicioInvalido);
    await expect(
      service.registrar(responsavel(8), 1, 1, dados({ estadoAntesId: 99 })),
    ).rejects.toThrow(EstadoInvalido);
    await expect(
      service.registrar(
        responsavel(8),
        1,
        1,
        dados({ respostas: [{ questaoId: 1, alternativaId: 99 }] }),
      ),
    ).rejects.toThrow(RespostasInvalidas);
  });

  it('registrar grava o responsável como autor e a conclusão com a hora do servidor', async () => {
    const antes = Date.now();
    await service.registrar(responsavel(8), 1, 1, dados());
    expect(repo.registros[0].responsavelId).toBe(8);
    expect(repo.registros[0].concluidaEm.getTime()).toBeGreaterThanOrEqual(antes);
  });

  it('conferirAcertos usa o formato da atividade', async () => {
    await expect(
      service.conferirAcertos(responsavel(8), 1, 1, [{ questaoId: 1, alternativaId: 10 }]),
    ).resolves.toEqual({ acertos: 1, total: 1 });
  });
});
