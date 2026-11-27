// Monta docs/bd/trilhaabc.sql, o script único da entrega de Banco de Dados
// e do script de banco exigido pela disciplina de POO.
//
// O arquivo gerado não tem comandos do psql (\if, \prompt, \set), para
// rodar também no pgAdmin. A criação das contas e dos bancos fica comentada
// no topo, e o seed usa uma senha de demonstração, que o gestor troca no
// primeiro login (RF-01.9).
//
// Uso (a partir da raiz): node backend/scripts/montar-sql-entrega.mjs

import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = dirname(fileURLToPath(import.meta.url));
const raiz = resolve(aqui, '..', '..');
const pastaSql = join(raiz, 'backend', 'src', 'migrations', 'sql');
const destino = join(raiz, 'docs', 'bd', 'trilhaabc.sql');
const SENHA_DEMONSTRACAO = 'Trilha2026';

const ler = (caminho) => readFileSync(caminho, 'utf8').replace(/\r\n/g, '\n').trimEnd();

const cabecalho = `-- =====================================================================
-- TrilhaABC: script do banco de dados (PostgreSQL 17)
--
-- Plataforma de apoio à alfabetização de crianças com TEA (4 a 8 anos)
-- fora da escola, conectando escola, responsáveis e criança.
-- Projeto acadêmico, 3AF, Cesmac.
--
-- Gerado a partir das migrations do projeto (backend/src/migrations/sql/)
-- pelo script backend/scripts/montar-sql-entrega.mjs. Não edite à mão.
--
-- Modelo de IA usado: Claude Opus 5.5 (claude-opus-5-5), no Claude Code.
-- Os prompts e as decisões estão em docs/ia/registro-de-uso.md, e as regras
-- do banco em docs/specs/0002-modelo-de-dados.md.
--
-- Itens pedidos pela disciplina e onde estão neste arquivo:
--   Integridade de entidade     PRIMARY KEY (IDENTITY) e UNIQUE        (0002 a 0005)
--   Integridade de domínio      tipos, NOT NULL e CHECK                (0002 a 0005)
--   Integridade referencial     FOREIGN KEY com ON DELETE RESTRICT,
--                               compostas com escola_id                (0002 a 0005)
--   Integridade definida pelo   CHECK entre colunas, índices únicos
--   usuário                     com unaccent e parcial, e a trigger    (0002 a 0007)
--   Trigger                     trg_historico_nivel_crianca            (0007)
--   Campo indexado              ix_realizacao_crianca_concluida e
--                               ux_usuario_email                       (0006)
--   Contas e permissões         trilha_admin, trilha_app e
--                               trilha_relatorio                       (passo 1 e 0009)
--   View                        vw_acompanhamento                      (0008)
--
-- COMO EXECUTAR
--
-- Passo 1: como superusuário (postgres), crie as contas e os bancos.
-- Troque as senhas antes de rodar. Os comandos estão comentados porque
-- CREATE DATABASE não roda dentro de um script com várias instruções em
-- algumas ferramentas, e porque este passo é feito uma única vez.
--
--   CREATE ROLE trilha_admin     LOGIN PASSWORD 'troque_esta_senha';
--   CREATE ROLE trilha_app       LOGIN PASSWORD 'troque_esta_senha';
--   CREATE ROLE trilha_relatorio LOGIN PASSWORD 'troque_esta_senha';
--   CREATE DATABASE trilhaabc OWNER trilha_admin ENCODING 'UTF8' TEMPLATE template0;
--
-- Passo 2: conecte-se ao banco trilhaabc como trilha_admin e rode o
-- restante deste arquivo (no pgAdmin, Query Tool; no terminal,
-- psql -U trilha_admin -d trilhaabc -f trilhaabc.sql).
--
-- O seed no final cria o gestor com a senha de demonstração
-- "${SENHA_DEMONSTRACAO}", que precisa ser trocada no primeiro login.
-- =====================================================================
`;

const partes = [cabecalho];

for (const f of readdirSync(pastaSql)
  .filter((n) => n.endsWith('.up.sql'))
  .sort()) {
  partes.push(
    `\n-- #####################################################################\n-- Migration ${f.replace('.up.sql', '')}\n-- #####################################################################\n\n${ler(join(pastaSql, f))}\n`,
  );
}

// Seed sem comandos do psql: remove \set e o bloco \if ... \endif e troca a
// variável da senha pela senha de demonstração.
// O cabeçalho do seed.sql (uso com psql) também sai: aqui vale o cabeçalho
// deste arquivo.
const seed = ler(join(raiz, 'backend', 'seed.sql'))
  .replace(/^-- =+\n[\s\S]*?\n-- =+\n/, '')
  .replace(/^\\set .*\n/m, '')
  .replace(/^-- Sem o \\if.*\n\\if[\s\S]*?\\endif\n/m, '')
  .replace(/:'senha_gestor'/g, `'${SENHA_DEMONSTRACAO}'`);

if (/^\\/m.test(seed)) throw new Error('O seed ainda tem comandos do psql.');

partes.push(
  `\n-- #####################################################################\n-- Seed (backend/seed.sql), com a senha de demonstração\n-- #####################################################################\n\n${seed}\n`,
);

mkdirSync(dirname(destino), { recursive: true });
writeFileSync(destino, partes.join(''), 'utf8');
console.log(`Gerado: ${destino}`);
