import type { INestApplication, Type } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { Client } from 'pg';
import request from 'supertest';
import { AppModule } from '../../src/app.module';
import { configurarApp } from '../../src/configurar-app';
import { conectar } from '../banco/ajudantes';

export const SENHA = 'senha123';

/** CPF válido (com dígitos verificadores) a partir de um número. */
export function cpfValido(numero: number): string {
  const base = String(100000000 + (numero % 800000000)).slice(0, 9);
  const digito = (parcial: string) => {
    let soma = 0;
    for (let i = 0; i < parcial.length; i++) soma += Number(parcial[i]) * (parcial.length + 1 - i);
    const resto = (soma * 10) % 11;
    return resto === 10 ? 0 : resto;
  };
  const com1 = base + digito(base);
  return com1 + digito(com1);
}
type Perfil = 'GESTOR' | 'PROFESSOR' | 'CUIDADOR';

export interface Pessoa {
  profissionalId: number;
  usuarioId: number;
  email: string;
}

/**
 * Cenário dos testes de rota: sobe a API como em produção e cria os dados
 * pela conta admin, numa escola própria, apagados no fim.
 */
export class Cenario {
  app!: INestApplication;
  admin!: Client;
  private readonly escolas: number[] = [];
  private sequencia = 0;

  constructor(private readonly prefixo: string) {}

  async iniciar(controllersExtras: Type[] = []): Promise<void> {
    this.admin = await conectar('admin');
    const modulo = await Test.createTestingModule({
      imports: [AppModule],
      controllers: controllersExtras,
    }).compile();
    this.app = modulo.createNestApplication();
    configurarApp(this.app);
    await this.app.init();
  }

  async encerrar(): Promise<void> {
    await this.app.close();
    const ids = this.escolas;
    const porEscola = (tabela: string) =>
      this.admin.query(`DELETE FROM ${tabela} WHERE escola_id = ANY($1)`, [ids]);
    await this.admin.query(
      `DELETE FROM realizacao_resposta WHERE realizacao_id IN (SELECT id FROM realizacao WHERE escola_id = ANY($1))`,
      [ids],
    );
    await porEscola('realizacao');
    await porEscola('vinculo_atividade');
    await this.admin.query(
      `DELETE FROM alternativa WHERE questao_id IN (SELECT q.id FROM questao q JOIN atividade a ON a.id = q.atividade_id WHERE a.escola_id = ANY($1))`,
      [ids],
    );
    await this.admin.query(
      `DELETE FROM questao WHERE atividade_id IN (SELECT id FROM atividade WHERE escola_id = ANY($1))`,
      [ids],
    );
    await porEscola('atividade');
    await porEscola('conteudo_turma');
    await this.admin.query(
      `DELETE FROM crianca_cuidador WHERE crianca_id IN (SELECT id FROM crianca WHERE escola_id = ANY($1))`,
      [ids],
    );
    await this.admin.query(
      `DELETE FROM crianca_responsavel WHERE crianca_id IN (SELECT id FROM crianca WHERE escola_id = ANY($1))`,
      [ids],
    );
    await porEscola('historico_nivel_crianca');
    await porEscola('crianca');
    await porEscola('turma');
    await this.admin.query(
      `DELETE FROM sessao WHERE usuario_id IN (SELECT id FROM usuario WHERE escola_id = ANY($1))`,
      [ids],
    );
    await this.admin.query(
      `DELETE FROM profissional_perfil WHERE profissional_id IN (SELECT id FROM profissional WHERE escola_id = ANY($1))`,
      [ids],
    );
    await porEscola('profissional');
    await porEscola('responsavel');
    await porEscola('usuario');
    await porEscola('conteudo');
    await porEscola('estado_crianca');
    await this.admin.query('DELETE FROM escola WHERE id = ANY($1)', [ids]);
    await this.admin.end();
  }

  get http() {
    return request(this.app.getHttpServer());
  }

  async criarEscola(): Promise<number> {
    const inep = String(93000000 + Math.floor(Math.random() * 999999)).slice(0, 8);
    const { rows } = await this.admin.query<{ id: number }>(
      `INSERT INTO escola (codigo_inep, nome, email, telefone, cep, logradouro, sem_numero,
                           bairro, uf, municipio, status)
       VALUES ($1, 'Escola Teste', 'teste@escola.br', '(82) 3000-0000', '57000-000', 'Rua A', true,
               'Centro', 'AL', 'Maceió', 'ATIVA') RETURNING id`,
      [inep],
    );
    this.escolas.push(rows[0].id);
    return rows[0].id;
  }

  async criarProfissional(
    escolaId: number,
    perfis: Perfil[],
    nome = 'Pessoa Teste',
    status: 'ATIVO' | 'DESATIVADO' = 'ATIVO',
  ): Promise<Pessoa> {
    this.sequencia += 1;
    const email = `${this.prefixo}-${escolaId}-${this.sequencia}@escola.br`;
    const { rows } = await this.admin.query<{ id: number }>(
      `INSERT INTO usuario (escola_id, nome, email, telefone, senha_hash, deve_trocar_senha, status)
       VALUES ($1, $2, $3, '(82) 99999-0000', crypt($4, gen_salt('bf', 4)), false, $5)
       RETURNING id`,
      [escolaId, nome, email, SENHA, status],
    );
    const usuarioId = rows[0].id;
    const cpf = cpfValido(usuarioId);
    const profissional = await this.admin.query<{ id: number }>(
      `INSERT INTO profissional (usuario_id, escola_id, cpf) VALUES ($1, $2, $3) RETURNING id`,
      [usuarioId, escolaId, cpf],
    );
    const profissionalId = profissional.rows[0].id;
    for (const perfil of perfis) {
      await this.admin.query(
        `INSERT INTO profissional_perfil (profissional_id, perfil) VALUES ($1, $2)`,
        [profissionalId, perfil],
      );
    }
    return { profissionalId, usuarioId, email };
  }

  async criarTurma(
    escolaId: number,
    professorId: number,
    nome: string,
    anoLetivo: number,
    status: 'ATIVA' | 'DESATIVADA' = 'ATIVA',
  ): Promise<number> {
    const { rows } = await this.admin.query<{ id: number }>(
      `INSERT INTO turma (escola_id, nome, serie, ano_letivo, professor_id, status)
       VALUES ($1, $2, 'ANO_1', $3, $4, $5) RETURNING id`,
      [escolaId, nome, anoLetivo, professorId, status],
    );
    return rows[0].id;
  }

  async criarCrianca(
    escolaId: number,
    turmaId: number,
    nome: string,
    cuidadores: number[],
  ): Promise<number> {
    const { rows } = await this.admin.query<{ id: number }>(
      `INSERT INTO crianca (escola_id, nome, data_nascimento, turma_id, nivel_alfabetizacao, status)
       VALUES ($1, $2, '2020-05-10', $3, 'SILABICO', 'ATIVO') RETURNING id`,
      [escolaId, nome, turmaId],
    );
    for (const cuidador of cuidadores) {
      await this.admin.query(
        `INSERT INTO crianca_cuidador (crianca_id, profissional_id) VALUES ($1, $2)`,
        [rows[0].id, cuidador],
      );
    }
    return rows[0].id;
  }

  async criarResponsavel(
    escolaId: number,
    nome = 'Maria Silva',
    status: 'ATIVO' | 'DESATIVADO' = 'ATIVO',
  ): Promise<{ responsavelId: number; usuarioId: number; email: string }> {
    this.sequencia += 1;
    const email = `${this.prefixo}-resp-${escolaId}-${this.sequencia}@escola.br`;
    const { rows } = await this.admin.query<{ id: number }>(
      `INSERT INTO usuario (escola_id, nome, email, telefone, senha_hash, deve_trocar_senha, status)
       VALUES ($1, $2, $3, '(82) 99999-0000', crypt($4, gen_salt('bf', 4)), false, $5)
       RETURNING id`,
      [escolaId, nome, email, SENHA, status],
    );
    const usuarioId = rows[0].id;
    const responsavel = await this.admin.query<{ id: number }>(
      `INSERT INTO responsavel (usuario_id, escola_id, cpf, parentesco, motivo_desativacao)
       VALUES ($1, $2, $3, 'MAE', $4) RETURNING id`,
      [usuarioId, escolaId, cpfValido(usuarioId), status === 'DESATIVADO' ? 'OUTRO' : null],
    );
    return { responsavelId: responsavel.rows[0].id, usuarioId, email };
  }

  async vincularResponsavel(criancaId: number, responsavelId: number): Promise<void> {
    await this.admin.query(
      `INSERT INTO crianca_responsavel (crianca_id, responsavel_id) VALUES ($1, $2)`,
      [criancaId, responsavelId],
    );
  }

  /** Opção da lista de conteúdos da escola. */
  async criarConteudo(
    escolaId: number,
    nome = 'Letras',
    status: 'ATIVA' | 'DESATIVADA' = 'ATIVA',
  ): Promise<number> {
    const { rows } = await this.admin.query<{ id: number }>(
      `INSERT INTO conteudo (escola_id, nome, status) VALUES ($1, $2, $3) RETURNING id`,
      [escolaId, nome, status],
    );
    return rows[0].id;
  }

  /** Atividade de Questões, com uma questão e duas alternativas (a primeira correta). */
  async criarAtividade(
    escolaId: number,
    criadoPor: number,
    conteudoId: number,
    titulo = 'Sílabas com B',
    exclusivaDe: number | null = null,
  ): Promise<{ atividadeId: number; questaoId: number; alternativas: number[] }> {
    const { rows } = await this.admin.query<{ id: number }>(
      `INSERT INTO atividade (escola_id, titulo, conteudo_id, formato, enunciado, duracao_minutos,
                              visibilidade, crianca_id, status, criado_por)
       VALUES ($1, $2, $3, 'QUESTOES', 'Escolha a figura', 10, $4, $5, 'ATIVA', $6) RETURNING id`,
      [escolaId, titulo, conteudoId, exclusivaDe ? 'EXCLUSIVA' : 'GERAL', exclusivaDe, criadoPor],
    );
    const atividadeId = rows[0].id;
    const questao = await this.admin.query<{ id: number }>(
      `INSERT INTO questao (atividade_id, ordem, pergunta) VALUES ($1, 1, 'Qual começa com B?')
       RETURNING id`,
      [atividadeId],
    );
    const questaoId = questao.rows[0].id;
    const alternativas = await this.admin.query<{ id: number }>(
      `INSERT INTO alternativa (questao_id, ordem, texto, correta)
       VALUES ($1, 1, 'Bola', true), ($1, 2, 'Casa', false) RETURNING id`,
      [questaoId],
    );
    return { atividadeId, questaoId, alternativas: alternativas.rows.map((r) => r.id) };
  }

  async criarConteudoTurma(
    escolaId: number,
    turmaId: number,
    conteudoId: number,
    dataInicio: string,
    dataTermino: string,
  ): Promise<number> {
    const { rows } = await this.admin.query<{ id: number }>(
      `INSERT INTO conteudo_turma (escola_id, turma_id, conteudo_id, data_inicio, data_termino)
       VALUES ($1, $2, $3, $4, $5) RETURNING id`,
      [escolaId, turmaId, conteudoId, dataInicio, dataTermino],
    );
    return rows[0].id;
  }

  async vincularAtividade(
    escolaId: number,
    criancaId: number,
    atividadeId: number,
    vinculadoPor: number,
    conteudoTurmaId: number | null = null,
  ): Promise<number> {
    const { rows } = await this.admin.query<{ id: number }>(
      `INSERT INTO vinculo_atividade (escola_id, crianca_id, atividade_id, conteudo_turma_id, vinculado_por)
       VALUES ($1, $2, $3, $4, $5) RETURNING id`,
      [escolaId, criancaId, atividadeId, conteudoTurmaId, vinculadoPor],
    );
    return rows[0].id;
  }

  /** Realização de uma atividade já vinculada, registrada pelo responsável. */
  async criarRealizacao(
    escolaId: number,
    criancaId: number,
    atividadeId: number,
    responsavelId: number,
  ): Promise<number> {
    const { rows: estados } = await this.admin.query<{ id: number }>(
      `INSERT INTO estado_crianca (escola_id, nome, status)
       VALUES ($1, 'Calma', 'ATIVA')
       ON CONFLICT DO NOTHING RETURNING id`,
      [escolaId],
    );
    const estado =
      estados[0]?.id ??
      (
        await this.admin.query<{ id: number }>(
          `SELECT id FROM estado_crianca WHERE escola_id = $1 LIMIT 1`,
          [escolaId],
        )
      ).rows[0].id;
    const { rows } = await this.admin.query<{ id: number }>(
      `INSERT INTO realizacao (escola_id, crianca_id, atividade_id, registrado_por, iniciada_em,
                               concluida_em, atencao, engajamento, interesse, estado_antes_id,
                               estado_depois_id)
       VALUES ($1, $2, $3, $4, now() - interval '10 minutes', now(), 4, 3, 5, $5, $5)
       RETURNING id`,
      [escolaId, criancaId, atividadeId, responsavelId, estado],
    );
    return rows[0].id;
  }

  /** Opção da lista de estados da criança. */
  async criarEstado(escolaId: number, nome: string): Promise<number> {
    const { rows } = await this.admin.query<{ id: number }>(
      `INSERT INTO estado_crianca (escola_id, nome, status) VALUES ($1, $2, 'ATIVA') RETURNING id`,
      [escolaId, nome],
    );
    return rows[0].id;
  }

  /** Atividade de formato Texto. */
  async criarAtividadeTexto(
    escolaId: number,
    criadoPor: number,
    conteudoId: number,
    titulo: string,
  ): Promise<number> {
    const { rows } = await this.admin.query<{ id: number }>(
      `INSERT INTO atividade (escola_id, titulo, conteudo_id, formato, enunciado, texto,
                              duracao_minutos, visibilidade, status, criado_por)
       VALUES ($1, $2, $3, 'TEXTO', 'Leia com a criança', 'A bola é azul.', 5, 'GERAL', 'ATIVA', $4)
       RETURNING id`,
      [escolaId, titulo, conteudoId, criadoPor],
    );
    return rows[0].id;
  }

  /** Faz o login e devolve o cookie da sessão. */
  async entrar(email: string, senha = SENHA): Promise<string> {
    const resposta = await this.http.post('/api/auth/login').send({ email, senha }).expect(200);
    return (resposta.headers['set-cookie'] as unknown as string[])[0].split(';')[0];
  }
}
