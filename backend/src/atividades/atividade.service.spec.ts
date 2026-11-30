import { UsuarioAutenticado } from '../auth/usuario-autenticado';
import type { Pagina } from '../compartilhado/pagina';
import { AtividadeRepositorio } from './atividade.repositorio';
import { AtividadeService } from './atividade.service';
import { AtividadeDeOutroAutor } from './excecoes/atividade-de-outro-autor';
import { AtividadeJaRealizada } from './excecoes/atividade-ja-realizada';
import { ConteudoInvalido } from './excecoes/conteudo-invalido';
import { CriancaDaAtividadeInvalida } from './excecoes/crianca-da-atividade-invalida';
import { QuestaoNaoPodeSerRetirada } from './excecoes/questao-nao-pode-ser-retirada';
import { FormatoDinamica } from './formatos/formato-dinamica';
import { FormatoQuestoes } from './formatos/formato-questoes';
import { FormatoTexto } from './formatos/formato-texto';
import { FormatoVideo } from './formatos/formato-video';
import type {
  AtividadeCompleta,
  AtividadeDaLista,
  DadosDaAtividade,
  Opcao,
  StatusAtividade,
} from './tipos';

// Repositório falso: herda do mesmo contrato que a implementação TypeORM.
class AtividadesFalsas extends AtividadeRepositorio {
  realizada = false;
  cadastradas: { criadoPor: number; dados: DadosDaAtividade }[] = [];
  alteradas: number[] = [];
  constructor(readonly atividade: AtividadeCompleta) {
    super();
  }
  async listar(): Promise<Pagina<AtividadeDaLista>> {
    return { itens: [], total: 0, pagina: 1 };
  }
  async buscarVisivel(_e: number, _p: number, id: number) {
    return id === this.atividade.id ? this.atividade : null;
  }
  async foiRealizada(): Promise<boolean> {
    return this.realizada;
  }
  async conteudoAtivo(_e: number, conteudoId: number): Promise<boolean> {
    return conteudoId === 1;
  }
  async criancaAtivaDoCuidador(profissionalId: number, criancaId: number): Promise<boolean> {
    return profissionalId === 3 && criancaId === 10;
  }
  async listarConteudos(): Promise<Opcao[]> {
    return [];
  }
  async listarCriancasDoCuidador(): Promise<Opcao[]> {
    return [];
  }
  async cadastrar(_e: number, criadoPor: number, dados: DadosDaAtividade): Promise<number> {
    this.cadastradas.push({ criadoPor, dados });
    return 50;
  }
  async alterar(id: number): Promise<void> {
    this.alteradas.push(id);
  }
}

const cuidador = (profissionalId: number) =>
  new UsuarioAutenticado({
    id: 900,
    escolaId: 1,
    nome: 'Ana Lima',
    deveTrocarSenha: false,
    perfis: ['CUIDADOR'],
    profissionalId,
    responsavelId: null,
  });

describe('AtividadeService', () => {
  let repo: AtividadesFalsas;
  let service: AtividadeService;

  const gravada: AtividadeCompleta = {
    id: 1,
    escolaId: 1,
    titulo: 'Sílabas com B',
    conteudoId: 1,
    formato: 'QUESTOES',
    enunciado: 'Escolha',
    texto: null,
    linkVideo: null,
    duracaoMinutos: 10,
    orientacoes: null,
    visibilidade: 'GERAL',
    criancaId: null,
    status: 'ATIVA',
    criadoPor: 3,
    questoes: [
      {
        id: 7,
        ordem: 1,
        pergunta: 'Qual começa com B?',
        alternativas: [
          { id: 70, ordem: 1, texto: 'Bola', correta: true },
          { id: 71, ordem: 2, texto: 'Casa', correta: false },
        ],
      },
    ],
  };

  const pedido = (extra: Partial<DadosDaAtividade & { status: StatusAtividade }> = {}) => ({
    titulo: gravada.titulo,
    conteudoId: 1,
    formato: gravada.formato,
    enunciado: gravada.enunciado,
    texto: null,
    linkVideo: null,
    duracaoMinutos: 10,
    orientacoes: null,
    visibilidade: gravada.visibilidade,
    criancaId: null,
    questoes: gravada.questoes.map((q) => ({
      id: q.id,
      pergunta: q.pergunta,
      alternativas: q.alternativas.map((a) => ({ id: a.id, texto: a.texto, correta: a.correta })),
    })),
    status: 'ATIVA' as const,
    ...extra,
  });

  beforeEach(() => {
    repo = new AtividadesFalsas(gravada);
    service = new AtividadeService(repo, [
      new FormatoTexto(),
      new FormatoQuestoes(),
      new FormatoDinamica(),
      new FormatoVideo(),
    ]);
  });

  it('o cadastro escolhe a classe pelo formato e grava com o cuidador como autor', async () => {
    await service.cadastrar(cuidador(3), pedido({ formato: 'TEXTO', texto: 'Leia' }));
    expect(repo.cadastradas[0].criadoPor).toBe(3);
    // FormatoTexto apagou as questões.
    expect(repo.cadastradas[0].dados.questoes).toEqual([]);
  });

  it('o cadastro exclusivo lança CriancaDaAtividadeInvalida para criança não vinculada ao cuidador ou desativada', async () => {
    await expect(
      service.cadastrar(cuidador(3), pedido({ visibilidade: 'EXCLUSIVA', criancaId: 99 })),
    ).rejects.toThrow(CriancaDaAtividadeInvalida);
    await expect(
      service.cadastrar(cuidador(4), pedido({ visibilidade: 'EXCLUSIVA', criancaId: 10 })),
    ).rejects.toThrow(CriancaDaAtividadeInvalida);
  });

  it('o cadastro lança ConteudoInvalido para conteúdo desativado ou de outra escola', async () => {
    await expect(service.cadastrar(cuidador(3), pedido({ conteudoId: 2 }))).rejects.toThrow(
      ConteudoInvalido,
    );
  });

  it('a alteração por quem não é o autor lança AtividadeDeOutroAutor', async () => {
    await expect(service.alterar(cuidador(4), 1, pedido())).rejects.toThrow(AtividadeDeOutroAutor);
  });

  it('em atividade realizada, mudar o formato ou as questões lança AtividadeJaRealizada, e mudar o título ou o status é aceito', async () => {
    repo.realizada = true;
    await expect(
      service.alterar(cuidador(3), 1, pedido({ formato: 'TEXTO', texto: 'Leia' })),
    ).rejects.toThrow(AtividadeJaRealizada);
    const outraPergunta = pedido();
    outraPergunta.questoes[0].pergunta = 'Outra pergunta?';
    await expect(service.alterar(cuidador(3), 1, outraPergunta)).rejects.toThrow(
      AtividadeJaRealizada,
    );
    await service.alterar(cuidador(3), 1, pedido({ titulo: 'Novo título', status: 'DESATIVADA' }));
    expect(repo.alteradas).toEqual([1]);
  });

  it('deixar de fora uma questão existente lança QuestaoNaoPodeSerRetirada, e acrescentar uma questão é aceito', async () => {
    await expect(service.alterar(cuidador(3), 1, pedido({ questoes: [] }))).rejects.toThrow(
      QuestaoNaoPodeSerRetirada,
    );
    const comNova = pedido();
    comNova.questoes.push({
      pergunta: 'E esta?',
      alternativas: [
        { texto: 'Bala', correta: true },
        { texto: 'Mesa', correta: false },
      ],
    } as (typeof comNova.questoes)[number]);
    await service.alterar(cuidador(3), 1, comNova);
    expect(repo.alteradas).toEqual([1]);
  });
});
