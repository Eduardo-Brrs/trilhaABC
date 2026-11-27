import { spawnSync, type SpawnSyncReturns } from 'node:child_process';
import { existsSync } from 'node:fs';
import { Client, type DatabaseError } from 'pg';
import { urlBancoAdmin, urlBancoApp } from '../../src/compartilhado/config/ambiente';

export async function conectar(conta: 'admin' | 'app'): Promise<Client> {
  const cliente = new Client({
    connectionString: conta === 'admin' ? urlBancoAdmin() : urlBancoApp(),
  });
  await cliente.connect();
  return cliente;
}

/** Roda o corpo numa transação com a fixture carregada e desfaz tudo no fim. */
export async function emTransacao(
  cliente: Client,
  corpo: () => Promise<void>,
  comFixture = true,
): Promise<void> {
  await cliente.query('BEGIN');
  try {
    if (comFixture) await cliente.query(FIXTURE);
    await corpo();
  } finally {
    await cliente.query('ROLLBACK');
  }
}

/**
 * Executa o SQL dentro de um savepoint e devolve o erro do PostgreSQL, ou
 * null se o comando foi aceito. O savepoint mantém a transação utilizável.
 */
export async function erroDe(cliente: Client, sql: string): Promise<DatabaseError | null> {
  await cliente.query('SAVEPOINT tentativa');
  try {
    await cliente.query(sql);
    await cliente.query('RELEASE SAVEPOINT tentativa');
    return null;
  } catch (erro) {
    await cliente.query('ROLLBACK TO SAVEPOINT tentativa');
    return erro as DatabaseError;
  }
}

export async function valor<T>(cliente: Client, sql: string): Promise<T> {
  const resultado = await cliente.query(sql);
  return Object.values(resultado.rows[0] as Record<string, unknown>)[0] as T;
}

/** Caminho do psql: o do PATH ou, no Windows, o da instalação padrão. */
export function comandoPsql(): string {
  const padraoWindows = 'C:\\Program Files\\PostgreSQL\\17\\bin\\psql.exe';
  if (!spawnSync('psql', ['--version']).error) return 'psql';
  if (process.platform === 'win32' && existsSync(padraoWindows)) return padraoWindows;
  throw new Error('psql não encontrado. Coloque o bin do PostgreSQL 17 no PATH.');
}

export function rodarPsql(args: string[], entrada?: string): SpawnSyncReturns<string> {
  return spawnSync(comandoPsql(), [urlBancoAdmin(), '-X', '-q', ...args], {
    encoding: 'utf8',
    input: entrada,
  });
}

/**
 * Fixture usada pelos testes: duas escolas (A e B) e um caminho completo na
 * escola A, de turma a resposta. Os ids ficam na tabela temporária fx, lidos
 * com pg_temp.f('chave').
 */
export const FIXTURE = `
CREATE TEMP TABLE fx (k text PRIMARY KEY, id integer) ON COMMIT DROP;
CREATE FUNCTION pg_temp.f(chave text) RETURNS integer LANGUAGE sql AS
  $$ SELECT id FROM fx WHERE k = chave $$;

DO $$
DECLARE v integer;
BEGIN
  INSERT INTO escola (codigo_inep, nome, email, telefone, cep, logradouro, numero, sem_numero, bairro, uf, municipio, status)
  VALUES ('90000001', 'Escola A', 'a@escola.br', '(82) 3000-0001', '57000-001', 'Rua A', NULL, true, 'Centro', 'AL', 'Maceió', 'ATIVA')
  RETURNING id INTO v; INSERT INTO fx VALUES ('escolaA', v);
  INSERT INTO escola (codigo_inep, nome, email, telefone, cep, logradouro, numero, sem_numero, bairro, uf, municipio, status)
  VALUES ('90000002', 'Escola B', 'b@escola.br', '(82) 3000-0002', '57000-002', 'Rua B', '20', false, 'Centro', 'AL', 'Maceió', 'ATIVA')
  RETURNING id INTO v; INSERT INTO fx VALUES ('escolaB', v);

  INSERT INTO usuario (escola_id, nome, email, telefone, senha_hash, status) VALUES (pg_temp.f('escolaA'), 'Paula Professora', 'prof@a.br', '(82) 99999-0001', 'x', 'ATIVO') RETURNING id INTO v; INSERT INTO fx VALUES ('uProfA', v);
  INSERT INTO usuario (escola_id, nome, email, telefone, senha_hash, status) VALUES (pg_temp.f('escolaA'), 'Carlos Cuidador', 'cuid@a.br', '(82) 99999-0002', 'x', 'ATIVO') RETURNING id INTO v; INSERT INTO fx VALUES ('uCuidA', v);
  INSERT INTO usuario (escola_id, nome, email, telefone, senha_hash, status) VALUES (pg_temp.f('escolaA'), 'Rita Responsável', 'resp@a.br', '(82) 99999-0003', 'x', 'ATIVO') RETURNING id INTO v; INSERT INTO fx VALUES ('uRespA', v);
  INSERT INTO usuario (escola_id, nome, email, telefone, senha_hash, status) VALUES (pg_temp.f('escolaA'), 'Rui Responsável', 'resp2@a.br', '(82) 99999-0004', 'x', 'ATIVO') RETURNING id INTO v; INSERT INTO fx VALUES ('uResp2A', v);
  INSERT INTO usuario (escola_id, nome, email, telefone, senha_hash, status) VALUES (pg_temp.f('escolaB'), 'Pedro Professor', 'prof@b.br', '(82) 99999-0005', 'x', 'ATIVO') RETURNING id INTO v; INSERT INTO fx VALUES ('uProfB', v);

  INSERT INTO profissional (usuario_id, escola_id, cpf) VALUES (pg_temp.f('uProfA'), pg_temp.f('escolaA'), '11144477735') RETURNING id INTO v; INSERT INTO fx VALUES ('profA', v);
  INSERT INTO profissional (usuario_id, escola_id, cpf) VALUES (pg_temp.f('uCuidA'), pg_temp.f('escolaA'), '52998224725') RETURNING id INTO v; INSERT INTO fx VALUES ('cuidA', v);
  INSERT INTO profissional (usuario_id, escola_id, cpf) VALUES (pg_temp.f('uProfB'), pg_temp.f('escolaB'), '11144477735') RETURNING id INTO v; INSERT INTO fx VALUES ('profB', v);
  INSERT INTO profissional_perfil VALUES (pg_temp.f('profA'), 'PROFESSOR'), (pg_temp.f('cuidA'), 'CUIDADOR'), (pg_temp.f('profB'), 'PROFESSOR');

  INSERT INTO responsavel (usuario_id, escola_id, cpf, parentesco) VALUES (pg_temp.f('uRespA'), pg_temp.f('escolaA'), '39053344705', 'MAE') RETURNING id INTO v; INSERT INTO fx VALUES ('respA', v);
  INSERT INTO responsavel (usuario_id, escola_id, cpf, parentesco) VALUES (pg_temp.f('uResp2A'), pg_temp.f('escolaA'), '86288366757', 'PAI') RETURNING id INTO v; INSERT INTO fx VALUES ('resp2A', v);

  INSERT INTO turma (escola_id, nome, serie, ano_letivo, professor_id, status) VALUES (pg_temp.f('escolaA'), '1º ano A', 'ANO_1', 2026, pg_temp.f('profA'), 'ATIVA') RETURNING id INTO v; INSERT INTO fx VALUES ('turmaA', v);
  INSERT INTO turma (escola_id, nome, serie, ano_letivo, professor_id, status) VALUES (pg_temp.f('escolaB'), '1º ano B', 'ANO_1', 2026, pg_temp.f('profB'), 'ATIVA') RETURNING id INTO v; INSERT INTO fx VALUES ('turmaB', v);

  INSERT INTO crianca (escola_id, nome, data_nascimento, turma_id, nivel_alfabetizacao, status) VALUES (pg_temp.f('escolaA'), 'Ana Souza', '2020-03-01', pg_temp.f('turmaA'), 'SILABICO', 'ATIVO') RETURNING id INTO v; INSERT INTO fx VALUES ('criancaA', v);
  INSERT INTO crianca_responsavel VALUES (pg_temp.f('criancaA'), pg_temp.f('respA'));
  INSERT INTO crianca_cuidador VALUES (pg_temp.f('criancaA'), pg_temp.f('cuidA'));

  INSERT INTO conteudo (escola_id, nome, status) VALUES (pg_temp.f('escolaA'), 'Letras', 'ATIVA') RETURNING id INTO v; INSERT INTO fx VALUES ('contLetrasA', v);
  INSERT INTO conteudo (escola_id, nome, status) VALUES (pg_temp.f('escolaA'), 'Sílabas', 'ATIVA') RETURNING id INTO v; INSERT INTO fx VALUES ('contSilabasA', v);
  INSERT INTO conteudo (escola_id, nome, status) VALUES (pg_temp.f('escolaB'), 'Letras', 'ATIVA') RETURNING id INTO v; INSERT INTO fx VALUES ('contLetrasB', v);
  INSERT INTO estado_crianca (escola_id, nome, status) VALUES (pg_temp.f('escolaA'), 'Calma', 'ATIVA') RETURNING id INTO v; INSERT INTO fx VALUES ('estCalmaA', v);
  INSERT INTO estado_crianca (escola_id, nome, status) VALUES (pg_temp.f('escolaA'), 'Agitada', 'ATIVA') RETURNING id INTO v; INSERT INTO fx VALUES ('estAgitadaA', v);
  INSERT INTO estado_crianca (escola_id, nome, status) VALUES (pg_temp.f('escolaB'), 'Calma', 'ATIVA') RETURNING id INTO v; INSERT INTO fx VALUES ('estB', v);

  INSERT INTO atividade (escola_id, titulo, conteudo_id, formato, enunciado, duracao_minutos, visibilidade, status, criado_por)
  VALUES (pg_temp.f('escolaA'), 'Letras A', pg_temp.f('contLetrasA'), 'QUESTOES', 'Qual é a letra?', 10, 'GERAL', 'ATIVA', pg_temp.f('cuidA'))
  RETURNING id INTO v; INSERT INTO fx VALUES ('ativQ', v);
  INSERT INTO atividade (escola_id, titulo, conteudo_id, formato, enunciado, texto, duracao_minutos, visibilidade, status, criado_por)
  VALUES (pg_temp.f('escolaA'), 'Texto B', pg_temp.f('contLetrasA'), 'TEXTO', 'Leia', 'Era uma vez', 5, 'GERAL', 'ATIVA', pg_temp.f('cuidA'))
  RETURNING id INTO v; INSERT INTO fx VALUES ('ativT', v);
  INSERT INTO atividade (escola_id, titulo, conteudo_id, formato, enunciado, texto, duracao_minutos, visibilidade, status, criado_por)
  VALUES (pg_temp.f('escolaA'), 'Não vinculada', pg_temp.f('contLetrasA'), 'DINAMICA', 'Brinque', 'Pular', 5, 'GERAL', 'ATIVA', pg_temp.f('cuidA'))
  RETURNING id INTO v; INSERT INTO fx VALUES ('ativN', v);

  INSERT INTO questao (atividade_id, ordem, pergunta) VALUES (pg_temp.f('ativQ'), 1, 'A ou B?') RETURNING id INTO v; INSERT INTO fx VALUES ('q1', v);
  INSERT INTO questao (atividade_id, ordem, pergunta) VALUES (pg_temp.f('ativQ'), 2, 'C ou D?') RETURNING id INTO v; INSERT INTO fx VALUES ('q2', v);
  INSERT INTO alternativa (questao_id, ordem, texto, correta) VALUES (pg_temp.f('q1'), 1, 'Água', true) RETURNING id INTO v; INSERT INTO fx VALUES ('altAgua', v);
  INSERT INTO alternativa (questao_id, ordem, texto, correta) VALUES (pg_temp.f('q1'), 2, 'B', false) RETURNING id INTO v; INSERT INTO fx VALUES ('altB', v);
  INSERT INTO alternativa (questao_id, ordem, texto, correta) VALUES (pg_temp.f('q2'), 1, 'C', false) RETURNING id INTO v; INSERT INTO fx VALUES ('altC', v);
  INSERT INTO alternativa (questao_id, ordem, texto, correta) VALUES (pg_temp.f('q2'), 2, 'D', true) RETURNING id INTO v; INSERT INTO fx VALUES ('altD', v);

  INSERT INTO conteudo_turma (escola_id, turma_id, conteudo_id, data_inicio, data_termino)
  VALUES (pg_temp.f('escolaA'), pg_temp.f('turmaA'), pg_temp.f('contLetrasA'), '2026-11-23', '2026-11-29')
  RETURNING id INTO v; INSERT INTO fx VALUES ('ctA', v);

  INSERT INTO vinculo_atividade (escola_id, crianca_id, atividade_id, conteudo_turma_id, vinculado_por)
  VALUES (pg_temp.f('escolaA'), pg_temp.f('criancaA'), pg_temp.f('ativQ'), pg_temp.f('ctA'), pg_temp.f('cuidA'))
  RETURNING id INTO v; INSERT INTO fx VALUES ('vQ', v);
  INSERT INTO vinculo_atividade (escola_id, crianca_id, atividade_id, conteudo_turma_id, vinculado_por)
  VALUES (pg_temp.f('escolaA'), pg_temp.f('criancaA'), pg_temp.f('ativT'), pg_temp.f('ctA'), pg_temp.f('cuidA'))
  RETURNING id INTO v; INSERT INTO fx VALUES ('vT', v);

  INSERT INTO realizacao (escola_id, crianca_id, atividade_id, registrado_por, iniciada_em, concluida_em,
                          atencao, engajamento, interesse, estado_antes_id, estado_depois_id)
  VALUES (pg_temp.f('escolaA'), pg_temp.f('criancaA'), pg_temp.f('ativQ'), pg_temp.f('respA'),
          '2026-11-26 10:00-03', '2026-11-26 10:07-03', 4, 5, 3, pg_temp.f('estAgitadaA'), pg_temp.f('estCalmaA'))
  RETURNING id INTO v; INSERT INTO fx VALUES ('rQ', v);
  INSERT INTO realizacao_resposta (realizacao_id, atividade_id, questao_id, alternativa_id)
  VALUES (pg_temp.f('rQ'), pg_temp.f('ativQ'), pg_temp.f('q1'), pg_temp.f('altAgua'));
  INSERT INTO realizacao_resposta (realizacao_id, atividade_id, questao_id, alternativa_id)
  VALUES (pg_temp.f('rQ'), pg_temp.f('ativQ'), pg_temp.f('q2'), pg_temp.f('altC'));
END $$;
`;
