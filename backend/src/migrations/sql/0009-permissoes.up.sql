-- ---------------------------------------------------------------------
-- 0009: contas e permissões
--
-- As contas são criadas pelo preparar-banco.sql (Spec 0001), com o
-- superusuário. Aqui, rodando como trilha_admin (dona do banco e das
-- tabelas), ficam as permissões de cada conta.
--
--   trilha_admin      Dona dos bancos e das tabelas. Migrations e seed.
--   trilha_app        Usada pela API. Lê e grava dados, sem criar,
--                     alterar ou apagar estruturas.
--   trilha_relatorio  Consultas de acompanhamento pela equipe da
--                     plataforma, fora da API. Só a view.
-- ---------------------------------------------------------------------

-- Ninguém além da dona cria objetos no schema (já é o padrão no PostgreSQL 15+).
REVOKE CREATE ON SCHEMA public FROM PUBLIC;

GRANT USAGE ON SCHEMA public TO trilha_app, trilha_relatorio;

-- trilha_app: SELECT, INSERT e UPDATE em todas as tabelas e na view.
GRANT SELECT, INSERT, UPDATE ON ALL TABLES IN SCHEMA public TO trilha_app;

-- DELETE apenas nas tabelas em que o PRD prevê exclusão de verdade:
--   conteudo_turma       exclusão de conteúdo da turma (RF-07.6)
--   vinculo_atividade    remoção de vínculo não realizado (RF-08.4)
--   profissional_perfil  retirada de perfil (RF-02.5 a RF-02.8)
--   crianca_cuidador     substituição do cuidador/pedagogo (RF-02.8)
-- As demais são desativadas pelo status (sessões, pela coluna revogada_em).
GRANT DELETE ON conteudo_turma, vinculo_atividade, profissional_perfil, crianca_cuidador TO trilha_app;

-- O histórico não pode ser inserido, alterado nem excluído pela API
-- (RF24 do documento de requisitos): só a função da trigger insere.
REVOKE INSERT, UPDATE ON historico_nivel_crianca FROM trilha_app;

-- Uso das sequences das colunas IDENTITY, para os INSERTs da API.
GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO trilha_app;

-- trilha_relatorio: apenas a view. Ela traz as linhas de todas as escolas:
-- decisão do MVP, pois a conta é interna e não é usada pela API.
GRANT SELECT ON vw_acompanhamento TO trilha_relatorio;

-- Tabelas e sequences criadas por migrations futuras já nascem com
-- SELECT, INSERT e UPDATE para a trilha_app, sem DELETE. Uma tabela nova
-- que precise de exclusão recebe o DELETE por um GRANT na própria migration.
ALTER DEFAULT PRIVILEGES FOR ROLE trilha_admin IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE ON TABLES TO trilha_app;
ALTER DEFAULT PRIVILEGES FOR ROLE trilha_admin IN SCHEMA public
  GRANT USAGE ON SEQUENCES TO trilha_app;
