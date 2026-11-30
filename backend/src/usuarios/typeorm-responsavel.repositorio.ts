import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { ITENS_POR_PAGINA, type Pagina } from '../compartilhado/pagina';
import {
  ResponsavelRepositorio,
  type AlteracaoDoResponsavel,
  type DadosDoResponsavel,
  type FiltrosDeResponsaveis,
  type LinhaDeResponsavel,
  type ResponsavelCompleto,
} from './responsavel.repositorio';
import type { ItemPendente } from './tipos';

interface LinhaSql {
  id: number;
  usuario_id: number;
  escola_id: number;
  nome: string;
  cpf: string;
  parentesco: LinhaDeResponsavel['parentesco'];
  email: string;
  telefone: string;
  status: LinhaDeResponsavel['status'];
  deve_trocar_senha: boolean;
  motivo_desativacao: ResponsavelCompleto['motivoDesativacao'];
  criancas: string[];
  total: string;
}

@Injectable()
export class TypeOrmResponsavelRepositorio extends ResponsavelRepositorio {
  constructor(@InjectDataSource() private readonly banco: DataSource) {
    super();
  }

  async listar(
    escolaId: number,
    filtros: FiltrosDeResponsaveis,
    pagina: number,
  ): Promise<Pagina<LinhaDeResponsavel>> {
    // Nome e e-mail sem diferenciar maiúsculas e acentos (RG09).
    const linhas: LinhaSql[] = await this.banco.query(
      `SELECT r.id, u.nome, r.cpf, r.parentesco, u.email, u.status, u.deve_trocar_senha,
              COALESCE((SELECT array_agg(c.nome ORDER BY c.nome)
                          FROM crianca_responsavel cr JOIN crianca c ON c.id = cr.crianca_id
                         WHERE cr.responsavel_id = r.id), '{}') AS criancas,
              count(*) OVER () AS total
         FROM responsavel r
         JOIN usuario u ON u.id = r.usuario_id
        WHERE r.escola_id = $1
          AND ($2::text IS NULL OR lower(f_unaccent(u.nome)) LIKE '%' || lower(f_unaccent($2)) || '%')
          AND ($3::text IS NULL OR r.cpf LIKE '%' || $3 || '%')
          AND ($4::text IS NULL OR lower(f_unaccent(u.email)) LIKE '%' || lower(f_unaccent($4)) || '%')
          AND ($5::text IS NULL OR u.status = $5)
        ORDER BY u.nome, r.id
        LIMIT ${ITENS_POR_PAGINA} OFFSET $6`,
      [
        escolaId,
        filtros.nome ?? null,
        filtros.cpf ?? null,
        filtros.email ?? null,
        filtros.status ?? null,
        (pagina - 1) * ITENS_POR_PAGINA,
      ],
    );
    return {
      itens: linhas.map((l) => ({
        id: l.id,
        nome: l.nome,
        cpf: l.cpf,
        parentesco: l.parentesco,
        email: l.email,
        criancas: l.criancas,
        status: l.status,
        deveTrocarSenha: l.deve_trocar_senha,
      })),
      total: Number(linhas[0]?.total ?? 0),
      pagina,
    };
  }

  async buscarPorId(escolaId: number, id: number): Promise<ResponsavelCompleto | null> {
    const [l]: LinhaSql[] = await this.banco.query(
      `SELECT r.id, r.usuario_id, r.escola_id, u.nome, r.cpf, r.parentesco, u.email, u.telefone,
              u.status, r.motivo_desativacao
         FROM responsavel r JOIN usuario u ON u.id = r.usuario_id
        WHERE r.escola_id = $1 AND r.id = $2`,
      [escolaId, id],
    );
    if (!l) return null;
    return {
      id: l.id,
      usuarioId: l.usuario_id,
      escolaId: l.escola_id,
      nome: l.nome,
      cpf: l.cpf,
      parentesco: l.parentesco,
      email: l.email,
      telefone: l.telefone,
      status: l.status,
      motivoDesativacao: l.motivo_desativacao,
    };
  }

  async cpfEmUso(escolaId: number, cpf: string, excetoId?: number): Promise<boolean> {
    const linhas: unknown[] = await this.banco.query(
      `SELECT 1 FROM responsavel WHERE escola_id = $1 AND cpf = $2 AND ($3::int IS NULL OR id <> $3)`,
      [escolaId, cpf, excetoId ?? null],
    );
    return linhas.length > 0;
  }

  criancasSoComEsteResponsavel(responsavelId: number): Promise<ItemPendente[]> {
    // Crianças ativas vinculadas a ele sem outro responsável ativo.
    return this.banco.query(
      `SELECT c.id, c.nome
         FROM crianca c
         JOIN crianca_responsavel cr ON cr.crianca_id = c.id AND cr.responsavel_id = $1
        WHERE c.status = 'ATIVO'
          AND NOT EXISTS (
            SELECT 1
              FROM crianca_responsavel outro
              JOIN responsavel r ON r.id = outro.responsavel_id
              JOIN usuario u ON u.id = r.usuario_id AND u.status = 'ATIVO'
             WHERE outro.crianca_id = c.id AND outro.responsavel_id <> $1)
        ORDER BY c.nome`,
      [responsavelId],
    );
  }

  listarOpcoes(escolaId: number): Promise<ItemPendente[]> {
    return this.banco.query(
      `SELECT r.id, u.nome FROM responsavel r JOIN usuario u ON u.id = r.usuario_id
        WHERE r.escola_id = $1 AND u.status = 'ATIVO' ORDER BY u.nome`,
      [escolaId],
    );
  }

  cadastrar(dados: DadosDoResponsavel & { senhaHash: string }): Promise<number> {
    return this.banco.transaction(async (manager) => {
      const [usuario]: { id: number }[] = await manager.query(
        `INSERT INTO usuario (escola_id, nome, email, telefone, senha_hash, deve_trocar_senha, status)
         VALUES ($1, $2, $3, $4, $5, true, 'ATIVO') RETURNING id`,
        [dados.escolaId, dados.nome, dados.email, dados.telefone, dados.senhaHash],
      );
      const [responsavel]: { id: number }[] = await manager.query(
        `INSERT INTO responsavel (usuario_id, escola_id, cpf, parentesco)
         VALUES ($1, $2, $3, $4) RETURNING id`,
        [usuario.id, dados.escolaId, dados.cpf, dados.parentesco],
      );
      return responsavel.id;
    });
  }

  async alterar(dados: AlteracaoDoResponsavel, criancasADesativar: number[]): Promise<void> {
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
      await manager.query(
        `UPDATE responsavel SET cpf = $2, parentesco = $3, motivo_desativacao = $4 WHERE id = $1`,
        [dados.id, dados.cpf, dados.parentesco, dados.motivoDesativacao],
      );
      // RF-04.6: crianças desativadas com o motivo "Sem responsável ativo".
      if (criancasADesativar.length > 0) {
        await manager.query(
          `UPDATE crianca SET status = 'DESATIVADO', motivo_desativacao = 'SEM_RESPONSAVEL_ATIVO'
            WHERE id = ANY($1) AND escola_id = $2`,
          [criancasADesativar, dados.escolaId],
        );
      }
    });
  }
}
