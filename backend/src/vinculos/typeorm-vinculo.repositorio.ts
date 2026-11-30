import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import type {
  AtividadeDoCatalogo,
  ConteudoDisponivel,
  FiltrosDoCatalogo,
  VinculoDaCrianca,
} from './tipos';
import { VinculoRepositorio } from './vinculo.repositorio';

@Injectable()
export class TypeOrmVinculoRepositorio extends VinculoRepositorio {
  constructor(@InjectDataSource() private readonly banco: DataSource) {
    super();
  }

  listarDaCrianca(criancaId: number): Promise<VinculoDaCrianca[]> {
    return this.banco.query(
      `SELECT v.id, v.atividade_id AS "atividadeId", a.titulo AS atividade, c.nome AS "conteudoTurma",
              CASE WHEN EXISTS (SELECT 1 FROM realizacao r
                                 WHERE r.crianca_id = v.crianca_id AND r.atividade_id = v.atividade_id)
                   THEN 'CONCLUIDA' ELSE 'NAO_REALIZADA' END AS situacao
         FROM vinculo_atividade v
         JOIN atividade a ON a.id = v.atividade_id
         LEFT JOIN conteudo_turma ct ON ct.id = v.conteudo_turma_id
         LEFT JOIN conteudo c ON c.id = ct.conteudo_id
        WHERE v.crianca_id = $1
        ORDER BY v.vinculado_em, v.id`,
      [criancaId],
    );
  }

  catalogoParaCrianca(
    escolaId: number,
    criancaId: number,
    filtros: FiltrosDoCatalogo,
  ): Promise<AtividadeDoCatalogo[]> {
    return this.banco.query(
      `SELECT a.id, a.titulo, a.conteudo_id AS "conteudoId", c.nome AS conteudo, a.formato,
              a.duracao_minutos AS "duracaoMinutos", a.visibilidade = 'EXCLUSIVA' AS exclusiva
         FROM atividade a JOIN conteudo c ON c.id = a.conteudo_id
        WHERE a.escola_id = $1 AND a.status = 'ATIVA'
          AND (a.visibilidade = 'GERAL' OR a.crianca_id = $2)
          AND NOT EXISTS (SELECT 1 FROM vinculo_atividade v
                           WHERE v.crianca_id = $2 AND v.atividade_id = a.id)
          AND ($3::int IS NULL OR a.conteudo_id = $3)
          AND ($4::text IS NULL OR a.formato = $4)
        ORDER BY a.titulo, a.id`,
      [escolaId, criancaId, filtros.conteudoId ?? null, filtros.formato ?? null],
    );
  }

  conteudosDisponiveis(turmaId: number, hoje: string): Promise<ConteudoDisponivel[]> {
    return this.banco.query(
      `SELECT ct.id, ct.conteudo_id AS "conteudoId", c.nome AS conteudo,
              to_char(ct.data_inicio, 'YYYY-MM-DD') AS "dataInicio",
              to_char(ct.data_termino, 'YYYY-MM-DD') AS "dataTermino"
         FROM conteudo_turma ct JOIN conteudo c ON c.id = ct.conteudo_id
        WHERE ct.turma_id = $1 AND ct.data_termino >= $2::date
        ORDER BY ct.data_inicio, ct.id`,
      [turmaId, hoje],
    );
  }

  async buscar(escolaId: number, id: number): Promise<{ id: number; criancaId: number } | null> {
    const [linha]: { id: number; criancaId: number }[] = await this.banco.query(
      `SELECT id, crianca_id AS "criancaId" FROM vinculo_atividade WHERE escola_id = $1 AND id = $2`,
      [escolaId, id],
    );
    return linha ?? null;
  }

  async foiRealizado(id: number): Promise<boolean> {
    const linhas: unknown[] = await this.banco.query(
      `SELECT 1 FROM vinculo_atividade v
         JOIN realizacao r ON r.crianca_id = v.crianca_id AND r.atividade_id = v.atividade_id
        WHERE v.id = $1`,
      [id],
    );
    return linhas.length > 0;
  }

  async vincular(
    escolaId: number,
    criancaId: number,
    atividadeIds: number[],
    conteudoTurmaId: number | null,
    profissionalId: number,
  ): Promise<void> {
    await this.banco.transaction(async (manager) => {
      for (const atividadeId of atividadeIds) {
        await manager.query(
          `INSERT INTO vinculo_atividade (escola_id, crianca_id, atividade_id, conteudo_turma_id,
                                          vinculado_por)
           VALUES ($1, $2, $3, $4, $5)`,
          [escolaId, criancaId, atividadeId, conteudoTurmaId, profissionalId],
        );
      }
    });
  }

  async remover(id: number): Promise<void> {
    await this.banco.query(`DELETE FROM vinculo_atividade WHERE id = $1`, [id]);
  }
}
