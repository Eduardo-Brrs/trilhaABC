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
