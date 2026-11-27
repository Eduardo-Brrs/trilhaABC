// Aplica o SQL das migrations com o psql, sem passar pelo TypeORM.
//
// Uso (a partir da raiz):
//   node backend/scripts/aplicar-sql.mjs up        roda os .up.sql em ordem
//   node backend/scripts/aplicar-sql.mjs down      roda os .down.sql em ordem inversa
//   node backend/scripts/aplicar-sql.mjs limpar    apaga e recria o schema public
//   node backend/scripts/aplicar-sql.mjs arquivo <caminho.sql>   roda um arquivo
//   Acrescente --teste para usar o banco de teste (DATABASE_URL_TESTE_ADMIN).
//
// A URL de conexão vem do .env da raiz e nunca é impressa.

import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = dirname(fileURLToPath(import.meta.url));
const raiz = resolve(aqui, '..', '..');
const pastaSql = join(raiz, 'backend', 'src', 'migrations', 'sql');

function lerEnv() {
  const arquivo = join(raiz, '.env');
  const valores = { ...process.env };
  if (existsSync(arquivo)) {
    for (const linha of readFileSync(arquivo, 'utf8').split(/\r?\n/)) {
      const m = linha.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*)\s*$/);
      if (m && valores[m[1]] === undefined) valores[m[1]] = m[2].replace(/^["']|["']$/g, '');
    }
  }
  return valores;
}

function comandoPsql() {
  const padrao = 'C:\\Program Files\\PostgreSQL\\17\\bin\\psql.exe';
  const teste = spawnSync('psql', ['--version'], { encoding: 'utf8' });
  if (!teste.error) return 'psql';
  if (process.platform === 'win32' && existsSync(padrao)) return padrao;
  throw new Error('psql não encontrado. Coloque o bin do PostgreSQL no PATH.');
}

function rodar(psql, url, args, rotulo) {
  const r = spawnSync(psql, [url, '-X', '-q', '-v', 'ON_ERROR_STOP=1', ...args], {
    stdio: 'inherit',
  });
  if (r.status !== 0) {
    console.error(`Falhou: ${rotulo}`);
    process.exit(r.status ?? 1);
  }
  console.log(`ok  ${rotulo}`);
}

const args = process.argv.slice(2);
const teste = args.includes('--teste');
const [acao, caminho] = args.filter((a) => a !== '--teste');
const env = lerEnv();
const nomeVar = teste ? 'DATABASE_URL_TESTE_ADMIN' : 'DATABASE_URL_ADMIN';
const url = env[nomeVar];
if (!url) {
  console.error(`Variável ${nomeVar} não definida no .env`);
  process.exit(1);
}
const psql = comandoPsql();
const arquivos = (sufixo) =>
  readdirSync(pastaSql)
    .filter((f) => f.endsWith(sufixo))
    .sort();

switch (acao) {
  case 'up':
    for (const f of arquivos('.up.sql')) rodar(psql, url, ['-f', join(pastaSql, f)], f);
    break;
  case 'down':
    for (const f of arquivos('.down.sql').reverse()) rodar(psql, url, ['-f', join(pastaSql, f)], f);
    break;
  case 'limpar':
    rodar(
      psql,
      url,
      ['-c', 'DROP SCHEMA public CASCADE; CREATE SCHEMA public;'],
      'schema public recriado',
    );
    break;
  case 'arquivo':
    if (!caminho) throw new Error('Informe o caminho do arquivo .sql');
    rodar(psql, url, ['-f', resolve(caminho)], caminho);
    break;
  default:
    console.error('Ação desconhecida. Use: up, down, limpar ou arquivo <caminho>.');
    process.exit(1);
}
