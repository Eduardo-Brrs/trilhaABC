import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, Repository } from 'typeorm';
import { ITENS_POR_PAGINA, type Pagina } from '../compartilhado/pagina';
import type { DadosDaTurma, Serie, StatusTurma, TurmaDaLista } from './tipos';
import { Turma } from './turma.entity';
import { TurmaRepositorio, type FiltrosDeTurmas } from './turma.repositorio';

interface LinhaSql {
  id: number;
  nome: string;
  serie: Serie;
  ano_letivo: number;
  professor: string;
  criancas: string;
  status: StatusTurma;
  total: string;
}

@Injectable()
export class TypeOrmTurmaRepositorio extends TurmaRepositorio {
  constructor(@InjectRepository(Turma) private readonly turmas: Repository<Turma>) {
    super();
  }

  async listar(
    escolaId: number,
    filtros: FiltrosDeTurmas,
    pagina: number,
  ): Promise<Pagina<TurmaDaLista>> {
    // Nome e professor sem diferenciar maiúsculas e acentos (RG09).
    const linhas: LinhaSql[] = await this.turmas.query(
      `SELECT t.id, t.nome, t.serie, t.ano_letivo, u.nome AS professor, t.status,
              (SELECT count(*) FROM crianca c WHERE c.turma_id = t.id AND c.status = 'ATIVO') AS criancas,
              count(*) OVER () AS total
         FROM turma t
         JOIN profissional p ON p.id = t.professor_id
         JOIN usuario u ON u.id = p.usuario_id
        WHERE t.escola_id = $1
          AND ($2::text IS NULL OR lower(f_unaccent(t.nome)) LIKE '%' || lower(f_unaccent($2)) || '%')
          AND ($3::text IS NULL OR lower(f_unaccent(u.nome)) LIKE '%' || lower(f_unaccent($3)) || '%')
          AND ($4::text IS NULL OR t.serie = $4)
          AND ($5::int IS NULL OR t.ano_letivo = $5)
          AND ($6::text IS NULL OR t.status = $6)
        ORDER BY t.nome, t.id
        LIMIT ${ITENS_POR_PAGINA} OFFSET $7`,
      [
        escolaId,
        filtros.nome ?? null,
        filtros.professor ?? null,
        filtros.serie ?? null,
        filtros.anoLetivo ?? null,
        filtros.status ?? null,
        (pagina - 1) * ITENS_POR_PAGINA,
      ],
    );
    return {
      itens: linhas.map((l) => ({
        id: l.id,
        nome: l.nome,
        serie: l.serie,
        anoLetivo: l.ano_letivo,
        professor: l.professor,
        criancas: Number(l.criancas),
        status: l.status,
      })),
      total: Number(linhas[0]?.total ?? 0),
      pagina,
    };
  }

  buscarPorId(escolaId: number, id: number): Promise<Turma | null> {
    return this.turmas.findOneBy({ escolaId, id });
  }

  nomeEmUso(
    escolaId: number,
    nome: string,
    anoLetivo: number,
    excetoId?: number,
  ): Promise<boolean> {
    return this.turmas.existsBy(
      excetoId === undefined
        ? { escolaId, nome, anoLetivo }
        : { escolaId, nome, anoLetivo, id: Not(excetoId) },
    );
  }

  async contarCriancasAtivas(turmaId: number): Promise<number> {
    const [linha]: { total: string }[] = await this.turmas.query(
      `SELECT count(*) AS total FROM crianca WHERE turma_id = $1 AND status = 'ATIVO'`,
      [turmaId],
    );
    return Number(linha.total);
  }

  listarOpcoes(
    escolaId: number,
    anoLetivo: number,
  ): Promise<{ id: number; nome: string; serie: Serie }[]> {
    return this.turmas.find({
      select: { id: true, nome: true, serie: true },
      where: { escolaId, anoLetivo, status: 'ATIVA' },
      order: { nome: 'ASC' },
    });
  }

  async cadastrar(escolaId: number, dados: DadosDaTurma): Promise<number> {
    const turma = await this.turmas.save(
      this.turmas.create({ ...dados, escolaId, status: 'ATIVA' }),
    );
    return turma.id;
  }

  async alterar(id: number, dados: DadosDaTurma & { status: StatusTurma }): Promise<void> {
    await this.turmas.update({ id }, dados);
  }
}
