import { Inject, Injectable } from '@nestjs/common';
import type { UsuarioAutenticado } from '../auth/usuario-autenticado';
import type { Pagina } from '../compartilhado/pagina';
import { AtividadeRepositorio, type FiltrosDeAtividades } from './atividade.repositorio';
import { AtividadeDeOutroAutor } from './excecoes/atividade-de-outro-autor';
import { AtividadeJaRealizada } from './excecoes/atividade-ja-realizada';
import { AtividadeNaoEncontrada } from './excecoes/atividade-nao-encontrada';
import { ConteudoInvalido } from './excecoes/conteudo-invalido';
import { CriancaDaAtividadeInvalida } from './excecoes/crianca-da-atividade-invalida';
import { QuestaoNaoPodeSerRetirada } from './excecoes/questao-nao-pode-ser-retirada';
import { FORMATOS_DE_ATIVIDADE } from './formatos';
import type { FormatoDeAtividade } from './formatos/formato-de-atividade';
import type {
  AtividadeCompleta,
  AtividadeDaLista,
  DadosDaAtividade,
  Opcao,
  Formato,
  QuestaoGravada,
  StatusAtividade,
} from './tipos';

export type AtividadeParaLista = Omit<AtividadeDaLista, 'criadoPor'> & { podeEditar: boolean };
export type AtividadeParaTela = AtividadeCompleta & { realizada: boolean; podeEditar: boolean };

/** Compara as questões gravadas com as do pedido (texto, correta e quantidade). */
function questoesMudaram(
  gravadas: QuestaoGravada[],
  pedido: DadosDaAtividade['questoes'],
): boolean {
  const resumo = (
    lista: { pergunta: string; alternativas: { texto: string; correta: boolean }[] }[],
  ) =>
    JSON.stringify(lista.map((q) => [q.pergunta, q.alternativas.map((a) => [a.texto, a.correta])]));
  return resumo(gravadas) !== resumo(pedido);
}

// Catálogo de atividades da escola (RF-06). Recebe a lista de formatos e
// escolhe o do pedido, sem if ou switch no formato: cada formato valida e
// normaliza os seus campos.
@Injectable()
export class AtividadeService {
  constructor(
    private readonly atividades: AtividadeRepositorio,
    @Inject(FORMATOS_DE_ATIVIDADE) private readonly formatos: FormatoDeAtividade[],
  ) {}

  /** RF-06.8. */
  async listar(
    usuario: UsuarioAutenticado,
    filtros: FiltrosDeAtividades,
    pagina: number,
  ): Promise<Pagina<AtividadeParaLista>> {
    const resultado = await this.atividades.listar(
      usuario.escolaId,
      usuario.profissionalId!,
      filtros,
      pagina,
    );
    return {
      ...resultado,
      itens: resultado.itens.map(({ criadoPor, ...item }) => ({
        ...item,
        podeEditar: criadoPor === usuario.profissionalId,
      })),
    };
  }

  async buscar(usuario: UsuarioAutenticado, id: number): Promise<AtividadeParaTela> {
    const atividade = await this.buscarVisivel(usuario, id);
    return {
      ...atividade,
      realizada: await this.atividades.foiRealizada(id),
      podeEditar: atividade.criadoPor === usuario.profissionalId,
    };
  }

  async listarOpcoes(
    usuario: UsuarioAutenticado,
  ): Promise<{ conteudos: Opcao[]; criancas: Opcao[] }> {
    return {
      conteudos: await this.atividades.listarConteudos(usuario.escolaId),
      criancas: await this.atividades.listarCriancasDoCuidador(usuario.profissionalId!),
    };
  }

  /** RF-06.1 a RF-06.7. */
  async cadastrar(usuario: UsuarioAutenticado, dados: DadosDaAtividade): Promise<number> {
    const pronto = await this.conferir(usuario, dados);
    return this.atividades.cadastrar(usuario.escolaId, usuario.profissionalId!, pronto);
  }

  /** RF-06.9 a RF-06.11. */
  async alterar(
    usuario: UsuarioAutenticado,
    id: number,
    dados: DadosDaAtividade & { status: StatusAtividade },
  ): Promise<void> {
    // 1 e 2. Atividade visível, e só o autor altera.
    const atual = await this.buscarVisivel(usuario, id);
    if (atual.criadoPor !== usuario.profissionalId) throw new AtividadeDeOutroAutor();

    // 3. Depois da primeira realização, formato e questões não mudam.
    if (await this.atividades.foiRealizada(id)) {
      if (dados.formato !== atual.formato || questoesMudaram(atual.questoes, dados.questoes)) {
        throw new AtividadeJaRealizada();
      }
    }

    // 4. Questões e alternativas existentes não podem ser retiradas.
    for (const gravada of atual.questoes) {
      const enviada = dados.questoes.find((q) => q.id === gravada.id);
      if (!enviada) throw new QuestaoNaoPodeSerRetirada();
      const ids = enviada.alternativas.map((a) => a.id);
      if (gravada.alternativas.some((a) => !ids.includes(a.id))) {
        throw new QuestaoNaoPodeSerRetirada();
      }
    }

    // 5. Conteúdo, criança e formato, como no cadastro.
    const pronto = await this.conferir(usuario, dados);
    await this.atividades.alterar(id, { ...pronto, status: dados.status });
  }

  private async buscarVisivel(usuario: UsuarioAutenticado, id: number): Promise<AtividadeCompleta> {
    const atividade = await this.atividades.buscarVisivel(
      usuario.escolaId,
      usuario.profissionalId!,
      id,
    );
    if (!atividade) throw new AtividadeNaoEncontrada();
    return atividade;
  }

  /** Regras comuns ao cadastro e à alteração. Devolve os dados normalizados. */
  private async conferir(
    usuario: UsuarioAutenticado,
    dados: DadosDaAtividade,
  ): Promise<DadosDaAtividade> {
    if (!(await this.atividades.conteudoAtivo(usuario.escolaId, dados.conteudoId))) {
      throw new ConteudoInvalido();
    }
    // RF-06.7: exclusiva só de criança ativa vinculada ao cuidador.
    const exclusiva = dados.visibilidade === 'EXCLUSIVA';
    if (
      exclusiva &&
      (!dados.criancaId ||
        !(await this.atividades.criancaAtivaDoCuidador(usuario.profissionalId!, dados.criancaId)))
    ) {
      throw new CriancaDaAtividadeInvalida();
    }
    // Polimorfismo: a classe do formato valida e normaliza.
    const formato = this.formatoDe(dados.formato);
    formato.validar(dados);
    return formato.normalizar({ ...dados, criancaId: exclusiva ? dados.criancaId : null });
  }

  private formatoDe(formato: Formato): FormatoDeAtividade {
    return this.formatos.find((f) => f.atende(formato))!;
  }
}
