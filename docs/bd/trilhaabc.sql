-- =====================================================================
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
-- "Trilha2026", que precisa ser trocada no primeiro login.
-- =====================================================================

-- #####################################################################
-- Migration 0001-extensoes
-- #####################################################################

-- ---------------------------------------------------------------------
-- 0001: extensões e funções (Spec 0002, "Extensões e funções")
-- ---------------------------------------------------------------------

-- Comparar textos sem diferenciar acentos (alternativas e listas).
CREATE EXTENSION IF NOT EXISTS unaccent;

-- Gerar o hash bcrypt da senha provisória no seed.
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- O PostgreSQL só aceita funções IMMUTABLE em índices, e unaccent() é
-- STABLE. Esta função chama a unaccent com o dicionário e o schema
-- qualificados, para o índice não depender do search_path.
CREATE FUNCTION f_unaccent(text)
RETURNS text
LANGUAGE sql
IMMUTABLE
PARALLEL SAFE
STRICT
AS $$
  SELECT public.unaccent('public.unaccent'::regdictionary, $1)
$$;

-- #####################################################################
-- Migration 0002-escola-e-usuarios
-- #####################################################################

-- ---------------------------------------------------------------------
-- 0002: escola, usuários, perfis e sessões
-- Integridade de entidade: chaves primárias IDENTITY e UNIQUE.
-- Integridade de domínio: tipos, NOT NULL e CHECK.
-- Integridade referencial: chaves estrangeiras com ON DELETE RESTRICT.
-- ---------------------------------------------------------------------

CREATE TABLE escola (
  id           INTEGER GENERATED ALWAYS AS IDENTITY,
  codigo_inep  CHAR(8)      NOT NULL,
  nome         VARCHAR(120) NOT NULL,
  email        VARCHAR(120) NOT NULL,
  telefone     VARCHAR(15)  NOT NULL,
  cep          CHAR(9)      NOT NULL,
  logradouro   VARCHAR(120) NOT NULL,
  numero       VARCHAR(10),
  sem_numero   BOOLEAN      NOT NULL DEFAULT false,
  complemento  VARCHAR(120),
  bairro       VARCHAR(120) NOT NULL,
  uf           CHAR(2)      NOT NULL,
  municipio    VARCHAR(120) NOT NULL,
  status       VARCHAR(20)  NOT NULL,
  criado_em    TIMESTAMPTZ  NOT NULL DEFAULT now(),
  CONSTRAINT pk_escola PRIMARY KEY (id),
  CONSTRAINT uq_escola_codigo_inep UNIQUE (codigo_inep),
  CONSTRAINT ck_escola_codigo_inep CHECK (codigo_inep ~ '^[0-9]{8}$'),
  -- RG02 do documento de requisitos: e-mails gravados em minúsculas.
  CONSTRAINT ck_escola_email CHECK (email = lower(email)),
  -- RG05 do documento de requisitos: (XX) XXXX-XXXX ou (XX) 9XXXX-XXXX.
  CONSTRAINT ck_escola_telefone CHECK (telefone ~ '^\([0-9]{2}\) (9[0-9]{4}|[0-9]{4})-[0-9]{4}$'),
  CONSTRAINT ck_escola_cep CHECK (cep ~ '^[0-9]{5}-[0-9]{3}$'),
  CONSTRAINT ck_escola_uf CHECK (uf IN ('AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG',
                                        'PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO')),
  CONSTRAINT ck_escola_status CHECK (status IN ('ATIVA', 'DESATIVADA')),
  -- Número preenchido ou "Sem número" marcado, nunca os dois.
  CONSTRAINT ck_escola_numero CHECK ((numero IS NOT NULL AND sem_numero = false)
                                  OR (numero IS NULL AND sem_numero = true))
);

-- Dados comuns a profissionais e responsáveis, incluindo o login.
CREATE TABLE usuario (
  id                 INTEGER GENERATED ALWAYS AS IDENTITY,
  escola_id          INTEGER      NOT NULL,
  nome               VARCHAR(120) NOT NULL,
  email              VARCHAR(120) NOT NULL,
  telefone           VARCHAR(15)  NOT NULL,
  senha_hash         VARCHAR(60)  NOT NULL,
  deve_trocar_senha  BOOLEAN      NOT NULL DEFAULT true,   -- RF-01.9
  tentativas_falhas  SMALLINT     NOT NULL DEFAULT 0,      -- RF-01.3
  bloqueado_ate      TIMESTAMPTZ,                          -- RF-01.3
  status             VARCHAR(20)  NOT NULL,
  criado_em          TIMESTAMPTZ  NOT NULL DEFAULT now(),
  CONSTRAINT pk_usuario PRIMARY KEY (id),
  CONSTRAINT uq_usuario_id_escola UNIQUE (id, escola_id),
  CONSTRAINT fk_usuario_escola FOREIGN KEY (escola_id) REFERENCES escola (id) ON DELETE RESTRICT,
  -- RG03 do documento de requisitos: nome com pelo menos 3 caracteres.
  CONSTRAINT ck_usuario_nome CHECK (char_length(nome) >= 3),
  -- RG02: minúsculas. O e-mail único no sistema inteiro é o índice ux_usuario_email (0006).
  CONSTRAINT ck_usuario_email CHECK (email = lower(email)),
  CONSTRAINT ck_usuario_telefone CHECK (telefone ~ '^\([0-9]{2}\) (9[0-9]{4}|[0-9]{4})-[0-9]{4}$'),
  CONSTRAINT ck_usuario_tentativas CHECK (tentativas_falhas >= 0),
  CONSTRAINT ck_usuario_status CHECK (status IN ('ATIVO', 'DESATIVADO'))
);

CREATE TABLE profissional (
  id          INTEGER GENERATED ALWAYS AS IDENTITY,
  usuario_id  INTEGER  NOT NULL,
  escola_id   INTEGER  NOT NULL,
  cpf         CHAR(11) NOT NULL,
  CONSTRAINT pk_profissional PRIMARY KEY (id),
  CONSTRAINT uq_profissional_usuario UNIQUE (usuario_id),          -- um usuário é no máximo um profissional
  CONSTRAINT uq_profissional_cpf UNIQUE (escola_id, cpf),          -- RF-02.2
  CONSTRAINT uq_profissional_id_escola UNIQUE (id, escola_id),
  -- FK composta: o profissional é da mesma escola do usuário.
  CONSTRAINT fk_profissional_usuario FOREIGN KEY (usuario_id, escola_id)
    REFERENCES usuario (id, escola_id) ON DELETE RESTRICT,
  -- RG04 do documento de requisitos: 11 dígitos, sem máscara, não todos iguais.
  CONSTRAINT ck_profissional_cpf CHECK (cpf ~ '^[0-9]{11}$' AND cpf !~ '^(\d)\1{10}$')
);

CREATE TABLE profissional_perfil (
  profissional_id  INTEGER     NOT NULL,
  perfil           VARCHAR(20) NOT NULL,
  -- Exceção do ADR 0017: tabela de ligação com chave primária composta.
  CONSTRAINT pk_profissional_perfil PRIMARY KEY (profissional_id, perfil),
  CONSTRAINT fk_profissional_perfil_profissional FOREIGN KEY (profissional_id)
    REFERENCES profissional (id) ON DELETE RESTRICT,
  CONSTRAINT ck_profissional_perfil_perfil CHECK (perfil IN ('GESTOR', 'PROFESSOR', 'CUIDADOR'))
);

CREATE TABLE responsavel (
  id                  INTEGER GENERATED ALWAYS AS IDENTITY,
  usuario_id          INTEGER     NOT NULL,
  escola_id           INTEGER     NOT NULL,
  cpf                 CHAR(11)    NOT NULL,
  parentesco          VARCHAR(10) NOT NULL,
  motivo_desativacao  VARCHAR(30),
  CONSTRAINT pk_responsavel PRIMARY KEY (id),
  CONSTRAINT uq_responsavel_usuario UNIQUE (usuario_id),
  CONSTRAINT uq_responsavel_cpf UNIQUE (escola_id, cpf),           -- RF-04.2
  CONSTRAINT uq_responsavel_id_escola UNIQUE (id, escola_id),
  CONSTRAINT fk_responsavel_usuario FOREIGN KEY (usuario_id, escola_id)
    REFERENCES usuario (id, escola_id) ON DELETE RESTRICT,
  CONSTRAINT ck_responsavel_cpf CHECK (cpf ~ '^[0-9]{11}$' AND cpf !~ '^(\d)\1{10}$'),
  CONSTRAINT ck_responsavel_parentesco CHECK (parentesco IN ('PAI', 'MAE', 'TUTOR')),
  CONSTRAINT ck_responsavel_motivo CHECK (motivo_desativacao IN
    ('SOLICITACAO_DO_RESPONSAVEL', 'ALTERACAO_DE_GUARDA', 'SAIDA_DA_ESCOLA', 'OUTRO'))
);

-- Sessões do login (ADR 0007): revogadas pela coluna revogada_em, nunca apagadas.
CREATE TABLE sessao (
  id             INTEGER GENERATED ALWAYS AS IDENTITY,
  usuario_id     INTEGER     NOT NULL,
  criada_em      TIMESTAMPTZ NOT NULL DEFAULT now(),
  ultimo_uso_em  TIMESTAMPTZ NOT NULL DEFAULT now(),
  revogada_em    TIMESTAMPTZ,
  CONSTRAINT pk_sessao PRIMARY KEY (id),
  CONSTRAINT fk_sessao_usuario FOREIGN KEY (usuario_id) REFERENCES usuario (id) ON DELETE RESTRICT
);

-- #####################################################################
-- Migration 0003-turmas-e-criancas
-- #####################################################################

-- ---------------------------------------------------------------------
-- 0003: turmas, crianças, ligações com responsáveis e cuidadores, e o
-- histórico do nível de alfabetização (preenchido pela trigger, 0007)
-- ---------------------------------------------------------------------

CREATE TABLE turma (
  id            INTEGER GENERATED ALWAYS AS IDENTITY,
  escola_id     INTEGER     NOT NULL,
  nome          VARCHAR(60) NOT NULL,
  serie         VARCHAR(20) NOT NULL,
  ano_letivo    SMALLINT    NOT NULL,
  professor_id  INTEGER     NOT NULL,
  status        VARCHAR(20) NOT NULL,
  CONSTRAINT pk_turma PRIMARY KEY (id),
  CONSTRAINT uq_turma_nome_ano UNIQUE (escola_id, nome, ano_letivo),   -- RF-03.2
  CONSTRAINT uq_turma_id_escola UNIQUE (id, escola_id),
  CONSTRAINT fk_turma_escola FOREIGN KEY (escola_id) REFERENCES escola (id) ON DELETE RESTRICT,
  -- O professor é da mesma escola da turma.
  CONSTRAINT fk_turma_professor FOREIGN KEY (professor_id, escola_id)
    REFERENCES profissional (id, escola_id) ON DELETE RESTRICT,
  CONSTRAINT ck_turma_serie CHECK (serie IN ('PRE_ESCOLA_I', 'PRE_ESCOLA_II', 'ANO_1', 'ANO_2', 'ANO_3')),
  CONSTRAINT ck_turma_status CHECK (status IN ('ATIVA', 'DESATIVADA'))
);

CREATE TABLE crianca (
  id                   INTEGER GENERATED ALWAYS AS IDENTITY,
  escola_id            INTEGER      NOT NULL,
  nome                 VARCHAR(120) NOT NULL,
  data_nascimento      DATE         NOT NULL,
  turma_id             INTEGER      NOT NULL,
  nivel_alfabetizacao  VARCHAR(25)  NOT NULL,
  status               VARCHAR(20)  NOT NULL,
  motivo_desativacao   VARCHAR(30),
  CONSTRAINT pk_crianca PRIMARY KEY (id),
  CONSTRAINT uq_crianca_id_escola UNIQUE (id, escola_id),
  CONSTRAINT fk_crianca_escola FOREIGN KEY (escola_id) REFERENCES escola (id) ON DELETE RESTRICT,
  CONSTRAINT fk_crianca_turma FOREIGN KEY (turma_id, escola_id)
    REFERENCES turma (id, escola_id) ON DELETE RESTRICT,
  CONSTRAINT ck_crianca_nome CHECK (char_length(nome) >= 3),          -- RG03 do documento de requisitos
  CONSTRAINT ck_crianca_nivel CHECK (nivel_alfabetizacao IN
    ('PRE_SILABICO', 'SILABICO', 'SILABICO_ALFABETICO', 'ALFABETICO')),  -- RF-05.5
  CONSTRAINT ck_crianca_status CHECK (status IN ('ATIVO', 'DESATIVADO')),
  CONSTRAINT ck_crianca_motivo CHECK (motivo_desativacao IN
    ('SAIDA_DA_ESCOLA', 'TRANSFERENCIA', 'SEM_RESPONSAVEL_ATIVO', 'OUTRO')),
  -- Integridade definida pelo usuário: desativada exige motivo, ativa não tem motivo (RF-05.9).
  CONSTRAINT ck_crianca_status_motivo CHECK ((status = 'ATIVO' AND motivo_desativacao IS NULL)
                                          OR (status = 'DESATIVADO' AND motivo_desativacao IS NOT NULL))
);

-- Exceção do ADR 0017: tabelas de ligação com chave primária composta.
CREATE TABLE crianca_responsavel (
  crianca_id      INTEGER NOT NULL,
  responsavel_id  INTEGER NOT NULL,
  CONSTRAINT pk_crianca_responsavel PRIMARY KEY (crianca_id, responsavel_id),
  CONSTRAINT fk_crianca_responsavel_crianca FOREIGN KEY (crianca_id) REFERENCES crianca (id) ON DELETE RESTRICT,
  CONSTRAINT fk_crianca_responsavel_responsavel FOREIGN KEY (responsavel_id) REFERENCES responsavel (id) ON DELETE RESTRICT
);

CREATE TABLE crianca_cuidador (
  crianca_id       INTEGER NOT NULL,
  profissional_id  INTEGER NOT NULL,
  CONSTRAINT pk_crianca_cuidador PRIMARY KEY (crianca_id, profissional_id),
  CONSTRAINT fk_crianca_cuidador_crianca FOREIGN KEY (crianca_id) REFERENCES crianca (id) ON DELETE RESTRICT,
  CONSTRAINT fk_crianca_cuidador_profissional FOREIGN KEY (profissional_id) REFERENCES profissional (id) ON DELETE RESTRICT
);

-- RF-05.7: cada alteração do nível fica registrada. Preenchida apenas pela
-- trigger trg_historico_nivel_crianca; a API só consegue ler (0009).
-- Recorte do MVP: o documento de requisitos prevê o histórico de todos os
-- cadastros (RG14 e RF24 do documento).
CREATE TABLE historico_nivel_crianca (
  id              INTEGER GENERATED ALWAYS AS IDENTITY,
  escola_id       INTEGER     NOT NULL,
  crianca_id      INTEGER     NOT NULL,
  nivel_anterior  VARCHAR(25) NOT NULL,
  nivel_novo      VARCHAR(25) NOT NULL,
  alterado_por    INTEGER     NOT NULL,
  alterado_em     TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT pk_historico_nivel_crianca PRIMARY KEY (id),
  CONSTRAINT fk_historico_crianca FOREIGN KEY (crianca_id, escola_id)
    REFERENCES crianca (id, escola_id) ON DELETE RESTRICT,
  -- Quem alterou é da mesma escola da criança.
  CONSTRAINT fk_historico_usuario FOREIGN KEY (alterado_por, escola_id)
    REFERENCES usuario (id, escola_id) ON DELETE RESTRICT,
  CONSTRAINT ck_historico_nivel_anterior CHECK (nivel_anterior IN
    ('PRE_SILABICO', 'SILABICO', 'SILABICO_ALFABETICO', 'ALFABETICO')),
  CONSTRAINT ck_historico_nivel_novo CHECK (nivel_novo IN
    ('PRE_SILABICO', 'SILABICO', 'SILABICO_ALFABETICO', 'ALFABETICO'))
);

-- #####################################################################
-- Migration 0004-listas-e-atividades
-- #####################################################################

-- ---------------------------------------------------------------------
-- 0004: listas da escola (Conteúdo e Estado da criança) e o catálogo de
-- atividades, com questões e alternativas
-- ---------------------------------------------------------------------

-- Listas preenchidas pelo seed com as listas padrão (RF27 do documento de
-- requisitos). Opção repetida sem diferenciar acentos: índice em 0006.
CREATE TABLE conteudo (
  id         INTEGER GENERATED ALWAYS AS IDENTITY,
  escola_id  INTEGER     NOT NULL,
  nome       VARCHAR(60) NOT NULL,
  status     VARCHAR(20) NOT NULL,
  CONSTRAINT pk_conteudo PRIMARY KEY (id),
  CONSTRAINT uq_conteudo_id_escola UNIQUE (id, escola_id),
  CONSTRAINT fk_conteudo_escola FOREIGN KEY (escola_id) REFERENCES escola (id) ON DELETE RESTRICT,
  CONSTRAINT ck_conteudo_status CHECK (status IN ('ATIVA', 'DESATIVADA'))
);

CREATE TABLE estado_crianca (
  id         INTEGER GENERATED ALWAYS AS IDENTITY,
  escola_id  INTEGER     NOT NULL,
  nome       VARCHAR(60) NOT NULL,
  status     VARCHAR(20) NOT NULL,
  CONSTRAINT pk_estado_crianca PRIMARY KEY (id),
  CONSTRAINT uq_estado_crianca_id_escola UNIQUE (id, escola_id),
  CONSTRAINT fk_estado_crianca_escola FOREIGN KEY (escola_id) REFERENCES escola (id) ON DELETE RESTRICT,
  CONSTRAINT ck_estado_crianca_status CHECK (status IN ('ATIVA', 'DESATIVADA'))
);

CREATE TABLE atividade (
  id               INTEGER GENERATED ALWAYS AS IDENTITY,
  escola_id        INTEGER       NOT NULL,
  titulo           VARCHAR(100)  NOT NULL,
  conteudo_id      INTEGER       NOT NULL,
  formato          VARCHAR(10)   NOT NULL,
  enunciado        VARCHAR(300)  NOT NULL,
  texto            VARCHAR(2000),
  link_video       VARCHAR(255),
  duracao_minutos  SMALLINT      NOT NULL,
  orientacoes      VARCHAR(1000),
  visibilidade     VARCHAR(10)   NOT NULL,
  crianca_id       INTEGER,
  status           VARCHAR(20)   NOT NULL,
  criado_por       INTEGER       NOT NULL,
  CONSTRAINT pk_atividade PRIMARY KEY (id),
  CONSTRAINT uq_atividade_id_escola UNIQUE (id, escola_id),
  CONSTRAINT fk_atividade_escola FOREIGN KEY (escola_id) REFERENCES escola (id) ON DELETE RESTRICT,
  -- Conteúdo, criança e autor são da mesma escola da atividade.
  CONSTRAINT fk_atividade_conteudo FOREIGN KEY (conteudo_id, escola_id)
    REFERENCES conteudo (id, escola_id) ON DELETE RESTRICT,
  CONSTRAINT fk_atividade_crianca FOREIGN KEY (crianca_id, escola_id)
    REFERENCES crianca (id, escola_id) ON DELETE RESTRICT,
  CONSTRAINT fk_atividade_criado_por FOREIGN KEY (criado_por, escola_id)
    REFERENCES profissional (id, escola_id) ON DELETE RESTRICT,
  CONSTRAINT ck_atividade_titulo CHECK (char_length(titulo) >= 3),
  CONSTRAINT ck_atividade_formato CHECK (formato IN ('TEXTO', 'QUESTOES', 'DINAMICA', 'VIDEO')),   -- RF-06.2
  CONSTRAINT ck_atividade_link_video CHECK (link_video LIKE 'https://%'),                         -- RF-06.4
  CONSTRAINT ck_atividade_duracao CHECK (duracao_minutos BETWEEN 1 AND 20),                      -- RF-06.6
  CONSTRAINT ck_atividade_visibilidade CHECK (visibilidade IN ('GERAL', 'EXCLUSIVA')),
  CONSTRAINT ck_atividade_status CHECK (status IN ('ATIVA', 'DESATIVADA')),
  -- Integridade definida pelo usuário (regras entre colunas):
  CONSTRAINT ck_atividade_texto CHECK (formato NOT IN ('TEXTO', 'DINAMICA') OR texto IS NOT NULL),  -- RF-06.3
  CONSTRAINT ck_atividade_video CHECK (formato <> 'VIDEO' OR link_video IS NOT NULL),               -- RF-06.4
  CONSTRAINT ck_atividade_exclusiva CHECK ((visibilidade = 'EXCLUSIVA' AND crianca_id IS NOT NULL)
                                        OR (visibilidade = 'GERAL' AND crianca_id IS NULL))          -- RF-06.7
);

CREATE TABLE questao (
  id            INTEGER GENERATED ALWAYS AS IDENTITY,
  atividade_id  INTEGER      NOT NULL,
  ordem         SMALLINT     NOT NULL,
  pergunta      VARCHAR(300) NOT NULL,
  CONSTRAINT pk_questao PRIMARY KEY (id),
  -- Com o CHECK da ordem, garante no máximo 5 questões por atividade (RF-06.5).
  CONSTRAINT uq_questao_ordem UNIQUE (atividade_id, ordem),
  -- Usado pela FK composta de realizacao_resposta.
  CONSTRAINT uq_questao_id_atividade UNIQUE (id, atividade_id),
  CONSTRAINT fk_questao_atividade FOREIGN KEY (atividade_id) REFERENCES atividade (id) ON DELETE RESTRICT,
  CONSTRAINT ck_questao_ordem CHECK (ordem BETWEEN 1 AND 5)
);

CREATE TABLE alternativa (
  id          INTEGER GENERATED ALWAYS AS IDENTITY,
  questao_id  INTEGER      NOT NULL,
  ordem       SMALLINT     NOT NULL,
  texto       VARCHAR(100) NOT NULL,
  correta     BOOLEAN      NOT NULL,
  CONSTRAINT pk_alternativa PRIMARY KEY (id),
  -- Com o CHECK da ordem, garante no máximo 4 alternativas por questão (RF-06.5).
  CONSTRAINT uq_alternativa_ordem UNIQUE (questao_id, ordem),
  -- Usado pela FK composta de realizacao_resposta.
  CONSTRAINT uq_alternativa_questao_id UNIQUE (questao_id, id),
  CONSTRAINT fk_alternativa_questao FOREIGN KEY (questao_id) REFERENCES questao (id) ON DELETE RESTRICT,
  CONSTRAINT ck_alternativa_ordem CHECK (ordem BETWEEN 1 AND 4)
);

-- #####################################################################
-- Migration 0005-conteudos-vinculos-e-realizacoes
-- #####################################################################

-- ---------------------------------------------------------------------
-- 0005: conteúdo da turma, vínculo de atividades à criança, realização
-- e respostas
-- ---------------------------------------------------------------------

CREATE TABLE conteudo_turma (
  id            INTEGER GENERATED ALWAYS AS IDENTITY,
  escola_id     INTEGER      NOT NULL,
  turma_id      INTEGER      NOT NULL,
  conteudo_id   INTEGER      NOT NULL,
  descricao     VARCHAR(500),
  data_inicio   DATE         NOT NULL,
  -- Quando não informada, o service grava data_inicio + 6 dias (RF-07.3).
  data_termino  DATE         NOT NULL,
  CONSTRAINT pk_conteudo_turma PRIMARY KEY (id),
  CONSTRAINT uq_conteudo_turma_id_escola UNIQUE (id, escola_id),
  CONSTRAINT fk_conteudo_turma_escola FOREIGN KEY (escola_id) REFERENCES escola (id) ON DELETE RESTRICT,
  CONSTRAINT fk_conteudo_turma_turma FOREIGN KEY (turma_id, escola_id)
    REFERENCES turma (id, escola_id) ON DELETE RESTRICT,
  CONSTRAINT fk_conteudo_turma_conteudo FOREIGN KEY (conteudo_id, escola_id)
    REFERENCES conteudo (id, escola_id) ON DELETE RESTRICT,
  CONSTRAINT ck_conteudo_turma_datas CHECK (data_termino >= data_inicio)   -- RF-07.3
);

CREATE TABLE vinculo_atividade (
  id                 INTEGER GENERATED ALWAYS AS IDENTITY,
  escola_id          INTEGER     NOT NULL,
  crianca_id         INTEGER     NOT NULL,
  atividade_id       INTEGER     NOT NULL,
  conteudo_turma_id  INTEGER,
  vinculado_por      INTEGER     NOT NULL,
  vinculado_em       TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT pk_vinculo_atividade PRIMARY KEY (id),
  -- A mesma atividade não é vinculada duas vezes à mesma criança (RF-08.3).
  CONSTRAINT uq_vinculo_crianca_atividade UNIQUE (crianca_id, atividade_id),
  CONSTRAINT fk_vinculo_escola FOREIGN KEY (escola_id) REFERENCES escola (id) ON DELETE RESTRICT,
  CONSTRAINT fk_vinculo_crianca FOREIGN KEY (crianca_id, escola_id)
    REFERENCES crianca (id, escola_id) ON DELETE RESTRICT,
  CONSTRAINT fk_vinculo_atividade FOREIGN KEY (atividade_id, escola_id)
    REFERENCES atividade (id, escola_id) ON DELETE RESTRICT,
  CONSTRAINT fk_vinculo_vinculado_por FOREIGN KEY (vinculado_por, escola_id)
    REFERENCES profissional (id, escola_id) ON DELETE RESTRICT,
  -- Única exceção ao RESTRICT: ao excluir o conteúdo da turma, só a coluna
  -- do conteúdo fica nula, e o vínculo continua disponível (RF-07.7).
  -- A lista de colunas no SET NULL existe a partir do PostgreSQL 15.
  CONSTRAINT fk_vinculo_conteudo_turma FOREIGN KEY (conteudo_turma_id, escola_id)
    REFERENCES conteudo_turma (id, escola_id) ON DELETE SET NULL (conteudo_turma_id)
);

-- Uma realização por vínculo. A existência da realização indica que a
-- atividade está concluída (RF-09.6).
CREATE TABLE realizacao (
  id                INTEGER GENERATED ALWAYS AS IDENTITY,
  escola_id         INTEGER      NOT NULL,
  crianca_id        INTEGER      NOT NULL,
  atividade_id      INTEGER      NOT NULL,
  registrado_por    INTEGER      NOT NULL,   -- id do responsável
  iniciada_em       TIMESTAMPTZ  NOT NULL,
  concluida_em      TIMESTAMPTZ  NOT NULL,
  atencao           SMALLINT     NOT NULL,
  engajamento       SMALLINT     NOT NULL,
  interesse         SMALLINT     NOT NULL,
  estado_antes_id   INTEGER      NOT NULL,
  estado_depois_id  INTEGER      NOT NULL,
  observacoes       VARCHAR(500),
  CONSTRAINT pk_realizacao PRIMARY KEY (id),
  CONSTRAINT uq_realizacao_vinculo UNIQUE (crianca_id, atividade_id),
  -- Usado pela FK composta de realizacao_resposta.
  CONSTRAINT uq_realizacao_id_atividade UNIQUE (id, atividade_id),
  CONSTRAINT fk_realizacao_escola FOREIGN KEY (escola_id) REFERENCES escola (id) ON DELETE RESTRICT,
  -- Só se realiza uma atividade vinculada à criança, e um vínculo com
  -- realização não pode ser removido (RF-08.4).
  CONSTRAINT fk_realizacao_vinculo FOREIGN KEY (crianca_id, atividade_id)
    REFERENCES vinculo_atividade (crianca_id, atividade_id) ON DELETE RESTRICT,
  -- Quem registra é responsável daquela criança.
  CONSTRAINT fk_realizacao_responsavel FOREIGN KEY (crianca_id, registrado_por)
    REFERENCES crianca_responsavel (crianca_id, responsavel_id) ON DELETE RESTRICT,
  CONSTRAINT fk_realizacao_crianca FOREIGN KEY (crianca_id, escola_id)
    REFERENCES crianca (id, escola_id) ON DELETE RESTRICT,
  CONSTRAINT fk_realizacao_estado_antes FOREIGN KEY (estado_antes_id, escola_id)
    REFERENCES estado_crianca (id, escola_id) ON DELETE RESTRICT,
  CONSTRAINT fk_realizacao_estado_depois FOREIGN KEY (estado_depois_id, escola_id)
    REFERENCES estado_crianca (id, escola_id) ON DELETE RESTRICT,
  CONSTRAINT ck_realizacao_atencao CHECK (atencao BETWEEN 1 AND 5),           -- RF-09.5
  CONSTRAINT ck_realizacao_engajamento CHECK (engajamento BETWEEN 1 AND 5),
  CONSTRAINT ck_realizacao_interesse CHECK (interesse BETWEEN 1 AND 5),
  CONSTRAINT ck_realizacao_datas CHECK (concluida_em >= iniciada_em)
);

-- Respostas marcadas pelo responsável em atividades de formato Questões (RF-09.3).
CREATE TABLE realizacao_resposta (
  id              INTEGER GENERATED ALWAYS AS IDENTITY,
  realizacao_id   INTEGER NOT NULL,
  atividade_id    INTEGER NOT NULL,
  questao_id      INTEGER NOT NULL,
  alternativa_id  INTEGER NOT NULL,
  CONSTRAINT pk_realizacao_resposta PRIMARY KEY (id),
  CONSTRAINT uq_resposta_questao UNIQUE (realizacao_id, questao_id),   -- uma resposta por questão
  CONSTRAINT fk_resposta_realizacao FOREIGN KEY (realizacao_id, atividade_id)
    REFERENCES realizacao (id, atividade_id) ON DELETE RESTRICT,
  -- A questão respondida é da atividade da realização.
  CONSTRAINT fk_resposta_questao FOREIGN KEY (questao_id, atividade_id)
    REFERENCES questao (id, atividade_id) ON DELETE RESTRICT,
  -- A alternativa marcada é da questão.
  CONSTRAINT fk_resposta_alternativa FOREIGN KEY (questao_id, alternativa_id)
    REFERENCES alternativa (questao_id, id) ON DELETE RESTRICT
);

-- ---------------------------------------------------------------------
-- Regras garantidas pela aplicação (Spec 0002)
--
-- O banco não consegue garantir estas regras, porque dependem da data
-- atual, da contagem de linhas ou de dados de outras tabelas. Ficam nos
-- services da API:
--
-- - Idade da criança entre 4 e 8 anos na data do cadastro (RF-05.2).
-- - Ano letivo da turma entre o ano anterior e o seguinte ao atual (RF-03.3).
-- - Data de início do conteúdo dentro do ano letivo da turma (RF-07.2).
-- - Pelo menos 1 questão por atividade de formato Questões e pelo menos 2
--   alternativas por questão, com exatamente uma correta (RF-06.5). O banco
--   garante os máximos e no máximo uma correta.
-- - Pelo menos um gestor ativo por escola (RF-02.6).
-- - Pelo menos um responsável e um cuidador/pedagogo por criança (RF-05.1).
-- - O professor da turma tem o perfil Professor, e o cuidador da criança
--   tem o perfil Cuidador/pedagogo (RF-03.4 e RF-05.1).
-- - O motivo da desativação do responsável é obrigatório quando o usuário
--   é desativado (RF-04.4), pois o status fica em usuario.
-- - A atividade exclusiva é de uma criança vinculada ao cuidador (RF-06.7).
-- - Nas tabelas de ligação, a criança e o responsável ou cuidador são da
--   mesma escola, pois essas tabelas não têm escola_id.
-- - O conteúdo da turma associado a um vínculo é da turma da criança e
--   está Previsto ou Em andamento (RF-08.2).
-- - Uma atividade exclusiva só é vinculada à criança dela, e uma atividade
--   desativada não é vinculada a novas crianças (RF-08.1 e RF-06.9).
-- - Uma turma com crianças ativas não pode ser desativada (RF-03.6).
-- - Questões só existem em atividades de formato Questões (RF-06.5).
-- - CPF com dígitos verificadores válidos, telefone com DDD válido e nome
--   com nome e sobrenome (RG03 a RG05 do documento de requisitos).
-- - Espaços no início e no fim descartados e e-mail convertido para
--   minúsculas antes de gravar (RG02 do documento de requisitos).
-- - Um conteúdo da turma só é excluído se nenhuma atividade associada a
--   ele tiver sido realizada (RF-07.6): o SET NULL não bloqueia.
-- ---------------------------------------------------------------------

-- #####################################################################
-- Migration 0006-indices
-- #####################################################################

-- ---------------------------------------------------------------------
-- 0006: índices
-- ---------------------------------------------------------------------

-- Índices pedidos pela disciplina de Banco de Dados:

-- O acompanhamento (RF-10) e a view buscam as realizações de uma criança
-- da mais recente para a mais antiga.
CREATE INDEX ix_realizacao_crianca_concluida ON realizacao (crianca_id, concluida_em DESC);

-- O login busca o usuário pelo e-mail sem diferenciar maiúsculas, e o
-- índice também garante o e-mail único no sistema inteiro (RF-02.3 e RF-04.2).
CREATE UNIQUE INDEX ux_usuario_email ON usuario (lower(email));

-- Índices em chaves estrangeiras usadas em consultas, que o PostgreSQL não
-- cria sozinho. O de conteudo_turma_id também evita que o ON DELETE SET NULL
-- percorra a tabela inteira a cada exclusão de conteúdo.
CREATE INDEX ix_crianca_turma ON crianca (turma_id);
CREATE INDEX ix_crianca_responsavel_responsavel ON crianca_responsavel (responsavel_id);
CREATE INDEX ix_crianca_cuidador_profissional ON crianca_cuidador (profissional_id);
CREATE INDEX ix_conteudo_turma_turma ON conteudo_turma (turma_id);
CREATE INDEX ix_vinculo_atividade_atividade ON vinculo_atividade (atividade_id);
CREATE INDEX ix_vinculo_atividade_conteudo_turma ON vinculo_atividade (conteudo_turma_id);

-- Integridade definida pelo usuário, com índices únicos:

-- Uma opção não se repete na mesma lista, sem diferenciar maiúsculas,
-- minúsculas e acentos (RF27 do documento de requisitos).
CREATE UNIQUE INDEX ux_conteudo_nome ON conteudo (escola_id, lower(f_unaccent(nome)));
CREATE UNIQUE INDEX ux_estado_crianca_nome ON estado_crianca (escola_id, lower(f_unaccent(nome)));

-- Alternativas da mesma questão não se repetem (RF-06.5).
CREATE UNIQUE INDEX ux_alternativa_texto ON alternativa (questao_id, lower(f_unaccent(texto)));

-- No máximo uma alternativa correta por questão (RF-06.5).
CREATE UNIQUE INDEX ux_alternativa_correta ON alternativa (questao_id) WHERE correta;

-- #####################################################################
-- Migration 0007-trigger-historico-nivel
-- #####################################################################

-- ---------------------------------------------------------------------
-- 0007: trigger do histórico do nível de alfabetização (RF-05.7)
--
-- A aplicação altera o nível dentro de uma transação e, antes do UPDATE,
-- executa SELECT set_config('app.usuario_id', $1, true), com o id do
-- usuário como parâmetro. O "true" faz a variável valer só até o fim da
-- transação, como um SET LOCAL.
--
-- current_setting('app.usuario_id', true) devolve nulo quando a variável
-- não existe e texto vazio numa conexão do pool que já a usou antes. Nos
-- dois casos a trigger lança um erro, e a alteração é desfeita.
--
-- A função é SECURITY DEFINER, com dono trilha_admin: ela insere no
-- histórico mesmo com a conta trilha_app tendo só SELECT nessa tabela.
-- O search_path fixo impede que um objeto de mesmo nome em outro schema
-- seja usado no lugar do original.
-- ---------------------------------------------------------------------

CREATE FUNCTION fn_historico_nivel_crianca()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_usuario text := current_setting('app.usuario_id', true);
BEGIN
  IF v_usuario IS NULL OR v_usuario = '' THEN
    RAISE EXCEPTION 'app.usuario_id não definido na transação'
      USING HINT = 'Execute SELECT set_config(''app.usuario_id'', <id>, true) antes de alterar o nível.';
  END IF;

  INSERT INTO historico_nivel_crianca (escola_id, crianca_id, nivel_anterior, nivel_novo, alterado_por)
  VALUES (NEW.escola_id, NEW.id, OLD.nivel_alfabetizacao, NEW.nivel_alfabetizacao, v_usuario::integer);

  RETURN NULL;
END;
$$;

CREATE TRIGGER trg_historico_nivel_crianca
AFTER UPDATE OF nivel_alfabetizacao ON crianca
FOR EACH ROW
WHEN (OLD.nivel_alfabetizacao IS DISTINCT FROM NEW.nivel_alfabetizacao)
EXECUTE FUNCTION fn_historico_nivel_crianca();

-- #####################################################################
-- Migration 0008-view-acompanhamento
-- #####################################################################

-- ---------------------------------------------------------------------
-- 0008: view de acompanhamento (RF-10)
-- Uma linha por atividade vinculada a uma criança. O tempo e os acertos
-- são calculados aqui, e não gravados.
-- ---------------------------------------------------------------------

CREATE VIEW vw_acompanhamento AS
SELECT
  v.escola_id,
  v.crianca_id,
  c.nome                                   AS crianca_nome,
  a.id                                     AS atividade_id,
  a.titulo                                 AS atividade_titulo,
  a.formato,
  ct.nome                                  AS conteudo_nome,
  CASE WHEN r.id IS NULL THEN 'NAO_CONCLUIDA' ELSE 'CONCLUIDA' END AS situacao,
  r.concluida_em,
  r.concluida_em - r.iniciada_em           AS tempo,
  -- Acertos: respostas com alternativa correta, apenas no formato Questões.
  CASE WHEN a.formato = 'QUESTOES' AND r.id IS NOT NULL THEN
    (SELECT count(*)
       FROM realizacao_resposta rr
       JOIN alternativa al ON al.id = rr.alternativa_id
      WHERE rr.realizacao_id = r.id
        AND al.correta)
  END                                      AS acertos,
  CASE WHEN a.formato = 'QUESTOES' THEN
    (SELECT count(*) FROM questao q WHERE q.atividade_id = a.id)
  END                                      AS total_questoes,
  u.nome                                   AS registrado_por_nome,
  r.atencao,
  r.engajamento,
  r.interesse,
  ea.nome                                  AS estado_antes,
  ed.nome                                  AS estado_depois,
  r.observacoes
FROM vinculo_atividade v
JOIN crianca c          ON c.id = v.crianca_id
JOIN atividade a        ON a.id = v.atividade_id
JOIN conteudo ct        ON ct.id = a.conteudo_id
LEFT JOIN realizacao r  ON r.crianca_id = v.crianca_id AND r.atividade_id = v.atividade_id
LEFT JOIN responsavel rp ON rp.id = r.registrado_por
LEFT JOIN usuario u     ON u.id = rp.usuario_id
LEFT JOIN estado_crianca ea ON ea.id = r.estado_antes_id
LEFT JOIN estado_crianca ed ON ed.id = r.estado_depois_id;

-- #####################################################################
-- Migration 0009-permissoes
-- #####################################################################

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

-- #####################################################################
-- Seed (backend/seed.sql), com a senha de demonstração
-- #####################################################################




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
         crypt('Trilha2026', gen_salt('bf', 10)), true, 'ATIVO'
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
