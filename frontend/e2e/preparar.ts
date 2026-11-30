import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import {
  ANO,
  CRIANCA,
  CUIDADOR,
  GESTOR,
  OUTRA_CRIANCA,
  OUTRO_RESPONSAVEL,
  PROFESSOR,
  PROVISORIO,
  RESPONSAVEL,
  SENHA,
  SUBSTITUTA,
  TURMA_DO_PROFESSOR,
} from './dados';

const RAIZ = resolve(import.meta.dirname, '..', '..');

function rodar(comando: string, args: string[], entrada?: string): void {
  const resultado = spawnSync(comando, args, {
    cwd: RAIZ,
    encoding: 'utf8',
    input: entrada,
    env: { ...process.env, NODE_ENV: 'test' },
  });
  if (resultado.status !== 0) {
    throw new Error(`${comando} falhou:\n${resultado.stdout}\n${resultado.stderr}`);
  }
}

// Preparação global do Playwright: carrega o .env (fora da CI), roda as
// migrations no banco de teste e recria os usuários dos testes pelo psql.
export default function preparar(): void {
  try {
    process.loadEnvFile(resolve(RAIZ, '.env'));
  } catch {
    // Na CI as variáveis vêm do ambiente.
  }
  const url = process.env.DATABASE_URL_TESTE_ADMIN;
  if (!url) throw new Error('DATABASE_URL_TESTE_ADMIN não definida. Veja o .env.example.');

  rodar('npm', ['run', 'migration:run', '-w', 'backend']);

  const usuario = (
    nome: string,
    email: string,
    cpf: string,
    deveTrocar: boolean,
    perfil = 'GESTOR',
  ): string => `
    WITH u AS (
      INSERT INTO usuario (escola_id, nome, email, telefone, senha_hash, deve_trocar_senha, status)
      SELECT id, '${nome}', '${email}', '(82) 99999-0000', crypt('${SENHA}', gen_salt('bf', 10)),
             ${deveTrocar}, 'ATIVO'
        FROM escola WHERE codigo_inep = '92000001'
      RETURNING id, escola_id
    ), p AS (
      INSERT INTO profissional (usuario_id, escola_id, cpf) SELECT id, escola_id, '${cpf}' FROM u
      RETURNING id
    )
    INSERT INTO profissional_perfil (profissional_id, perfil) SELECT id, '${perfil}' FROM p;`;

  const responsavel = (nome: string, email: string, cpf: string): string => `
    WITH u AS (
      INSERT INTO usuario (escola_id, nome, email, telefone, senha_hash, deve_trocar_senha, status)
      SELECT id, '${nome}', '${email}', '(82) 99999-0000', crypt('${SENHA}', gen_salt('bf', 10)),
             false, 'ATIVO'
        FROM escola WHERE codigo_inep = '92000001'
      RETURNING id, escola_id
    )
    INSERT INTO responsavel (usuario_id, escola_id, cpf, parentesco)
    SELECT id, escola_id, '${cpf}', 'MAE' FROM u;`;

  // Criança de 6 anos na turma do professor, com o responsável e o cuidador.
  const crianca = (nome: string, emailResponsavel: string): string => `
    WITH c AS (
      INSERT INTO crianca (escola_id, nome, data_nascimento, turma_id, nivel_alfabetizacao, status)
      SELECT t.escola_id, '${nome}', (current_date - interval '6 years')::date, t.id, 'SILABICO',
             'ATIVO'
        FROM turma t WHERE t.nome = '${TURMA_DO_PROFESSOR}' AND t.escola_id = ${daEscola}
      RETURNING id
    ), r AS (
      INSERT INTO crianca_responsavel (crianca_id, responsavel_id)
      SELECT c.id, r.id FROM c, responsavel r JOIN usuario u ON u.id = r.usuario_id
       WHERE u.email = '${emailResponsavel}'
    )
    INSERT INTO crianca_cuidador (crianca_id, profissional_id)
    SELECT c.id, p.id FROM c, profissional p JOIN usuario u ON u.id = p.usuario_id
     WHERE u.email = '${CUIDADOR.email}';`;

  // Apaga tudo da escola de teste e recria os dados, para cada execução
  // começar do mesmo ponto.
  const daEscola = `(SELECT id FROM escola WHERE codigo_inep = '92000001')`;
  const sql = `
    BEGIN;
    DELETE FROM realizacao_resposta WHERE realizacao_id IN (SELECT id FROM realizacao WHERE escola_id = ${daEscola});
    DELETE FROM realizacao WHERE escola_id = ${daEscola};
    DELETE FROM vinculo_atividade WHERE escola_id = ${daEscola};
    DELETE FROM alternativa WHERE questao_id IN (SELECT q.id FROM questao q JOIN atividade a ON a.id = q.atividade_id WHERE a.escola_id = ${daEscola});
    DELETE FROM questao WHERE atividade_id IN (SELECT id FROM atividade WHERE escola_id = ${daEscola});
    DELETE FROM atividade WHERE escola_id = ${daEscola};
    DELETE FROM conteudo_turma WHERE escola_id = ${daEscola};
    DELETE FROM crianca_cuidador WHERE crianca_id IN (SELECT id FROM crianca WHERE escola_id = ${daEscola});
    DELETE FROM crianca_responsavel WHERE crianca_id IN (SELECT id FROM crianca WHERE escola_id = ${daEscola});
    DELETE FROM historico_nivel_crianca WHERE escola_id = ${daEscola};
    DELETE FROM crianca WHERE escola_id = ${daEscola};
    DELETE FROM turma WHERE escola_id = ${daEscola};
    DELETE FROM sessao WHERE usuario_id IN (SELECT id FROM usuario WHERE escola_id = ${daEscola});
    DELETE FROM profissional_perfil WHERE profissional_id IN (SELECT id FROM profissional WHERE escola_id = ${daEscola});
    DELETE FROM profissional WHERE escola_id = ${daEscola};
    DELETE FROM responsavel WHERE escola_id = ${daEscola};
    DELETE FROM usuario WHERE escola_id = ${daEscola};
    DELETE FROM conteudo WHERE escola_id = ${daEscola};
    DELETE FROM estado_crianca WHERE escola_id = ${daEscola};
    INSERT INTO escola (codigo_inep, nome, email, telefone, cep, logradouro, sem_numero, bairro, uf,
                        municipio, status)
    VALUES ('92000001', 'Escola Playwright', 'pw@escola.br', '(82) 3000-0000', '57000-000',
            'Rua das Letras', true, 'Centro', 'AL', 'Maceió', 'ATIVA')
    ON CONFLICT (codigo_inep) DO NOTHING;
    INSERT INTO conteudo (escola_id, nome, status)
    SELECT ${daEscola}, nome, 'ATIVA'
      FROM (VALUES ('Letras'), ('Sílabas'), ('Números até 10')) AS l (nome);
    ${usuario(GESTOR.nome, GESTOR.email, '52998224725', false)}
    ${usuario(PROVISORIO.nome, PROVISORIO.email, '11144477735', true)}
    ${usuario(PROFESSOR.nome, PROFESSOR.email, '12345678909', false, 'PROFESSOR')}
    ${usuario(SUBSTITUTA.nome, SUBSTITUTA.email, '39053344705', false, 'PROFESSOR')}
    INSERT INTO turma (escola_id, nome, serie, ano_letivo, professor_id, status)
    SELECT p.escola_id, '${TURMA_DO_PROFESSOR}', 'PRE_ESCOLA_II', ${ANO}, p.id, 'ATIVA'
      FROM profissional p JOIN usuario u ON u.id = p.usuario_id
     WHERE u.email = '${PROFESSOR.email}';
    ${usuario(CUIDADOR.nome, CUIDADOR.email, '24681357928', false, 'CUIDADOR')}
    ${responsavel(RESPONSAVEL.nome, RESPONSAVEL.email, '52998224725')}
    ${responsavel(OUTRO_RESPONSAVEL.nome, OUTRO_RESPONSAVEL.email, '11144477735')}
    ${crianca(CRIANCA, RESPONSAVEL.email)}
    ${crianca(OUTRA_CRIANCA, OUTRO_RESPONSAVEL.email)}
    COMMIT;`;
  rodar('psql', [url, '-X', '-q', '-v', 'ON_ERROR_STOP=1'], sql);
}
