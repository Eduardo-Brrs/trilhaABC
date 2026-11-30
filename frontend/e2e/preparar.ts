import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { GESTOR, PROVISORIO, SENHA } from './dados';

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

  const usuario = (nome: string, email: string, cpf: string, deveTrocar: boolean): string => `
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
    INSERT INTO profissional_perfil (profissional_id, perfil) SELECT id, 'GESTOR' FROM p;`;

  const sql = `
    BEGIN;
    DELETE FROM sessao WHERE usuario_id IN (SELECT id FROM usuario WHERE email LIKE 'pw-%');
    DELETE FROM profissional_perfil WHERE profissional_id IN (
      SELECT p.id FROM profissional p JOIN usuario u ON u.id = p.usuario_id WHERE u.email LIKE 'pw-%');
    DELETE FROM profissional WHERE usuario_id IN (SELECT id FROM usuario WHERE email LIKE 'pw-%');
    DELETE FROM usuario WHERE email LIKE 'pw-%';
    INSERT INTO escola (codigo_inep, nome, email, telefone, cep, logradouro, sem_numero, bairro, uf,
                        municipio, status)
    VALUES ('92000001', 'Escola Playwright', 'pw@escola.br', '(82) 3000-0000', '57000-000',
            'Rua das Letras', true, 'Centro', 'AL', 'Maceió', 'ATIVA')
    ON CONFLICT (codigo_inep) DO NOTHING;
    ${usuario(GESTOR.nome, GESTOR.email, '52998224725', false)}
    ${usuario(PROVISORIO.nome, PROVISORIO.email, '11144477735', true)}
    COMMIT;`;
  rodar('psql', [url, '-X', '-q', '-v', 'ON_ERROR_STOP=1'], sql);
}
