-- =====================================================================
-- TrilhaABC: preparação do banco (Spec 0001)
--
-- Passo único, feito uma vez em cada máquina e na CI, antes da primeira
-- migration, com o superusuário "postgres" da instalação. As contas valem
-- para a instalação inteira do PostgreSQL, e não para um banco, por isso
-- são criadas aqui e não nas migrations. As permissões de cada conta ficam
-- nas migrations (Spec 0002).
--
-- Uso:
--   psql -U postgres -f backend/preparar-banco.sql
--       Cria as contas sem senha. Defina-as depois com \password
--       (recomendado na máquina de desenvolvimento: a senha não fica no
--       histórico do terminal).
--
--   psql -U postgres -v senha_admin=... -v senha_app=... -v senha_relatorio=... -f backend/preparar-banco.sql
--       Cria as contas já com senha (usado na CI, com os valores vindos de
--       secrets). A senha passada com -v fica no histórico do terminal.
--
-- Cada senha fica dentro de um \if: sem a variável, o psql deixaria o
-- texto :'senha_...' literal no comando, e o CREATE ROLE daria erro de
-- sintaxe.
-- =====================================================================

\set ON_ERROR_STOP on

-- Dona dos bancos e das tabelas: roda as migrations e o seed.
\if :{?senha_admin}
CREATE ROLE trilha_admin LOGIN PASSWORD :'senha_admin';
\else
CREATE ROLE trilha_admin LOGIN;
\endif

-- Usada pela API.
\if :{?senha_app}
CREATE ROLE trilha_app LOGIN PASSWORD :'senha_app';
\else
CREATE ROLE trilha_app LOGIN;
\endif

-- Consultas de acompanhamento pela equipe da plataforma (só a view).
\if :{?senha_relatorio}
CREATE ROLE trilha_relatorio LOGIN PASSWORD :'senha_relatorio';
\else
CREATE ROLE trilha_relatorio LOGIN;
\endif

-- Banco de desenvolvimento e banco de teste.
CREATE DATABASE trilhaabc OWNER trilha_admin ENCODING 'UTF8' TEMPLATE template0;
CREATE DATABASE trilhaabc_teste OWNER trilha_admin ENCODING 'UTF8' TEMPLATE template0;
