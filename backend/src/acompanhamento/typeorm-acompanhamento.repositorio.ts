import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { AcompanhamentoRepositorio } from './acompanhamento.repositorio';
import type { AtividadeAcompanhada, FiltrosDoAcompanhamento, Opcao } from './tipos';

@Injectable()
export class TypeOrmAcompanhamentoRepositorio extends AcompanhamentoRepositorio {
  constructor(@InjectDataSource() private readonly banco: DataSource) {
    super();
  }

  atividadesDaCrianca(
    criancaId: number,
    filtros: FiltrosDoAcompanhamento,
  ): Promise<AtividadeAcompanhada[]> {
    // O período vale só para as concluídas; as não concluídas aparecem sempre.
    return this.banco.query(
      `SELECT w.atividade_id AS "atividadeId", w.atividade_titulo AS titulo,
              w.conteudo_nome AS conteudo, w.situacao, w.concluida_em AS "concluidaEm",
              extract(epoch FROM w.tempo)::int AS tempo, w.acertos::int AS acertos,
              w.total_questoes::int AS "totalQuestoes", w.atencao, w.engajamento, w.interesse,
              w.estado_antes AS "estadoAntes", w.estado_depois AS "estadoDepois", w.observacoes,
              w.registrado_por_nome AS "registradoPor"
         FROM vw_acompanhamento w
         JOIN atividade a ON a.id = w.atividade_id
        WHERE w.crianca_id = $1
          AND ($2::int IS NULL OR a.conteudo_id = $2)
          AND (w.situacao = 'NAO_CONCLUIDA'
               OR (($3::date IS NULL OR (w.concluida_em AT TIME ZONE 'America/Sao_Paulo')::date >= $3)
                   AND ($4::date IS NULL OR (w.concluida_em AT TIME ZONE 'America/Sao_Paulo')::date <= $4)))
        ORDER BY (w.situacao = 'CONCLUIDA') DESC, w.concluida_em DESC NULLS LAST, w.atividade_titulo`,
      [criancaId, filtros.conteudoId ?? null, filtros.inicio ?? null, filtros.fim ?? null],
    );
  }

  async assuntosPendentes(criancaId: number, hoje: string): Promise<string[]> {
    // Conteúdo da turma da criança, do ano letivo da turma, já encerrado, com
    // alguma atividade vinculada à criança, associada a ele, não concluída.
    const linhas: { nome: string }[] = await this.banco.query(
      `SELECT c.nome
         FROM crianca cr
         JOIN turma t ON t.id = cr.turma_id
         JOIN conteudo_turma ct ON ct.turma_id = t.id
         JOIN conteudo c ON c.id = ct.conteudo_id
        WHERE cr.id = $1
          AND extract(year FROM ct.data_inicio) = t.ano_letivo
          AND ct.data_termino < $2::date
          AND EXISTS (
            SELECT 1 FROM vinculo_atividade v
             WHERE v.crianca_id = cr.id AND v.conteudo_turma_id = ct.id
               AND NOT EXISTS (SELECT 1 FROM realizacao r
                                WHERE r.crianca_id = v.crianca_id
                                  AND r.atividade_id = v.atividade_id))
        ORDER BY ct.data_inicio, ct.id`,
      [criancaId, hoje],
    );
    return linhas.map((l) => l.nome);
  }

  conteudosDaCrianca(criancaId: number): Promise<Opcao[]> {
    return this.banco.query(
      `SELECT DISTINCT c.id, c.nome
         FROM vinculo_atividade v
         JOIN atividade a ON a.id = v.atividade_id
         JOIN conteudo c ON c.id = a.conteudo_id
        WHERE v.crianca_id = $1
        ORDER BY c.nome`,
      [criancaId],
    );
  }
}
