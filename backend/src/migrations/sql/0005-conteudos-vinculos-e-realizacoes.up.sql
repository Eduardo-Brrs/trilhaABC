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
