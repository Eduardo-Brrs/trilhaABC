import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { InicioRepositorio } from './inicio.repositorio';
import type { CriancaDoQuadro } from './tipos';

// Vínculo ainda sem realização.
const NAO_REALIZADO = `NOT EXISTS (SELECT 1 FROM realizacao r
                                    WHERE r.crianca_id = v.crianca_id
                                      AND r.atividade_id = v.atividade_id)`;

// Quantidades de cada criança: atividades a realizar e assuntos pendentes
// (regra do RF14 do documento, a mesma do acompanhamento).
const CRIANCA_COM_QUANTIDADES = `
  SELECT c.nome,
         (SELECT count(*) FROM vinculo_atividade v
           WHERE v.crianca_id = c.id AND ${NAO_REALIZADO})::int AS "aRealizar",
         (SELECT count(*) FROM conteudo_turma ct JOIN turma t ON t.id = ct.turma_id
           WHERE ct.turma_id = c.turma_id
             AND extract(year FROM ct.data_inicio) = t.ano_letivo
             AND ct.data_termino < $2::date
             AND EXISTS (SELECT 1 FROM vinculo_atividade v
                          WHERE v.crianca_id = c.id AND v.conteudo_turma_id = ct.id
                            AND ${NAO_REALIZADO}))::int AS pendentes
    FROM crianca c`;

@Injectable()
export class TypeOrmInicioRepositorio extends InicioRepositorio {
  constructor(@InjectDataSource() private readonly banco: DataSource) {
    super();
  }

  private async contar(sql: string, parametros: unknown[]): Promise<number> {
    const [linha]: { total: number }[] = await this.banco.query(sql, parametros);
    return Number(linha.total);
  }

  primeiroAcessoPendente(escolaId: number): Promise<number> {
    return this.contar(
      `SELECT count(*) AS total FROM usuario
        WHERE escola_id = $1 AND status = 'ATIVO' AND deve_trocar_senha`,
      [escolaId],
    );
  }

  criancasSemVinculo(escolaId: number): Promise<number> {
    return this.contar(
      `SELECT count(*) AS total FROM crianca c
        WHERE c.escola_id = $1 AND c.status = 'ATIVO'
          AND NOT EXISTS (SELECT 1 FROM vinculo_atividade v WHERE v.crianca_id = c.id)`,
      [escolaId],
    );
  }

  turmasSemConteudoEmAndamento(escolaId: number, hoje: string): Promise<number> {
    return this.contar(
      `SELECT count(*) AS total FROM turma t
        WHERE t.escola_id = $1 AND t.status = 'ATIVA'
          AND NOT EXISTS (SELECT 1 FROM conteudo_turma ct
                           WHERE ct.turma_id = t.id
                             AND $2::date BETWEEN ct.data_inicio AND ct.data_termino)`,
      [escolaId, hoje],
    );
  }

  async turmasDoProfessor(profissionalId: number): Promise<string[]> {
    const linhas: { nome: string }[] = await this.banco.query(
      `SELECT nome FROM turma WHERE professor_id = $1 AND status = 'ATIVA' ORDER BY nome`,
      [profissionalId],
    );
    return linhas.map((l) => l.nome);
  }

  async conteudosEmAndamento(profissionalId: number, hoje: string): Promise<string[]> {
    const linhas: { nome: string }[] = await this.banco.query(
      `SELECT DISTINCT c.nome
         FROM conteudo_turma ct
         JOIN turma t ON t.id = ct.turma_id AND t.status = 'ATIVA'
         JOIN conteudo c ON c.id = ct.conteudo_id
        WHERE t.professor_id = $1 AND $2::date BETWEEN ct.data_inicio AND ct.data_termino
        ORDER BY c.nome`,
      [profissionalId, hoje],
    );
    return linhas.map((l) => l.nome);
  }

  criancasDoCuidador(profissionalId: number, hoje: string): Promise<CriancaDoQuadro[]> {
    return this.banco.query(
      `${CRIANCA_COM_QUANTIDADES}
        JOIN crianca_cuidador cc ON cc.crianca_id = c.id AND cc.profissional_id = $1
       WHERE c.status = 'ATIVO'
       ORDER BY c.nome`,
      [profissionalId, hoje],
    );
  }

  criancasDoResponsavel(responsavelId: number, hoje: string): Promise<CriancaDoQuadro[]> {
    return this.banco.query(
      `${CRIANCA_COM_QUANTIDADES}
        JOIN crianca_responsavel cr ON cr.crianca_id = c.id AND cr.responsavel_id = $1
       WHERE c.status = 'ATIVO'
       ORDER BY c.nome`,
      [responsavelId, hoje],
    );
  }
}
