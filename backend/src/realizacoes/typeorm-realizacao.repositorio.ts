import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { RealizacaoRepositorio } from './realizacao.repositorio';
import type { AtividadeParaRealizar, AtividadePendente, DadosDoRegistro } from './tipos';

// Vínculo da criança com a atividade, ainda sem realização.
const PENDENTE = `
  FROM vinculo_atividade v
  JOIN atividade a ON a.id = v.atividade_id
 WHERE v.crianca_id = $1
   AND NOT EXISTS (SELECT 1 FROM realizacao r
                    WHERE r.crianca_id = v.crianca_id AND r.atividade_id = v.atividade_id)`;

@Injectable()
export class TypeOrmRealizacaoRepositorio extends RealizacaoRepositorio {
  constructor(@InjectDataSource() private readonly banco: DataSource) {
    super();
  }

  atividadesPendentes(criancaId: number): Promise<AtividadePendente[]> {
    return this.banco.query(
      `SELECT a.id AS "atividadeId", a.titulo, a.formato, a.duracao_minutos AS "duracaoMinutos",
              (SELECT c.nome FROM conteudo_turma ct JOIN conteudo c ON c.id = ct.conteudo_id
                WHERE ct.id = v.conteudo_turma_id) AS "conteudoTurma"
       ${PENDENTE}
       ORDER BY v.vinculado_em, v.id`,
      [criancaId],
    );
  }

  async atividadeParaRealizar(
    criancaId: number,
    atividadeId: number,
  ): Promise<AtividadeParaRealizar | null> {
    const [a]: (Omit<AtividadeParaRealizar, 'questoes'> & { id: number })[] =
      await this.banco.query(
        `SELECT a.id, a.titulo, a.formato, a.enunciado, a.texto, a.link_video AS "linkVideo",
              a.orientacoes, a.duracao_minutos AS "duracaoMinutos"
       ${PENDENTE} AND a.id = $2`,
        [criancaId, atividadeId],
      );
    if (!a) return null;
    const questoes: { id: number; ordem: number; pergunta: string }[] = await this.banco.query(
      `SELECT id, ordem, pergunta FROM questao WHERE atividade_id = $1 ORDER BY ordem`,
      [atividadeId],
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
      [atividadeId],
    );
    return {
      ...a,
      questoes: questoes.map((q) => ({
        ...q,
        alternativas: alternativas
          .filter((al) => al.questao_id === q.id)
          .map(({ id, ordem, texto, correta }) => ({ id, ordem, texto, correta })),
      })),
    };
  }

  estadosAtivos(escolaId: number): Promise<{ id: number; nome: string }[]> {
    return this.banco.query(
      `SELECT id, nome FROM estado_crianca WHERE escola_id = $1 AND status = 'ATIVA' ORDER BY nome`,
      [escolaId],
    );
  }

  registrar(dados: DadosDoRegistro): Promise<number> {
    return this.banco.transaction(async (manager) => {
      const [realizacao]: { id: number }[] = await manager.query(
        `INSERT INTO realizacao (escola_id, crianca_id, atividade_id, registrado_por, iniciada_em,
                                 concluida_em, atencao, engajamento, interesse, estado_antes_id,
                                 estado_depois_id, observacoes)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) RETURNING id`,
        [
          dados.escolaId,
          dados.criancaId,
          dados.atividadeId,
          dados.responsavelId,
          dados.iniciadaEm,
          dados.concluidaEm,
          dados.atencao,
          dados.engajamento,
          dados.interesse,
          dados.estadoAntesId,
          dados.estadoDepoisId,
          dados.observacoes || null,
        ],
      );
      for (const resposta of dados.respostas) {
        await manager.query(
          `INSERT INTO realizacao_resposta (realizacao_id, atividade_id, questao_id, alternativa_id)
           VALUES ($1, $2, $3, $4)`,
          [realizacao.id, dados.atividadeId, resposta.questaoId, resposta.alternativaId],
        );
      }
      return realizacao.id;
    });
  }
}
