import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, type EntityManager } from 'typeorm';
import { ITENS_POR_PAGINA, type Pagina } from '../compartilhado/pagina';
import {
  ProfissionalRepositorio,
  type AlteracaoDoProfissional,
  type DadosDoProfissional,
  type FiltrosDeProfissionais,
  type LinhaDeProfissional,
  type ProfissionalCompleto,
} from './profissional.repositorio';
import type { ItemPendente, PerfilProfissional, Substituicoes } from './tipos';

interface LinhaSql {
  id: number;
  usuario_id: number;
  escola_id: number;
  nome: string;
  cpf: string;
  email: string;
  telefone: string;
  status: 'ATIVO' | 'DESATIVADO';
  deve_trocar_senha: boolean;
  perfis: PerfilProfissional[];
  total?: string;
}

// Seleção comum: profissional, usuário e perfis agregados.
const SELECAO = `
  SELECT p.id, p.usuario_id, p.escola_id, u.nome, p.cpf, u.email, u.telefone, u.status,
         u.deve_trocar_senha,
         COALESCE(array_agg(pp.perfil ORDER BY pp.perfil) FILTER (WHERE pp.perfil IS NOT NULL),
                  '{}') AS perfis`;
const ORIGEM = `
  FROM profissional p
  JOIN usuario u ON u.id = p.usuario_id
  LEFT JOIN profissional_perfil pp ON pp.profissional_id = p.id`;
const AGRUPAMENTO = `
  GROUP BY p.id, p.usuario_id, p.escola_id, u.nome, p.cpf, u.email, u.telefone, u.status,
           u.deve_trocar_senha`;

function paraLinha(linha: LinhaSql): LinhaDeProfissional {
  return {
    id: linha.id,
    nome: linha.nome,
    cpf: linha.cpf,
    email: linha.email,
    perfis: linha.perfis,
    status: linha.status,
    deveTrocarSenha: linha.deve_trocar_senha,
  };
}

@Injectable()
export class TypeOrmProfissionalRepositorio extends ProfissionalRepositorio {
  constructor(@InjectDataSource() private readonly banco: DataSource) {
    super();
  }

  async listar(
    escolaId: number,
    filtros: FiltrosDeProfissionais,
    pagina: number,
  ): Promise<Pagina<LinhaDeProfissional>> {
    // Nome sem diferenciar maiúsculas e acentos (RG09), CPF por trecho dos dígitos.
    const linhas: LinhaSql[] = await this.banco.query(
      `${SELECAO}, count(*) OVER () AS total
       ${ORIGEM}
       WHERE p.escola_id = $1
         AND ($2::text IS NULL OR lower(f_unaccent(u.nome)) LIKE '%' || lower(f_unaccent($2)) || '%')
         AND ($3::text IS NULL OR p.cpf LIKE '%' || $3 || '%')
         AND ($4::text IS NULL OR EXISTS (SELECT 1 FROM profissional_perfil x
                                           WHERE x.profissional_id = p.id AND x.perfil = $4))
         AND ($5::text IS NULL OR u.status = $5)
       ${AGRUPAMENTO}
       ORDER BY u.nome, p.id
       LIMIT ${ITENS_POR_PAGINA} OFFSET $6`,
      [
        escolaId,
        filtros.nome ?? null,
        filtros.cpf ?? null,
        filtros.perfil ?? null,
        filtros.status ?? null,
        (pagina - 1) * ITENS_POR_PAGINA,
      ],
    );
    return { itens: linhas.map(paraLinha), total: Number(linhas[0]?.total ?? 0), pagina };
  }

  async buscarPorId(escolaId: number, id: number): Promise<ProfissionalCompleto | null> {
    const linhas: LinhaSql[] = await this.banco.query(
      `${SELECAO} ${ORIGEM} WHERE p.escola_id = $1 AND p.id = $2 ${AGRUPAMENTO}`,
      [escolaId, id],
    );
    const linha = linhas[0];
    if (!linha) return null;
    return {
      ...paraLinha(linha),
      usuarioId: linha.usuario_id,
      escolaId: linha.escola_id,
      telefone: linha.telefone,
    };
  }

  async cpfEmUso(escolaId: number, cpf: string, excetoId?: number): Promise<boolean> {
    const linhas: unknown[] = await this.banco.query(
      `SELECT 1 FROM profissional WHERE escola_id = $1 AND cpf = $2 AND ($3::int IS NULL OR id <> $3)`,
      [escolaId, cpf, excetoId ?? null],
    );
    return linhas.length > 0;
  }

  listarOpcoes(escolaId: number, perfil: PerfilProfissional): Promise<ItemPendente[]> {
    return this.banco.query(
      `SELECT p.id, u.nome
         FROM profissional p
         JOIN usuario u ON u.id = p.usuario_id
         JOIN profissional_perfil pp ON pp.profissional_id = p.id AND pp.perfil = $2
        WHERE p.escola_id = $1 AND u.status = 'ATIVO'
        ORDER BY u.nome`,
      [escolaId, perfil],
    );
  }

  async contarGestoresAtivos(escolaId: number, excetoId: number): Promise<number> {
    const linhas: { total: string }[] = await this.banco.query(
      `SELECT count(*) AS total
         FROM profissional p
         JOIN usuario u ON u.id = p.usuario_id
         JOIN profissional_perfil pp ON pp.profissional_id = p.id AND pp.perfil = 'GESTOR'
        WHERE p.escola_id = $1 AND u.status = 'ATIVO' AND p.id <> $2`,
      [escolaId, excetoId],
    );
    return Number(linhas[0].total);
  }

  turmasAtivasDoProfessor(profissionalId: number): Promise<ItemPendente[]> {
    return this.banco.query(
      `SELECT id, nome FROM turma WHERE professor_id = $1 AND status = 'ATIVA' ORDER BY nome`,
      [profissionalId],
    );
  }

  criancasSoComEsteCuidador(profissionalId: number): Promise<ItemPendente[]> {
    // Crianças ativas vinculadas a ele sem outro cuidador/pedagogo ativo.
    return this.banco.query(
      `SELECT c.id, c.nome
         FROM crianca c
         JOIN crianca_cuidador cc ON cc.crianca_id = c.id AND cc.profissional_id = $1
        WHERE c.status = 'ATIVO'
          AND NOT EXISTS (
            SELECT 1
              FROM crianca_cuidador outro
              JOIN profissional p ON p.id = outro.profissional_id
              JOIN usuario u ON u.id = p.usuario_id AND u.status = 'ATIVO'
              JOIN profissional_perfil pp ON pp.profissional_id = p.id AND pp.perfil = 'CUIDADOR'
             WHERE outro.crianca_id = c.id AND outro.profissional_id <> $1)
        ORDER BY c.nome`,
      [profissionalId],
    );
  }

  cadastrar(dados: DadosDoProfissional & { senhaHash: string }): Promise<number> {
    return this.banco.transaction(async (manager) => {
      const [usuario]: { id: number }[] = await manager.query(
        `INSERT INTO usuario (escola_id, nome, email, telefone, senha_hash, deve_trocar_senha, status)
         VALUES ($1, $2, $3, $4, $5, true, 'ATIVO') RETURNING id`,
        [dados.escolaId, dados.nome, dados.email, dados.telefone, dados.senhaHash],
      );
      const [profissional]: { id: number }[] = await manager.query(
        `INSERT INTO profissional (usuario_id, escola_id, cpf) VALUES ($1, $2, $3) RETURNING id`,
        [usuario.id, dados.escolaId, dados.cpf],
      );
      await this.gravarPerfis(manager, profissional.id, dados.perfis);
      return profissional.id;
    });
  }

  async alterar(dados: AlteracaoDoProfissional, substituicoes: Substituicoes): Promise<void> {
    await this.banco.transaction(async (manager) => {
      await manager.query(
        `UPDATE usuario SET nome = $2, email = $3, telefone = $4, status = $5 WHERE id = $1`,
        [dados.usuarioId, dados.nome, dados.email, dados.telefone, dados.status],
      );
      if (dados.novaSenhaHash) {
        await manager.query(
          `UPDATE usuario SET senha_hash = $2, deve_trocar_senha = true WHERE id = $1`,
          [dados.usuarioId, dados.novaSenhaHash],
        );
      }
      await manager.query(`UPDATE profissional SET cpf = $2 WHERE id = $1`, [dados.id, dados.cpf]);
      await manager.query(
        `DELETE FROM profissional_perfil WHERE profissional_id = $1 AND perfil <> ALL($2)`,
        [dados.id, dados.perfis],
      );
      await this.gravarPerfis(manager, dados.id, dados.perfis);

      // Substituições (RF-02.7 e RF-02.8).
      for (const { turmaId, professorId } of substituicoes.turmas) {
        await manager.query(`UPDATE turma SET professor_id = $2 WHERE id = $1 AND escola_id = $3`, [
          turmaId,
          professorId,
          dados.escolaId,
        ]);
      }
      for (const { criancaId, cuidadorId } of substituicoes.criancas) {
        await manager.query(
          `DELETE FROM crianca_cuidador WHERE crianca_id = $1 AND profissional_id = $2`,
          [criancaId, dados.id],
        );
        await manager.query(
          `INSERT INTO crianca_cuidador (crianca_id, profissional_id) VALUES ($1, $2)
           ON CONFLICT DO NOTHING`,
          [criancaId, cuidadorId],
        );
      }
    });
  }

  private async gravarPerfis(
    manager: EntityManager,
    profissionalId: number,
    perfis: PerfilProfissional[],
  ): Promise<void> {
    for (const perfil of perfis) {
      await manager.query(
        `INSERT INTO profissional_perfil (profissional_id, perfil) VALUES ($1, $2)
         ON CONFLICT DO NOTHING`,
        [profissionalId, perfil],
      );
    }
  }
}
