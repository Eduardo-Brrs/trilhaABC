import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, type EntityManager } from 'typeorm';
import { ITENS_POR_PAGINA, type Pagina } from '../compartilhado/pagina';
import { AtividadeRepositorio, type FiltrosDeAtividades } from './atividade.repositorio';
import type {
  AtividadeCompleta,
  AtividadeDaLista,
  DadosDaAtividade,
  Opcao,
  DadosDaQuestao,
  StatusAtividade,
} from './tipos';

// Gerais da escola, mais as exclusivas de crianças vinculadas ao cuidador
// ($2) ou criadas por ele (RF-06.10).
const VISIVEL = `
  a.escola_id = $1
  AND (a.visibilidade = 'GERAL'
       OR a.criado_por = $2
       OR EXISTS (SELECT 1 FROM crianca_cuidador cc
                   WHERE cc.crianca_id = a.crianca_id AND cc.profissional_id = $2))`;

interface LinhaSql {
  id: number;
  escola_id: number;
  titulo: string;
  conteudo_id: number;
  conteudo: string;
  formato: AtividadeDaLista['formato'];
  enunciado: string;
  texto: string | null;
  link_video: string | null;
  duracao_minutos: number;
  orientacoes: string | null;
  visibilidade: AtividadeDaLista['visibilidade'];
  crianca_id: number | null;
  crianca: string | null;
  autor: string;
  criado_por: number;
  status: StatusAtividade;
  total?: string;
}

@Injectable()
export class TypeOrmAtividadeRepositorio extends AtividadeRepositorio {
  constructor(@InjectDataSource() private readonly banco: DataSource) {
    super();
  }

  async listar(
    escolaId: number,
    profissionalId: number,
    filtros: FiltrosDeAtividades,
    pagina: number,
  ): Promise<Pagina<AtividadeDaLista>> {
    const linhas: LinhaSql[] = await this.banco.query(
      `SELECT a.id, a.titulo, ct.nome AS conteudo, a.formato, a.duracao_minutos, a.visibilidade,
              c.nome AS crianca, u.nome AS autor, a.criado_por, a.status,
              count(*) OVER () AS total
         FROM atividade a
         JOIN conteudo ct ON ct.id = a.conteudo_id
         JOIN profissional p ON p.id = a.criado_por
         JOIN usuario u ON u.id = p.usuario_id
         LEFT JOIN crianca c ON c.id = a.crianca_id
        WHERE ${VISIVEL}
          AND ($3::text IS NULL OR lower(f_unaccent(a.titulo)) LIKE '%' || lower(f_unaccent($3)) || '%')
          AND ($4::int IS NULL OR a.conteudo_id = $4)
          AND ($5::text IS NULL OR a.formato = $5)
          AND ($6::text IS NULL OR a.status = $6)
        ORDER BY a.titulo, a.id
        LIMIT ${ITENS_POR_PAGINA} OFFSET $7`,
      [
        escolaId,
        profissionalId,
        filtros.titulo ?? null,
        filtros.conteudoId ?? null,
        filtros.formato ?? null,
        filtros.status ?? null,
        (pagina - 1) * ITENS_POR_PAGINA,
      ],
    );
    return {
      itens: linhas.map((l) => ({
        id: l.id,
        titulo: l.titulo,
        conteudo: l.conteudo,
        formato: l.formato,
        duracaoMinutos: l.duracao_minutos,
        visibilidade: l.visibilidade,
        crianca: l.crianca,
        autor: l.autor,
        criadoPor: l.criado_por,
        status: l.status,
      })),
      total: Number(linhas[0]?.total ?? 0),
      pagina,
    };
  }

  async buscarVisivel(
    escolaId: number,
    profissionalId: number,
    id: number,
  ): Promise<AtividadeCompleta | null> {
    const [l]: LinhaSql[] = await this.banco.query(
      `SELECT a.* FROM atividade a WHERE ${VISIVEL} AND a.id = $3`,
      [escolaId, profissionalId, id],
    );
    if (!l) return null;
    const questoes: { id: number; ordem: number; pergunta: string }[] = await this.banco.query(
      `SELECT id, ordem, pergunta FROM questao WHERE atividade_id = $1 ORDER BY ordem`,
      [id],
    );
    const alternativas: {
      id: number;
      questao_id: number;
      ordem: number;
      texto: string;
      correta: boolean;
    }[] = await this.banco.query(
      `SELECT al.id, al.questao_id, al.ordem, al.texto, al.correta
         FROM alternativa al JOIN questao q ON q.id = al.questao_id
        WHERE q.atividade_id = $1 ORDER BY al.ordem`,
      [id],
    );
    return {
      id: l.id,
      escolaId: l.escola_id,
      titulo: l.titulo,
      conteudoId: l.conteudo_id,
      formato: l.formato,
      enunciado: l.enunciado,
      texto: l.texto,
      linkVideo: l.link_video,
      duracaoMinutos: l.duracao_minutos,
      orientacoes: l.orientacoes,
      visibilidade: l.visibilidade,
      criancaId: l.crianca_id,
      status: l.status,
      criadoPor: l.criado_por,
      questoes: questoes.map((q) => ({
        ...q,
        alternativas: alternativas
          .filter((a) => a.questao_id === q.id)
          .map(({ id: altId, ordem, texto, correta }) => ({ id: altId, ordem, texto, correta })),
      })),
    };
  }

  async foiRealizada(id: number): Promise<boolean> {
    const linhas: unknown[] = await this.banco.query(
      `SELECT 1 FROM realizacao WHERE atividade_id = $1 LIMIT 1`,
      [id],
    );
    return linhas.length > 0;
  }

  async conteudoAtivo(escolaId: number, conteudoId: number): Promise<boolean> {
    const linhas: unknown[] = await this.banco.query(
      `SELECT 1 FROM conteudo WHERE escola_id = $1 AND id = $2 AND status = 'ATIVA'`,
      [escolaId, conteudoId],
    );
    return linhas.length > 0;
  }

  async criancaAtivaDoCuidador(profissionalId: number, criancaId: number): Promise<boolean> {
    const linhas: unknown[] = await this.banco.query(
      `SELECT 1 FROM crianca c
         JOIN crianca_cuidador cc ON cc.crianca_id = c.id AND cc.profissional_id = $1
        WHERE c.id = $2 AND c.status = 'ATIVO'`,
      [profissionalId, criancaId],
    );
    return linhas.length > 0;
  }

  listarConteudos(escolaId: number): Promise<Opcao[]> {
    return this.banco.query(
      `SELECT id, nome FROM conteudo WHERE escola_id = $1 AND status = 'ATIVA' ORDER BY nome`,
      [escolaId],
    );
  }

  listarCriancasDoCuidador(profissionalId: number): Promise<Opcao[]> {
    return this.banco.query(
      `SELECT c.id, c.nome FROM crianca c
         JOIN crianca_cuidador cc ON cc.crianca_id = c.id AND cc.profissional_id = $1
        WHERE c.status = 'ATIVO' ORDER BY c.nome`,
      [profissionalId],
    );
  }

  cadastrar(escolaId: number, criadoPor: number, dados: DadosDaAtividade): Promise<number> {
    return this.banco.transaction(async (manager) => {
      const [atividade]: { id: number }[] = await manager.query(
        `INSERT INTO atividade (escola_id, titulo, conteudo_id, formato, enunciado, texto,
                                link_video, duracao_minutos, orientacoes, visibilidade,
                                crianca_id, status, criado_por)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 'ATIVA', $12) RETURNING id`,
        [
          escolaId,
          dados.titulo,
          dados.conteudoId,
          dados.formato,
          dados.enunciado,
          dados.texto,
          dados.linkVideo,
          dados.duracaoMinutos,
          dados.orientacoes,
          dados.visibilidade,
          dados.criancaId,
          criadoPor,
        ],
      );
      await this.gravarQuestoes(manager, atividade.id, dados.questoes);
      return atividade.id;
    });
  }

  async alterar(id: number, dados: DadosDaAtividade & { status: StatusAtividade }): Promise<void> {
    await this.banco.transaction(async (manager) => {
      await manager.query(
        `UPDATE atividade
            SET titulo = $2, conteudo_id = $3, formato = $4, enunciado = $5, texto = $6,
                link_video = $7, duracao_minutos = $8, orientacoes = $9, visibilidade = $10,
                crianca_id = $11, status = $12
          WHERE id = $1`,
        [
          id,
          dados.titulo,
          dados.conteudoId,
          dados.formato,
          dados.enunciado,
          dados.texto,
          dados.linkVideo,
          dados.duracaoMinutos,
          dados.orientacoes,
          dados.visibilidade,
          dados.criancaId,
          dados.status,
        ],
      );
      await this.gravarQuestoes(manager, id, dados.questoes);
    });
  }

  /**
   * Atualiza as questões e alternativas que já existem (pelo id) e insere as
   * novas com a próxima ordem. Nenhuma é apagada: a conta da API não tem
   * DELETE nessas tabelas (Spec 0002).
   */
  private async gravarQuestoes(
    manager: EntityManager,
    atividadeId: number,
    questoes: DadosDaQuestao[],
  ): Promise<void> {
    for (const questao of questoes) {
      let questaoId = questao.id;
      if (questaoId) {
        await manager.query(
          `UPDATE questao SET pergunta = $2 WHERE id = $1 AND atividade_id = $3`,
          [questaoId, questao.pergunta, atividadeId],
        );
        // Desmarca a correta antes de marcar a nova: só uma por questão (índice parcial).
        await manager.query(`UPDATE alternativa SET correta = false WHERE questao_id = $1`, [
          questaoId,
        ]);
      } else {
        const [nova]: { id: number }[] = await manager.query(
          `INSERT INTO questao (atividade_id, ordem, pergunta)
           VALUES ($1, (SELECT COALESCE(max(ordem), 0) + 1 FROM questao WHERE atividade_id = $1), $2)
           RETURNING id`,
          [atividadeId, questao.pergunta],
        );
        questaoId = nova.id;
      }
      for (const alternativa of questao.alternativas) {
        if (alternativa.id) {
          await manager.query(
            `UPDATE alternativa SET texto = $2, correta = $3 WHERE id = $1 AND questao_id = $4`,
            [alternativa.id, alternativa.texto, alternativa.correta, questaoId],
          );
        } else {
          await manager.query(
            `INSERT INTO alternativa (questao_id, ordem, texto, correta)
             VALUES ($1, (SELECT COALESCE(max(ordem), 0) + 1 FROM alternativa WHERE questao_id = $1),
                     $2, $3)`,
            [questaoId, alternativa.texto, alternativa.correta],
          );
        }
      }
    }
  }
}
