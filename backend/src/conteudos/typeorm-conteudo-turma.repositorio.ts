import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { ITENS_POR_PAGINA, type Pagina } from '../compartilhado/pagina';
import { ConteudoTurmaRepositorio, type FiltrosDeConteudos } from './conteudo-turma.repositorio';
import type { ConteudoTurmaDaLista, DadosDoConteudoTurma, Opcao } from './tipos';

// Situação calculada pelas datas e por "hoje" no horário de Brasília (RF-07.4).
const SITUACAO = `
  CASE WHEN ct.data_inicio > $3::date THEN 'PREVISTO'
       WHEN ct.data_termino < $3::date THEN 'ENCERRADO'
       ELSE 'EM_ANDAMENTO' END`;

const SELECAO = `
  SELECT ct.id, ct.turma_id, t.nome AS turma, ct.conteudo_id, c.nome AS conteudo, ct.descricao,
         to_char(ct.data_inicio, 'YYYY-MM-DD') AS data_inicio,
         to_char(ct.data_termino, 'YYYY-MM-DD') AS data_termino,
         ${SITUACAO} AS situacao
    FROM conteudo_turma ct
    JOIN turma t ON t.id = ct.turma_id
    JOIN conteudo c ON c.id = ct.conteudo_id
   WHERE ct.escola_id = $1 AND t.professor_id = $2`;

interface LinhaSql {
  id: number;
  turma_id: number;
  turma: string;
  conteudo_id: number;
  conteudo: string;
  descricao: string | null;
  data_inicio: string;
  data_termino: string;
  situacao: ConteudoTurmaDaLista['situacao'];
  total?: string;
}

function paraConteudo(l: LinhaSql): ConteudoTurmaDaLista {
  return {
    id: l.id,
    turmaId: l.turma_id,
    turma: l.turma,
    conteudoId: l.conteudo_id,
    conteudo: l.conteudo,
    descricao: l.descricao,
    dataInicio: l.data_inicio,
    dataTermino: l.data_termino,
    situacao: l.situacao,
  };
}

@Injectable()
export class TypeOrmConteudoTurmaRepositorio extends ConteudoTurmaRepositorio {
  constructor(@InjectDataSource() private readonly banco: DataSource) {
    super();
  }

  async listar(
    escolaId: number,
    professorId: number,
    filtros: FiltrosDeConteudos,
    hoje: string,
    pagina: number,
  ): Promise<Pagina<ConteudoTurmaDaLista>> {
    const linhas: LinhaSql[] = await this.banco.query(
      `SELECT *, count(*) OVER () AS total FROM (${SELECAO}
          AND ($4::int IS NULL OR ct.turma_id = $4)
          AND ($5::int IS NULL OR ct.conteudo_id = $5)) AS lista
        WHERE ($6::text IS NULL OR situacao = $6)
        ORDER BY data_inicio DESC, id DESC
        LIMIT ${ITENS_POR_PAGINA} OFFSET $7`,
      [
        escolaId,
        professorId,
        hoje,
        filtros.turmaId ?? null,
        filtros.conteudoId ?? null,
        filtros.situacao ?? null,
        (pagina - 1) * ITENS_POR_PAGINA,
      ],
    );
    return { itens: linhas.map(paraConteudo), total: Number(linhas[0]?.total ?? 0), pagina };
  }

  async buscarDoProfessor(
    escolaId: number,
    professorId: number,
    id: number,
    hoje: string,
  ): Promise<ConteudoTurmaDaLista | null> {
    const [linha]: LinhaSql[] = await this.banco.query(`${SELECAO} AND ct.id = $4`, [
      escolaId,
      professorId,
      hoje,
      id,
    ]);
    return linha ? paraConteudo(linha) : null;
  }

  async temAtividadeRealizada(id: number): Promise<boolean> {
    const linhas: unknown[] = await this.banco.query(
      `SELECT 1 FROM vinculo_atividade v
         JOIN realizacao r ON r.crianca_id = v.crianca_id AND r.atividade_id = v.atividade_id
        WHERE v.conteudo_turma_id = $1 LIMIT 1`,
      [id],
    );
    return linhas.length > 0;
  }

  async cadastrar(escolaId: number, dados: DadosDoConteudoTurma): Promise<number> {
    const [linha]: { id: number }[] = await this.banco.query(
      `INSERT INTO conteudo_turma (escola_id, turma_id, conteudo_id, descricao, data_inicio, data_termino)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
      [
        escolaId,
        dados.turmaId,
        dados.conteudoId,
        dados.descricao,
        dados.dataInicio,
        dados.dataTermino,
      ],
    );
    return linha.id;
  }

  async alterar(id: number, dados: DadosDoConteudoTurma): Promise<void> {
    await this.banco.query(
      `UPDATE conteudo_turma
          SET turma_id = $2, conteudo_id = $3, descricao = $4, data_inicio = $5, data_termino = $6
        WHERE id = $1`,
      [id, dados.turmaId, dados.conteudoId, dados.descricao, dados.dataInicio, dados.dataTermino],
    );
  }

  /** Os vínculos associados ficam com conteudo_turma_id nulo, pela FK (RF-07.7). */
  async excluir(id: number): Promise<void> {
    await this.banco.query(`DELETE FROM conteudo_turma WHERE id = $1`, [id]);
  }

  turmasAtivasDoProfessor(
    escolaId: number,
    professorId: number,
  ): Promise<(Opcao & { anoLetivo: number })[]> {
    return this.banco.query(
      `SELECT id, nome, ano_letivo AS "anoLetivo" FROM turma
        WHERE escola_id = $1 AND professor_id = $2 AND status = 'ATIVA' ORDER BY nome`,
      [escolaId, professorId],
    );
  }

  conteudosAtivos(escolaId: number): Promise<Opcao[]> {
    return this.banco.query(
      `SELECT id, nome FROM conteudo WHERE escola_id = $1 AND status = 'ATIVA' ORDER BY nome`,
      [escolaId],
    );
  }
}
