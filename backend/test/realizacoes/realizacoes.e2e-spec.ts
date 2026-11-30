import { anoAtualEmBrasilia } from '../../src/compartilhado/datas';
import { Cenario, type Pessoa } from '../api/cenario';

// Spec 0011: rotas de /api/realizacoes contra o banco de teste.
describe('Realizações (rotas)', () => {
  const cenario = new Cenario('e2e-real');
  const ANO = anoAtualEmBrasilia();
  let escola: number;
  let cuidador: Pessoa;
  let responsavel: { responsavelId: number; email: string };
  let outroResponsavel: { responsavelId: number; email: string };
  let lucas: number;
  let mia: number;
  let letras: number;
  let estado: number;
  const cookies: Record<string, string> = {};

  const feedback = (extra: Record<string, unknown> = {}) => ({
    preparacaoConfirmada: true,
    iniciadaEm: new Date(Date.now() - 8 * 60_000).toISOString(),
    respostas: [],
    atencao: 4,
    engajamento: 3,
    interesse: 5,
    estadoAntesId: estado,
    estadoDepoisId: estado,
    ...extra,
  });

  beforeAll(async () => {
    await cenario.iniciar();
    escola = await cenario.criarEscola();
    cuidador = await cenario.criarProfissional(escola, ['CUIDADOR'], 'Ana Lima');
    const professor = await cenario.criarProfissional(escola, ['PROFESSOR'], 'Paulo Reis');
    const turma = await cenario.criarTurma(escola, professor.profissionalId, 'Pré II A', ANO);
    letras = await cenario.criarConteudo(escola, 'Letras');
    estado = await cenario.criarEstado(escola, 'Calma');
    responsavel = await cenario.criarResponsavel(escola, 'Maria Silva');
    outroResponsavel = await cenario.criarResponsavel(escola, 'João Pereira');
    lucas = await cenario.criarCrianca(escola, turma, 'Lucas Silva', [cuidador.profissionalId]);
    await cenario.vincularResponsavel(lucas, responsavel.responsavelId);
    mia = await cenario.criarCrianca(escola, turma, 'Mia Souza', [cuidador.profissionalId]);
    await cenario.vincularResponsavel(mia, outroResponsavel.responsavelId);
    cookies.responsavel = await cenario.entrar(responsavel.email);
    cookies.outro = await cenario.entrar(outroResponsavel.email);
    cookies.cuidador = await cenario.entrar(cuidador.email);
  });

  afterAll(() => cenario.encerrar());

  async function vinculada(titulo: string, crianca = lucas) {
    const atividade = await cenario.criarAtividade(escola, cuidador.profissionalId, letras, titulo);
    await cenario.vincularAtividade(
      escola,
      crianca,
      atividade.atividadeId,
      cuidador.profissionalId,
    );
    return atividade;
  }

  it('visitante recebe 401, e usuário sem o perfil Responsável recebe 403 em todas as rotas', async () => {
    for (const [metodo, rota] of [
      ['get', '/api/realizacoes/criancas'],
      ['get', '/api/realizacoes/estados'],
      ['get', `/api/realizacoes/criancas/${lucas}/atividades`],
      ['get', `/api/realizacoes/criancas/${lucas}/atividades/1`],
      ['post', `/api/realizacoes/criancas/${lucas}/atividades/1/acertos`],
      ['post', `/api/realizacoes/criancas/${lucas}/atividades/1`],
    ] as const) {
      await cenario.http[metodo](rota).expect(401);
      await cenario.http[metodo](rota).set('Cookie', cookies.cuidador).expect(403);
    }
  });

  it('GET /criancas traz só as crianças ativas do responsável', async () => {
    const { body } = await cenario.http
      .get('/api/realizacoes/criancas')
      .set('Cookie', cookies.responsavel)
      .expect(200);
    expect(body.map((c: { nome: string }) => c.nome)).toEqual(['Lucas Silva']);
  });

  it('GET /criancas/:id/atividades traz só as vinculadas não concluídas', async () => {
    await vinculada('Pendente');
    const feita = await vinculada('Concluída antes');
    await cenario.criarRealizacao(escola, lucas, feita.atividadeId, responsavel.responsavelId);
    const { body } = await cenario.http
      .get(`/api/realizacoes/criancas/${lucas}/atividades`)
      .set('Cookie', cookies.responsavel)
      .expect(200);
    const titulos = body.map((a: { titulo: string }) => a.titulo);
    expect(titulos).toContain('Pendente');
    expect(titulos).not.toContain('Concluída antes');
  });

  it('o responsável não abre nem registra atividade de criança que não é dele (404)', async () => {
    const daMia = await vinculada('Da Mia', mia);
    await cenario.http
      .get(`/api/realizacoes/criancas/${mia}/atividades/${daMia.atividadeId}`)
      .set('Cookie', cookies.responsavel)
      .expect(404);
    await cenario.http
      .post(`/api/realizacoes/criancas/${mia}/atividades/${daMia.atividadeId}`)
      .set('Cookie', cookies.responsavel)
      .send(feedback())
      .expect(404);
  });

  it('POST /acertos de Questões devolve "X de N", e de Texto devolve null', async () => {
    const questoes = await vinculada('Acertos');
    const { body } = await cenario.http
      .post(`/api/realizacoes/criancas/${lucas}/atividades/${questoes.atividadeId}/acertos`)
      .set('Cookie', cookies.responsavel)
      .send({
        respostas: [{ questaoId: questoes.questaoId, alternativaId: questoes.alternativas[0] }],
      })
      .expect(200);
    expect(body).toEqual({ acertos: 1, total: 1 });

    const texto = await cenario.criarAtividadeTexto(
      escola,
      cuidador.profissionalId,
      letras,
      'Leitura',
    );
    await cenario.vincularAtividade(escola, lucas, texto, cuidador.profissionalId);
    const resposta = await cenario.http
      .post(`/api/realizacoes/criancas/${lucas}/atividades/${texto}/acertos`)
      .set('Cookie', cookies.responsavel)
      .send({ respostas: [] })
      .expect(200);
    expect(resposta.text).toBe('');
  });

  it('POST registra uma atividade de Questões com uma questão sem resposta, e a view mostra os acertos e o tempo', async () => {
    const atividade = await vinculada('Sem resposta');
    await cenario.http
      .post(`/api/realizacoes/criancas/${lucas}/atividades/${atividade.atividadeId}`)
      .set('Cookie', cookies.responsavel)
      .send(feedback())
      .expect(201);
    const { rows } = await cenario.admin.query<{
      acertos: string;
      tempo: string;
      registrado: string;
    }>(
      `SELECT acertos, extract(epoch FROM tempo)::int AS tempo, registrado_por_nome AS registrado
         FROM vw_acompanhamento WHERE crianca_id = $1 AND atividade_id = $2`,
      [lucas, atividade.atividadeId],
    );
    expect(Number(rows[0].acertos)).toBe(0);
    expect(Number(rows[0].tempo)).toBeGreaterThanOrEqual(8 * 60);
    expect(rows[0].registrado).toBe('Maria Silva');
  });

  it('POST sem preparacaoConfirmada responde 400 com a mensagem do documento', async () => {
    const atividade = await vinculada('Sem preparo');
    const resposta = await cenario.http
      .post(`/api/realizacoes/criancas/${lucas}/atividades/${atividade.atividadeId}`)
      .set('Cookie', cookies.responsavel)
      .send(feedback({ preparacaoConfirmada: false }))
      .expect(400);
    expect(resposta.body.message).toBe(
      'Confirme que a criança está preparada para iniciar a atividade',
    );
  });

  it('POST com atenção fora de 1 a 5 ou sem estado responde 400', async () => {
    const atividade = await vinculada('Feedback errado');
    const rota = `/api/realizacoes/criancas/${lucas}/atividades/${atividade.atividadeId}`;
    await cenario.http
      .post(rota)
      .set('Cookie', cookies.responsavel)
      .send(feedback({ atencao: 6 }))
      .expect(400);
    await cenario.http
      .post(rota)
      .set('Cookie', cookies.responsavel)
      .send(feedback({ estadoAntesId: undefined }))
      .expect(400);
  });

  it('depois de registrada, a atividade some da lista, e um novo POST responde 404', async () => {
    const atividade = await vinculada('Uma vez só');
    const rota = `/api/realizacoes/criancas/${lucas}/atividades/${atividade.atividadeId}`;
    await cenario.http.post(rota).set('Cookie', cookies.responsavel).send(feedback()).expect(201);
    const { body } = await cenario.http
      .get(`/api/realizacoes/criancas/${lucas}/atividades`)
      .set('Cookie', cookies.responsavel)
      .expect(200);
    expect(body.map((a: { titulo: string }) => a.titulo)).not.toContain('Uma vez só');
    await cenario.http.post(rota).set('Cookie', cookies.responsavel).send(feedback()).expect(404);
  });
});
