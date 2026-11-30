import { Inject, Injectable } from '@nestjs/common';
import { FORMATOS_DE_ATIVIDADE } from '../atividades/formatos';
import type { FormatoDeAtividade } from '../atividades/formatos/formato-de-atividade';
import type { Acertos, Formato, Resposta } from '../atividades/tipos';
import type { UsuarioAutenticado } from '../auth/usuario-autenticado';
import { CriancaRepositorio } from '../criancas/crianca.repositorio';
import { CriancaNaoEncontrada } from '../criancas/excecoes/crianca-nao-encontrada';
import { VISIBILIDADES_DE_CRIANCAS } from '../criancas/visibilidade';
import type {
  FiltroDeVisibilidade,
  VisibilidadeDeCriancas,
} from '../criancas/visibilidade/visibilidade-de-criancas';
import { AtividadeNaoDisponivel } from './excecoes/atividade-nao-disponivel';
import { EstadoInvalido } from './excecoes/estado-invalido';
import { InicioInvalido } from './excecoes/inicio-invalido';
import { PreparacaoNaoConfirmada } from './excecoes/preparacao-nao-confirmada';
import { RealizacaoRepositorio } from './realizacao.repositorio';
import type { AtividadeNaTela, AtividadeParaRealizar, AtividadePendente, Feedback } from './tipos';

export interface DadosDaRealizacao extends Feedback {
  preparacaoConfirmada: boolean;
  iniciadaEm: Date;
  respostas: Resposta[];
}

// Realização da atividade pelo responsável, com a criança (RF-09). Recebe a
// lista de formatos (Spec 0008): conferir as respostas e contar os acertos é
// responsabilidade de cada formato, e o service chama os mesmos métodos em
// qualquer um deles (polimorfismo).
@Injectable()
export class RealizacaoService {
  constructor(
    private readonly realizacoes: RealizacaoRepositorio,
    private readonly criancas: CriancaRepositorio,
    @Inject(VISIBILIDADES_DE_CRIANCAS) private readonly visibilidades: VisibilidadeDeCriancas[],
    @Inject(FORMATOS_DE_ATIVIDADE) private readonly formatos: FormatoDeAtividade[],
  ) {}

  /** RF-09.1: crianças ativas vinculadas ao responsável. */
  listarCriancas(usuario: UsuarioAutenticado) {
    return this.criancas.listarVisiveis(usuario.escolaId, this.doResponsavel(usuario), true);
  }

  async listarAtividades(
    usuario: UsuarioAutenticado,
    criancaId: number,
  ): Promise<AtividadePendente[]> {
    await this.criancaDoResponsavel(usuario, criancaId);
    return this.realizacoes.atividadesPendentes(criancaId);
  }

  listarEstados(usuario: UsuarioAutenticado) {
    return this.realizacoes.estadosAtivos(usuario.escolaId);
  }

  /** A tela não recebe qual alternativa é a correta. */
  async abrir(
    usuario: UsuarioAutenticado,
    criancaId: number,
    atividadeId: number,
  ): Promise<AtividadeNaTela> {
    const atividade = await this.atividadeDisponivel(usuario, criancaId, atividadeId);
    return {
      ...atividade,
      questoes: atividade.questoes.map((q) => ({
        id: q.id,
        pergunta: q.pergunta,
        alternativas: q.alternativas.map(({ id, texto }) => ({ id, texto })),
      })),
    };
  }

  /** Acertos para a tela de feedback, antes de registrar (RF-09.3). */
  async conferirAcertos(
    usuario: UsuarioAutenticado,
    criancaId: number,
    atividadeId: number,
    respostas: Resposta[],
  ): Promise<Acertos | null> {
    const atividade = await this.atividadeDisponivel(usuario, criancaId, atividadeId);
    const formato = this.formatoDe(atividade.formato);
    formato.validarRespostas(atividade.questoes, respostas);
    return formato.contarAcertos(atividade.questoes, respostas);
  }

  /** RF-09.2 a RF-09.6. */
  async registrar(
    usuario: UsuarioAutenticado,
    criancaId: number,
    atividadeId: number,
    dados: DadosDaRealizacao,
  ): Promise<number> {
    // 1 e 2. Criança do responsável e atividade vinculada e não concluída.
    const atividade = await this.atividadeDisponivel(usuario, criancaId, atividadeId);
    // 3. Preparação confirmada.
    if (!dados.preparacaoConfirmada) throw new PreparacaoNaoConfirmada();
    // 4. Início não pode estar no futuro.
    const agora = new Date();
    if (dados.iniciadaEm > agora) throw new InicioInvalido();
    // 5. O formato confere as respostas.
    this.formatoDe(atividade.formato).validarRespostas(atividade.questoes, dados.respostas);
    // 6. Estados da lista ativa da escola.
    const estados = (await this.realizacoes.estadosAtivos(usuario.escolaId)).map((e) => e.id);
    if (!estados.includes(dados.estadoAntesId) || !estados.includes(dados.estadoDepoisId)) {
      throw new EstadoInvalido();
    }
    // 7. Grava, com o responsável como autor e a conclusão na hora do servidor.
    return this.realizacoes.registrar({
      escolaId: usuario.escolaId,
      criancaId,
      atividadeId,
      responsavelId: usuario.responsavelId!,
      iniciadaEm: dados.iniciadaEm,
      concluidaEm: agora,
      respostas: dados.respostas,
      atencao: dados.atencao,
      engajamento: dados.engajamento,
      interesse: dados.interesse,
      estadoAntesId: dados.estadoAntesId,
      estadoDepoisId: dados.estadoDepoisId,
      observacoes: dados.observacoes,
    });
  }

  private doResponsavel(usuario: UsuarioAutenticado): FiltroDeVisibilidade[] {
    return this.visibilidades
      .filter((v) => v.perfil === 'RESPONSAVEL')
      .map((v) => v.filtro(usuario));
  }

  private async criancaDoResponsavel(
    usuario: UsuarioAutenticado,
    criancaId: number,
  ): Promise<void> {
    const crianca = await this.criancas.buscarVisivel(
      usuario.escolaId,
      this.doResponsavel(usuario),
      criancaId,
    );
    if (!crianca || crianca.status !== 'ATIVO') throw new CriancaNaoEncontrada();
  }

  private async atividadeDisponivel(
    usuario: UsuarioAutenticado,
    criancaId: number,
    atividadeId: number,
  ): Promise<AtividadeParaRealizar> {
    await this.criancaDoResponsavel(usuario, criancaId);
    const atividade = await this.realizacoes.atividadeParaRealizar(criancaId, atividadeId);
    if (!atividade) throw new AtividadeNaoDisponivel();
    return atividade;
  }

  private formatoDe(formato: Formato): FormatoDeAtividade {
    return this.formatos.find((f) => f.atende(formato))!;
  }
}
