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
