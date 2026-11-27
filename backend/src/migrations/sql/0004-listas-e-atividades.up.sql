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
