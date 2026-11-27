-- =====================================================================
-- TrilhaABC: seed (Spec 0002)
--
-- Rodado pela equipe da plataforma com a conta trilha_admin, depois das
-- migrations. Cria a escola, o primeiro gestor e as listas padrão.
--
-- Uso:
--   psql "<DATABASE_URL_ADMIN>" -f backend/seed.sql
--       Pede a senha provisória do gestor com \prompt (recomendado fora
--       da CI: a senha não fica no histórico do terminal).
--
--   psql "<DATABASE_URL_ADMIN>" -v senha_gestor=... -f backend/seed.sql
--       Recebe a senha pela variável (usado na CI).
--
-- A senha nunca fica escrita no arquivo. Ela vira um hash bcrypt de custo
-- 10, o mesmo da API, com crypt() e gen_salt() da extensão pgcrypto. Sem o
-- custo, o pgcrypto usaria 6, mais fraco. O gestor troca a senha no
-- primeiro login (RF-01.9).
-- =====================================================================

\set ON_ERROR_STOP on

-- Sem o \if, a falta da variável deixaria :'senha_gestor' literal no comando.
\if :{?senha_gestor}
\else
\prompt 'Senha provisória do primeiro gestor: ' senha_gestor
\endif

BEGIN;

-- Escola (dados fictícios).
INSERT INTO escola (codigo_inep, nome, email, telefone, cep, logradouro, numero, sem_numero,
                    bairro, uf, municipio, status)
VALUES ('27000001', 'Escola Municipal Exemplo', 'contato@escolaexemplo.edu.br', '(82) 3000-0000',
        '57000-000', 'Rua das Letras', '100', false, 'Centro', 'AL', 'Maceió', 'ATIVA');

-- Primeiro gestor: usuário, profissional e perfil GESTOR.
WITH novo_usuario AS (
  INSERT INTO usuario (escola_id, nome, email, telefone, senha_hash, deve_trocar_senha, status)
  SELECT id, 'Gestor Exemplo', 'gestor@escolaexemplo.edu.br', '(82) 99999-0000',
         crypt(:'senha_gestor', gen_salt('bf', 10)), true, 'ATIVO'
    FROM escola
   WHERE codigo_inep = '27000001'
  RETURNING id, escola_id
), novo_profissional AS (
  INSERT INTO profissional (usuario_id, escola_id, cpf)
  SELECT id, escola_id, '52998224725' FROM novo_usuario
  RETURNING id
)
INSERT INTO profissional_perfil (profissional_id, perfil)
SELECT id, 'GESTOR' FROM novo_profissional;

-- Lista padrão de Conteúdo (RF27 do documento de requisitos).
INSERT INTO conteudo (escola_id, nome, status)
SELECT e.id, l.nome, 'ATIVA'
  FROM escola e
 CROSS JOIN (VALUES ('Consciência fonológica'), ('Nome próprio'), ('Letras'), ('Sílabas'),
                    ('Palavras'), ('Leitura de frases'), ('Números até 10'), ('Soma e subtração')) AS l (nome)
 WHERE e.codigo_inep = '27000001';

-- Lista padrão de Estado da criança (RF27 do documento de requisitos).
INSERT INTO estado_crianca (escola_id, nome, status)
SELECT e.id, l.nome, 'ATIVA'
  FROM escola e
 CROSS JOIN (VALUES ('Calma'), ('Agitada'), ('Cansada'), ('Ansiosa'), ('Animada')) AS l (nome)
 WHERE e.codigo_inep = '27000001';

COMMIT;
