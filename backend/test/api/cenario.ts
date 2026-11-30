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

  /** Faz o login e devolve o cookie da sessão. */
  async entrar(email: string, senha = SENHA): Promise<string> {
    const resposta = await this.http.post('/api/auth/login').send({ email, senha }).expect(200);
    return (resposta.headers['set-cookie'] as unknown as string[])[0].split(';')[0];
  }
}
