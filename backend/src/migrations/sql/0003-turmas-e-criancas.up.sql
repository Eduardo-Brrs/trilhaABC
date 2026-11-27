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
