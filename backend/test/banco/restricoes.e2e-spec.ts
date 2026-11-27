import { Client } from 'pg';
import { conectar, emTransacao, erroDe } from './ajudantes';

// Spec 0002: cada CHECK, UNIQUE, chave estrangeira e índice único rejeita um
// dado inválido. Cada caso parte da fixture (ajudantes.ts) e quebra uma
// única regra. Uma checagem final garante que nenhuma restrição do banco
// ficou sem caso de teste.

const f = (chave: string): string => `pg_temp.f('${chave}')`;

// Inserções válidas usadas como base dos casos de chave estrangeira.
const novaAtividade = (o: Partial<Record<string, string>> = {}): string => `
  INSERT INTO atividade (escola_id, titulo, conteudo_id, formato, enunciado, texto, duracao_minutos, visibilidade, crianca_id, status, criado_por)
  VALUES (${o.escola ?? f('escolaA')}, 'Nova', ${o.conteudo ?? f('contLetrasA')}, 'TEXTO', 'Leia', 'Texto', 5,
          ${o.visibilidade ?? "'GERAL'"}, ${o.crianca ?? 'NULL'}, 'ATIVA', ${o.criadoPor ?? f('cuidA')})`;

const novaRealizacao = (o: Partial<Record<string, string>> = {}): string => `
  INSERT INTO realizacao (escola_id, crianca_id, atividade_id, registrado_por, iniciada_em, concluida_em, atencao, engajamento, interesse, estado_antes_id, estado_depois_id)
  VALUES (${o.escola ?? f('escolaA')}, ${f('criancaA')}, ${o.atividade ?? f('ativT')}, ${o.registradoPor ?? f('respA')},
          now(), now(), 3, 3, 3, ${o.antes ?? f('estCalmaA')}, ${o.depois ?? f('estCalmaA')})`;

const novoVinculo = (o: Partial<Record<string, string>> = {}): string => `
  INSERT INTO vinculo_atividade (escola_id, crianca_id, atividade_id, conteudo_turma_id, vinculado_por)
  VALUES (${o.escola ?? f('escolaA')}, ${o.crianca ?? f('criancaA')}, ${o.atividade ?? f('ativN')},
          ${o.conteudoTurma ?? 'NULL'}, ${o.vinculadoPor ?? f('cuidA')})`;

const novoConteudoTurma = (o: Partial<Record<string, string>> = {}): string => `
  INSERT INTO conteudo_turma (escola_id, turma_id, conteudo_id, data_inicio, data_termino)
  VALUES (${o.escola ?? f('escolaA')}, ${o.turma ?? f('turmaA')}, ${o.conteudo ?? f('contSilabasA')}, '2026-11-30', '2026-12-06')`;

const novaCrianca = (o: Partial<Record<string, string>> = {}): string => `
  INSERT INTO crianca (escola_id, nome, data_nascimento, turma_id, nivel_alfabetizacao, status)
  VALUES (${o.escola ?? f('escolaA')}, 'Bia Lima', '2020-05-01', ${o.turma ?? f('turmaA')}, 'SILABICO', 'ATIVO')`;

const novaTurma = (o: Partial<Record<string, string>> = {}): string => `
  INSERT INTO turma (escola_id, nome, serie, ano_letivo, professor_id, status)
  VALUES (${o.escola ?? f('escolaA')}, ${o.nome ?? "'2º ano A'"}, 'ANO_2', 2026, ${o.professor ?? f('profA')}, 'ATIVA')`;

const novoHistorico = (
  escola: string,
  usuario: string,
  anterior = "'SILABICO'",
  novo = "'ALFABETICO'",
): string => `
  INSERT INTO historico_nivel_crianca (escola_id, crianca_id, nivel_anterior, nivel_novo, alterado_por)
  VALUES (${escola}, ${f('criancaA')}, ${anterior}, ${novo}, ${usuario})`;

// [restrição esperada, SQL que a viola]
const CASOS: [string, string][] = [
  // escola
  [
    'ck_escola_codigo_inep',
    `UPDATE escola SET codigo_inep = '1234567A' WHERE id = ${f('escolaA')}`,
  ],
  ['ck_escola_email', `UPDATE escola SET email = 'A@escola.br' WHERE id = ${f('escolaA')}`],
  ['ck_escola_telefone', `UPDATE escola SET telefone = '(82) 1234-567' WHERE id = ${f('escolaA')}`],
  ['ck_escola_cep', `UPDATE escola SET cep = '57000000' WHERE id = ${f('escolaA')}`],
  ['ck_escola_uf', `UPDATE escola SET uf = 'XX' WHERE id = ${f('escolaA')}`],
  ['ck_escola_status', `UPDATE escola SET status = 'AGUARDANDO' WHERE id = ${f('escolaA')}`],
  ['ck_escola_numero', `UPDATE escola SET numero = '10' WHERE id = ${f('escolaA')}`],
  [
    'uq_escola_codigo_inep',
    `UPDATE escola SET codigo_inep = '90000001' WHERE id = ${f('escolaB')}`,
  ],

  // usuario
  ['ck_usuario_nome', `UPDATE usuario SET nome = 'Al' WHERE id = ${f('uProfA')}`],
  ['ck_usuario_email', `UPDATE usuario SET email = 'Prof@a.br' WHERE id = ${f('uProfA')}`],
  [
    'ck_usuario_telefone',
    `UPDATE usuario SET telefone = '82 99999-0001' WHERE id = ${f('uProfA')}`,
  ],
  ['ck_usuario_tentativas', `UPDATE usuario SET tentativas_falhas = -1 WHERE id = ${f('uProfA')}`],
  ['ck_usuario_status', `UPDATE usuario SET status = 'BLOQUEADO' WHERE id = ${f('uProfA')}`],
  [
    'ux_usuario_email',
    `INSERT INTO usuario (escola_id, nome, email, telefone, senha_hash, status) VALUES (${f('escolaB')}, 'Outra Pessoa', 'prof@a.br', '(82) 99999-0009', 'x', 'ATIVO')`,
  ],
  [
    'fk_usuario_escola',
    `INSERT INTO usuario (escola_id, nome, email, telefone, senha_hash, status) VALUES (999999, 'Outra Pessoa', 'novo@a.br', '(82) 99999-0009', 'x', 'ATIVO')`,
  ],

  // profissional e perfil
  ['ck_profissional_cpf', `UPDATE profissional SET cpf = '22222222222' WHERE id = ${f('profA')}`],
  ['uq_profissional_cpf', `UPDATE profissional SET cpf = '11144477735' WHERE id = ${f('cuidA')}`],
  [
    'uq_profissional_usuario',
    `INSERT INTO profissional (usuario_id, escola_id, cpf) VALUES (${f('uProfA')}, ${f('escolaA')}, '86288366757')`,
  ],
  [
    'fk_profissional_usuario',
    `INSERT INTO profissional (usuario_id, escola_id, cpf) VALUES (${f('uResp2A')}, ${f('escolaB')}, '86288366757')`,
  ],
  [
    'ck_profissional_perfil_perfil',
    `INSERT INTO profissional_perfil VALUES (${f('profA')}, 'ADMIN')`,
  ],
  ['pk_profissional_perfil', `INSERT INTO profissional_perfil VALUES (${f('profA')}, 'PROFESSOR')`],
  [
    'fk_profissional_perfil_profissional',
    `INSERT INTO profissional_perfil VALUES (999999, 'GESTOR')`,
  ],

  // responsavel
  ['ck_responsavel_cpf', `UPDATE responsavel SET cpf = '123' WHERE id = ${f('respA')}`],
  [
    'ck_responsavel_parentesco',
    `UPDATE responsavel SET parentesco = 'AVO' WHERE id = ${f('respA')}`,
  ],
  [
    'ck_responsavel_motivo',
    `UPDATE responsavel SET motivo_desativacao = 'MUDANCA' WHERE id = ${f('respA')}`,
  ],
  ['uq_responsavel_cpf', `UPDATE responsavel SET cpf = '39053344705' WHERE id = ${f('resp2A')}`],
  [
    'uq_responsavel_usuario',
    `INSERT INTO responsavel (usuario_id, escola_id, cpf, parentesco) VALUES (${f('uRespA')}, ${f('escolaA')}, '11144477735', 'PAI')`,
  ],
  [
    'fk_responsavel_usuario',
    `INSERT INTO responsavel (usuario_id, escola_id, cpf, parentesco) VALUES (${f('uProfA')}, ${f('escolaB')}, '11144477735', 'PAI')`,
  ],

  // sessao
  ['fk_sessao_usuario', `INSERT INTO sessao (usuario_id) VALUES (999999)`],

  // turma
  ['ck_turma_serie', `UPDATE turma SET serie = 'ANO_4' WHERE id = ${f('turmaA')}`],
  ['ck_turma_status', `UPDATE turma SET status = 'ENCERRADA' WHERE id = ${f('turmaA')}`],
  ['uq_turma_nome_ano', novaTurma({ nome: "'1º ano A'" })],
  ['fk_turma_escola', novaTurma({ escola: '999999' })],
  ['fk_turma_professor', novaTurma({ professor: f('profB') })],

  // crianca e ligações
  ['ck_crianca_nome', `UPDATE crianca SET nome = 'Al' WHERE id = ${f('criancaA')}`],
  [
    'ck_crianca_nivel',
    `UPDATE crianca SET nivel_alfabetizacao = 'LEITOR' WHERE id = ${f('criancaA')}`,
  ],
  ['ck_crianca_status', `UPDATE crianca SET status = 'INATIVO' WHERE id = ${f('criancaA')}`],
  [
    'ck_crianca_motivo',
    `UPDATE crianca SET status = 'DESATIVADO', motivo_desativacao = 'MUDANCA' WHERE id = ${f('criancaA')}`,
  ],
  [
    'ck_crianca_status_motivo',
    `UPDATE crianca SET status = 'DESATIVADO' WHERE id = ${f('criancaA')}`,
  ],
  ['fk_crianca_escola', novaCrianca({ escola: '999999' })],
  ['fk_crianca_turma', novaCrianca({ turma: f('turmaB') })],
  [
    'pk_crianca_responsavel',
    `INSERT INTO crianca_responsavel VALUES (${f('criancaA')}, ${f('respA')})`,
  ],
  [
    'fk_crianca_responsavel_crianca',
    `INSERT INTO crianca_responsavel VALUES (999999, ${f('respA')})`,
  ],
  [
    'fk_crianca_responsavel_responsavel',
    `INSERT INTO crianca_responsavel VALUES (${f('criancaA')}, 999999)`,
  ],
  ['pk_crianca_cuidador', `INSERT INTO crianca_cuidador VALUES (${f('criancaA')}, ${f('cuidA')})`],
  ['fk_crianca_cuidador_crianca', `INSERT INTO crianca_cuidador VALUES (999999, ${f('cuidA')})`],
  [
    'fk_crianca_cuidador_profissional',
    `INSERT INTO crianca_cuidador VALUES (${f('criancaA')}, 999999)`,
  ],

  // historico_nivel_crianca (inserido aqui pela dona das tabelas)
  ['ck_historico_nivel_anterior', novoHistorico(f('escolaA'), f('uProfA'), "'X'")],
  ['ck_historico_nivel_novo', novoHistorico(f('escolaA'), f('uProfA'), "'SILABICO'", "'X'")],
  ['fk_historico_crianca', novoHistorico(f('escolaB'), f('uProfB'))],
  ['fk_historico_usuario', novoHistorico(f('escolaA'), f('uProfB'))],

  // listas
  ['ck_conteudo_status', `UPDATE conteudo SET status = 'X' WHERE id = ${f('contSilabasA')}`],
  [
    'ux_conteudo_nome',
    `INSERT INTO conteudo (escola_id, nome, status) VALUES (${f('escolaA')}, 'LETRAS', 'ATIVA')`,
  ],
  [
    'fk_conteudo_escola',
    `INSERT INTO conteudo (escola_id, nome, status) VALUES (999999, 'Novo', 'ATIVA')`,
  ],
  [
    'ck_estado_crianca_status',
    `UPDATE estado_crianca SET status = 'X' WHERE id = ${f('estCalmaA')}`,
  ],
  [
    'ux_estado_crianca_nome',
    `INSERT INTO estado_crianca (escola_id, nome, status) VALUES (${f('escolaA')}, 'AGITÁDA', 'ATIVA')`,
  ],
  [
    'fk_estado_crianca_escola',
    `INSERT INTO estado_crianca (escola_id, nome, status) VALUES (999999, 'Feliz', 'ATIVA')`,
  ],

  // atividade
  ['ck_atividade_titulo', `UPDATE atividade SET titulo = 'ab' WHERE id = ${f('ativT')}`],
  ['ck_atividade_formato', `UPDATE atividade SET formato = 'AUDIO' WHERE id = ${f('ativT')}`],
  [
    'ck_atividade_link_video',
    `UPDATE atividade SET link_video = 'http://video' WHERE id = ${f('ativT')}`,
  ],
  ['ck_atividade_duracao', `UPDATE atividade SET duracao_minutos = 21 WHERE id = ${f('ativT')}`],
  ['ck_atividade_status', `UPDATE atividade SET status = 'X' WHERE id = ${f('ativT')}`],
  ['ck_atividade_texto', `UPDATE atividade SET texto = NULL WHERE id = ${f('ativT')}`],
  ['ck_atividade_video', `UPDATE atividade SET formato = 'VIDEO' WHERE id = ${f('ativT')}`],
  [
    'ck_atividade_exclusiva',
    `UPDATE atividade SET visibilidade = 'EXCLUSIVA' WHERE id = ${f('ativT')}`,
  ],
  ['fk_atividade_escola', novaAtividade({ escola: '999999' })],
  ['fk_atividade_conteudo', novaAtividade({ conteudo: f('contLetrasB') })],
  ['fk_atividade_crianca', novaAtividade({ visibilidade: "'EXCLUSIVA'", crianca: '999999' })],
  ['fk_atividade_criado_por', novaAtividade({ criadoPor: f('profB') })],

  // questao e alternativa
  ['ck_questao_ordem', `UPDATE questao SET ordem = 6 WHERE id = ${f('q2')}`],
  [
    'uq_questao_ordem',
    `INSERT INTO questao (atividade_id, ordem, pergunta) VALUES (${f('ativQ')}, 1, 'Outra?')`,
  ],
  [
    'fk_questao_atividade',
    `INSERT INTO questao (atividade_id, ordem, pergunta) VALUES (999999, 1, 'Outra?')`,
  ],
  ['ck_alternativa_ordem', `UPDATE alternativa SET ordem = 5 WHERE id = ${f('altB')}`],
  [
    'uq_alternativa_ordem',
    `INSERT INTO alternativa (questao_id, ordem, texto, correta) VALUES (${f('q1')}, 1, 'Z', false)`,
  ],
  [
    'ux_alternativa_texto',
    `INSERT INTO alternativa (questao_id, ordem, texto, correta) VALUES (${f('q1')}, 3, 'AGUA', false)`,
  ],
  [
    'ux_alternativa_correta',
    `INSERT INTO alternativa (questao_id, ordem, texto, correta) VALUES (${f('q1')}, 3, 'Z', true)`,
  ],
  [
    'fk_alternativa_questao',
    `INSERT INTO alternativa (questao_id, ordem, texto, correta) VALUES (999999, 1, 'Z', false)`,
  ],

  // conteudo_turma
  [
    'ck_conteudo_turma_datas',
    `UPDATE conteudo_turma SET data_termino = '2026-11-01' WHERE id = ${f('ctA')}`,
  ],
  ['fk_conteudo_turma_escola', novoConteudoTurma({ escola: '999999' })],
  ['fk_conteudo_turma_turma', novoConteudoTurma({ turma: f('turmaB') })],
  ['fk_conteudo_turma_conteudo', novoConteudoTurma({ conteudo: f('contLetrasB') })],

  // vinculo_atividade
  ['uq_vinculo_crianca_atividade', novoVinculo({ atividade: f('ativQ') })],
  ['fk_vinculo_escola', novoVinculo({ escola: '999999' })],
  ['fk_vinculo_crianca', novoVinculo({ crianca: '999999' })],
  ['fk_vinculo_atividade', novoVinculo({ atividade: '999999' })],
  ['fk_vinculo_vinculado_por', novoVinculo({ vinculadoPor: f('profB') })],
  ['fk_vinculo_conteudo_turma', novoVinculo({ conteudoTurma: '999999' })],

  // realizacao
  ['ck_realizacao_atencao', `UPDATE realizacao SET atencao = 0 WHERE id = ${f('rQ')}`],
  ['ck_realizacao_engajamento', `UPDATE realizacao SET engajamento = 6 WHERE id = ${f('rQ')}`],
  ['ck_realizacao_interesse', `UPDATE realizacao SET interesse = 0 WHERE id = ${f('rQ')}`],
  [
    'ck_realizacao_datas',
    `UPDATE realizacao SET concluida_em = iniciada_em - interval '1 minute' WHERE id = ${f('rQ')}`,
  ],
  ['uq_realizacao_vinculo', novaRealizacao({ atividade: f('ativQ') })],
  ['fk_realizacao_escola', novaRealizacao({ escola: '999999' })],
  ['fk_realizacao_vinculo', novaRealizacao({ atividade: f('ativN') })],
  ['fk_realizacao_responsavel', novaRealizacao({ registradoPor: f('resp2A') })],
  [
    'fk_realizacao_crianca',
    novaRealizacao({ escola: f('escolaB'), antes: f('estB'), depois: f('estB') }),
  ],
  ['fk_realizacao_estado_antes', novaRealizacao({ antes: f('estB') })],
  ['fk_realizacao_estado_depois', novaRealizacao({ depois: f('estB') })],

  // realizacao_resposta
  [
    'uq_resposta_questao',
    `INSERT INTO realizacao_resposta (realizacao_id, atividade_id, questao_id, alternativa_id) VALUES (${f('rQ')}, ${f('ativQ')}, ${f('q1')}, ${f('altB')})`,
  ],
  [
    'fk_resposta_realizacao',
    `WITH q AS (INSERT INTO questao (atividade_id, ordem, pergunta) VALUES (${f('ativT')}, 1, 'Questão de Texto B?') RETURNING id)
    INSERT INTO realizacao_resposta (realizacao_id, atividade_id, questao_id, alternativa_id) SELECT ${f('rQ')}, ${f('ativT')}, q.id, ${f('altAgua')} FROM q`,
  ],
  [
    'fk_resposta_questao',
    `WITH q AS (INSERT INTO questao (atividade_id, ordem, pergunta) VALUES (${f('ativT')}, 1, 'De outra atividade?') RETURNING id)
    INSERT INTO realizacao_resposta (realizacao_id, atividade_id, questao_id, alternativa_id) SELECT ${f('rQ')}, ${f('ativQ')}, q.id, ${f('altAgua')} FROM q`,
  ],
  [
    'fk_resposta_alternativa',
    `UPDATE realizacao_resposta SET alternativa_id = ${f('altD')} WHERE questao_id = ${f('q1')}`,
  ],
];

// Restrições que não têm como ser violadas sozinhas, com o motivo.
const SEM_CASO_PROPRIO: Record<string, string> = {
  // Contêm a chave primária: só existem para servir de alvo às FKs compostas.
  uq_usuario_id_escola: 'contém a chave primária',
  uq_profissional_id_escola: 'contém a chave primária',
  uq_responsavel_id_escola: 'contém a chave primária',
  uq_turma_id_escola: 'contém a chave primária',
  uq_crianca_id_escola: 'contém a chave primária',
  uq_conteudo_id_escola: 'contém a chave primária',
  uq_estado_crianca_id_escola: 'contém a chave primária',
  uq_atividade_id_escola: 'contém a chave primária',
  uq_conteudo_turma_id_escola: 'contém a chave primária',
  uq_questao_id_atividade: 'contém a chave primária',
  uq_alternativa_questao_id: 'contém a chave primária',
  uq_realizacao_id_atividade: 'contém a chave primária',
  // Toda tentativa de visibilidade inválida também viola ck_atividade_exclusiva,
  // que vem antes na ordem alfabética em que o PostgreSQL avalia os CHECKs.
  ck_atividade_visibilidade: 'testada junto com ck_atividade_exclusiva',
};

describe('Restrições do banco (CHECK, UNIQUE, FK e índices únicos)', () => {
  let cliente: Client;

  beforeAll(async () => {
    cliente = await conectar('admin');
  });

  afterAll(async () => {
    await cliente.end();
  });

  it.each(CASOS)('%s rejeita o dado inválido', async (restricao, sql) => {
    await emTransacao(cliente, async () => {
      const erro = await erroDe(cliente, sql);
      expect(erro?.constraint).toBe(restricao);
    });
  });

  it('ck_atividade_visibilidade: visibilidade fora da lista é rejeitada', async () => {
    await emTransacao(cliente, async () => {
      const erro = await erroDe(
        cliente,
        `UPDATE atividade SET visibilidade = 'PUBLICA' WHERE id = ${f('ativT')}`,
      );
      expect(erro?.code).toBe('23514'); // check_violation
    });
  });

  it('a fixture é válida (nenhuma restrição recusa os dados de base)', async () => {
    await emTransacao(cliente, async () => {
      expect(await erroDe(cliente, 'SELECT 1')).toBeNull();
    });
  });

  it('chaves IDENTITY são GENERATED ALWAYS e recusam id informado', async () => {
    const porDefault = await cliente.query(`
      SELECT table_name FROM information_schema.columns
       WHERE table_schema = 'public' AND is_identity = 'YES' AND identity_generation <> 'ALWAYS'`);
    expect(porDefault.rows).toEqual([]);

    await emTransacao(
      cliente,
      async () => {
        const erro = await erroDe(cliente, `INSERT INTO sessao (id, usuario_id) VALUES (1, 1)`);
        expect(erro?.code).toBe('428C9'); // generated_always
      },
      false,
    );
  });

  it('toda restrição e índice único do banco tem um caso de teste', async () => {
    const resultado = await cliente.query<{ nome: string }>(`
      SELECT conname AS nome
        FROM pg_constraint c JOIN pg_namespace n ON n.oid = c.connamespace
       WHERE n.nspname = 'public' AND contype IN ('c', 'u', 'f', 'p')
         AND conrelid <> 'migracoes'::regclass -- tabela de controle do TypeORM
         AND NOT (contype = 'p' AND conrelid IN (
           SELECT (quote_ident(table_name))::regclass FROM information_schema.columns
            WHERE table_schema = 'public' AND is_identity = 'YES'))
      UNION
      SELECT indexname FROM pg_indexes WHERE schemaname = 'public' AND indexname LIKE 'ux\\_%'`);
    const testadas = new Set(CASOS.map(([nome]) => nome));
    const semCaso = resultado.rows
      .map((r) => r.nome)
      .filter((nome) => !testadas.has(nome) && !(nome in SEM_CASO_PROPRIO));
    expect(semCaso).toEqual([]);
  });
});
