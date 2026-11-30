import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, type EntityManager } from 'typeorm';
import { ITENS_POR_PAGINA, type Pagina } from '../compartilhado/pagina';
import {
  CriancaRepositorio,
  type AlteracaoDaCrianca,
  type DadosDaCrianca,
  type FiltrosDeCriancas,
} from './crianca.repositorio';
import type { CriancaDaLista, CriancaDetalhada, NivelAlfabetizacao } from './tipos';
import type { FiltroDeVisibilidade } from './visibilidade/visibilidade-de-criancas';

/**
 * Junta os filtros de visibilidade com OR. Cada filtro vira uma condição
 * parametrizada; sem nenhum filtro, nenhuma criança é visível.
 */
function condicaoDeVisibilidade(filtros: FiltroDeVisibilidade[], parametros: unknown[]): string {
  const partes = filtros.map((filtro) => {
    switch (filtro.tipo) {
      case 'ESCOLA':
        return 'true';
      case 'TURMAS_DO_PROFESSOR':
        parametros.push(filtro.profissionalId);
        return `c.turma_id IN (SELECT id FROM turma WHERE professor_id = $${parametros.length})`;
      case 'VINCULADAS_AO_CUIDADOR':
        parametros.push(filtro.profissionalId);
        return `EXISTS (SELECT 1 FROM crianca_cuidador x
                         WHERE x.crianca_id = c.id AND x.profissional_id = $${parametros.length})`;
      case 'DO_RESPONSAVEL':
        parametros.push(filtro.responsavelId);
        return `EXISTS (SELECT 1 FROM crianca_responsavel x
                         WHERE x.crianca_id = c.id AND x.responsavel_id = $${parametros.length})`;
    }
  });
  return partes.length > 0 ? `(${partes.join(' OR ')})` : 'false';
}

interface LinhaSql {
  id: number;
  nome: string;
  turma: string;
  serie: CriancaDaLista['serie'];
  nivel_alfabetizacao: NivelAlfabetizacao;
  status: CriancaDaLista['status'];
  total?: string;
}

@Injectable()
export class TypeOrmCriancaRepositorio extends CriancaRepositorio {
  constructor(@InjectDataSource() private readonly banco: DataSource) {
    super();
  }

  async listar(
    escolaId: number,
    visibilidade: FiltroDeVisibilidade[],
    filtros: FiltrosDeCriancas,
    pagina: number,
  ): Promise<Pagina<CriancaDaLista>> {
    const parametros: unknown[] = [
      escolaId,
      filtros.nome ?? null,
      filtros.status ?? null,
      (pagina - 1) * ITENS_POR_PAGINA,
    ];
    const visivel = condicaoDeVisibilidade(visibilidade, parametros);
    const linhas: LinhaSql[] = await this.banco.query(
      `SELECT c.id, c.nome, t.nome AS turma, t.serie, c.nivel_alfabetizacao, c.status,
              count(*) OVER () AS total
         FROM crianca c JOIN turma t ON t.id = c.turma_id
        WHERE c.escola_id = $1 AND ${visivel}
          AND ($2::text IS NULL OR lower(f_unaccent(c.nome)) LIKE '%' || lower(f_unaccent($2)) || '%')
          AND ($3::text IS NULL OR c.status = $3)
        ORDER BY c.nome, c.id
        LIMIT ${ITENS_POR_PAGINA} OFFSET $4`,
      parametros,
    );
    return {
      itens: linhas.map((l) => ({
        id: l.id,
        nome: l.nome,
        turma: l.turma,
        serie: l.serie,
        nivelAlfabetizacao: l.nivel_alfabetizacao,
        status: l.status,
      })),
      total: Number(linhas[0]?.total ?? 0),
      pagina,
    };
  }

  async buscarVisivel(
    escolaId: number,
    visibilidade: FiltroDeVisibilidade[],
    id: number,
  ): Promise<CriancaDetalhada | null> {
    const parametros: unknown[] = [escolaId, id];
    const visivel = condicaoDeVisibilidade(visibilidade, parametros);
    const [l]: (LinhaSql & {
      data_nascimento: string;
      turma_id: number;
      motivo_desativacao: CriancaDetalhada['motivoDesativacao'];
    })[] = await this.banco.query(
      `SELECT c.id, c.nome, to_char(c.data_nascimento, 'YYYY-MM-DD') AS data_nascimento,
              c.turma_id, t.nome AS turma, t.serie, c.nivel_alfabetizacao, c.status,
              c.motivo_desativacao
         FROM crianca c JOIN turma t ON t.id = c.turma_id
        WHERE c.escola_id = $1 AND c.id = $2 AND ${visivel}`,
      parametros,
    );
    if (!l) return null;
    const responsaveis: { id: number; nome: string }[] = await this.banco.query(
      `SELECT r.id, u.nome FROM crianca_responsavel cr
         JOIN responsavel r ON r.id = cr.responsavel_id JOIN usuario u ON u.id = r.usuario_id
        WHERE cr.crianca_id = $1 ORDER BY u.nome`,
      [id],
    );
    const cuidadores: { id: number; nome: string }[] = await this.banco.query(
      `SELECT p.id, u.nome FROM crianca_cuidador cc
         JOIN profissional p ON p.id = cc.profissional_id JOIN usuario u ON u.id = p.usuario_id
        WHERE cc.crianca_id = $1 ORDER BY u.nome`,
      [id],
    );
    return {
      id: l.id,
      nome: l.nome,
      dataNascimento: l.data_nascimento,
      turmaId: l.turma_id,
      turma: l.turma,
      serie: l.serie,
      nivelAlfabetizacao: l.nivel_alfabetizacao,
      status: l.status,
      motivoDesativacao: l.motivo_desativacao,
      responsaveis,
      cuidadores,
    };
  }

  listarVisiveis(
    escolaId: number,
    visibilidade: FiltroDeVisibilidade[],
    somenteAtivas: boolean,
  ): Promise<{ id: number; nome: string; turma: string }[]> {
    const parametros: unknown[] = [escolaId, somenteAtivas];
    const visivel = condicaoDeVisibilidade(visibilidade, parametros);
    return this.banco.query(
      `SELECT c.id, c.nome, t.nome AS turma
         FROM crianca c JOIN turma t ON t.id = c.turma_id
        WHERE c.escola_id = $1 AND ${visivel} AND (NOT $2 OR c.status = 'ATIVO')
        ORDER BY c.nome, c.id`,
      parametros,
    );
  }

  cadastrar(dados: DadosDaCrianca, usuarioId: number): Promise<number> {
    return this.banco.transaction(async (manager) => {
      await this.informarAutor(manager, usuarioId);
      const [crianca]: { id: number }[] = await manager.query(
        `INSERT INTO crianca (escola_id, nome, data_nascimento, turma_id, nivel_alfabetizacao, status)
         VALUES ($1, $2, $3, $4, $5, 'ATIVO') RETURNING id`,
        [dados.escolaId, dados.nome, dados.dataNascimento, dados.turmaId, dados.nivelAlfabetizacao],
      );
      await this.vincular(manager, crianca.id, dados.responsaveis, dados.cuidadores);
      return crianca.id;
    });
  }

  async alterar(id: number, dados: AlteracaoDaCrianca, usuarioId: number): Promise<void> {
    await this.banco.transaction(async (manager) => {
      await this.informarAutor(manager, usuarioId);
      await manager.query(
        `UPDATE crianca SET nome = $2, data_nascimento = $3, nivel_alfabetizacao = $4,
                            status = $5, motivo_desativacao = $6
          WHERE id = $1`,
        [
          id,
          dados.nome,
          dados.dataNascimento,
          dados.nivelAlfabetizacao,
          dados.status,
          dados.motivoDesativacao,
        ],
      );
      // Cuidadores: a lista enviada substitui a atual (RF-05.10).
      await manager.query(
        `DELETE FROM crianca_cuidador WHERE crianca_id = $1 AND profissional_id <> ALL($2)`,
        [id, dados.cuidadores],
      );
      // Responsáveis: só acrescenta (RF-05.10).
      await this.vincular(manager, id, dados.novosResponsaveis, dados.cuidadores);
    });
  }

  async alterarNivel(id: number, nivel: NivelAlfabetizacao, usuarioId: number): Promise<void> {
    await this.banco.transaction(async (manager) => {
      await this.informarAutor(manager, usuarioId);
      await manager.query(`UPDATE crianca SET nivel_alfabetizacao = $2 WHERE id = $1`, [id, nivel]);
    });
  }

  async contarResponsaveisAtivos(id: number, extras: number[]): Promise<number> {
    const [linha]: { total: string }[] = await this.banco.query(
      `SELECT count(DISTINCT r.id) AS total
         FROM responsavel r JOIN usuario u ON u.id = r.usuario_id AND u.status = 'ATIVO'
        WHERE r.id = ANY($2)
           OR r.id IN (SELECT responsavel_id FROM crianca_responsavel WHERE crianca_id = $1)`,
      [id, extras],
    );
    return Number(linha.total);
  }

  async contarCuidadoresAtivos(cuidadores: number[]): Promise<number> {
    const [linha]: { total: string }[] = await this.banco.query(
      `SELECT count(*) AS total
         FROM profissional p
         JOIN usuario u ON u.id = p.usuario_id AND u.status = 'ATIVO'
         JOIN profissional_perfil pp ON pp.profissional_id = p.id AND pp.perfil = 'CUIDADOR'
        WHERE p.id = ANY($1)`,
      [cuidadores],
    );
    return Number(linha.total);
  }

  /** RF-05.7: a trigger lê o autor da alteração do nível desta variável. */
  private async informarAutor(manager: EntityManager, usuarioId: number): Promise<void> {
    await manager.query(`SELECT set_config('app.usuario_id', $1, true)`, [String(usuarioId)]);
  }

  private async vincular(
    manager: EntityManager,
    criancaId: number,
    responsaveis: number[],
    cuidadores: number[],
  ): Promise<void> {
    for (const responsavel of responsaveis) {
      await manager.query(
        `INSERT INTO crianca_responsavel (crianca_id, responsavel_id) VALUES ($1, $2)
         ON CONFLICT DO NOTHING`,
        [criancaId, responsavel],
      );
    }
    for (const cuidador of cuidadores) {
      await manager.query(
        `INSERT INTO crianca_cuidador (crianca_id, profissional_id) VALUES ($1, $2)
         ON CONFLICT DO NOTHING`,
        [criancaId, cuidador],
      );
    }
  }
}
