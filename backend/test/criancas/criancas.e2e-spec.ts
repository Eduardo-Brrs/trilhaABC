import { anoAtualEmBrasilia, hojeEmBrasilia } from '../../src/compartilhado/datas';
import { Cenario, type Pessoa } from '../api/cenario';

function nascidoHa(anos: number): string {
  const [a, m, d] = hojeEmBrasilia().split('-').map(Number);
  return new Date(Date.UTC(a - anos, m - 1, d)).toISOString().slice(0, 10);
}

// Spec 0007: rotas de /api/criancas contra o banco de teste.
describe('Crianças (rotas)', () => {
  const cenario = new Cenario('e2e-cri');
  const ANO = anoAtualEmBrasilia();
  let escola: number;
  let gestor: Pessoa;
  let professor: Pessoa;
  let outroProfessor: Pessoa;
  let cuidador: Pessoa;
  let outroCuidador: Pessoa;
  let responsavel: { responsavelId: number; email: string };
  let turma: number;
  let outraTurma: number;
  let lucas: number;
  let mia: number;
  const cookies: Record<string, string> = {};

  beforeAll(async () => {
    await cenario.iniciar();
    escola = await cenario.criarEscola();
    gestor = await cenario.criarProfissional(escola, ['GESTOR'], 'Rosa Melo');
    professor = await cenario.criarProfissional(escola, ['PROFESSOR'], 'Paulo Reis');
    outroProfessor = await cenario.criarProfissional(escola, ['PROFESSOR'], 'Lia Costa');
    cuidador = await cenario.criarProfissional(escola, ['CUIDADOR'], 'Ana Lima');
    outroCuidador = await cenario.criarProfissional(escola, ['CUIDADOR'], 'Bia Rocha');
    responsavel = await cenario.criarResponsavel(escola, 'Maria Silva');
    turma = await cenario.criarTurma(escola, professor.profissionalId, 'Pré II A', ANO);
    outraTurma = await cenario.criarTurma(escola, outroProfessor.profissionalId, '1º ano B', ANO);
    lucas = await cenario.criarCrianca(escola, turma, 'Lucas Silva', [cuidador.profissionalId]);
    await cenario.vincularResponsavel(lucas, responsavel.responsavelId);
    mia = await cenario.criarCrianca(escola, outraTurma, 'Mia Souza', [
      outroCuidador.profissionalId,
    ]);
    for (const [nome, email] of [
      ['gestor', gestor.email],
      ['professor', professor.email],
      ['cuidador', cuidador.email],
      ['outroCuidador', outroCuidador.email],
      ['responsavel', responsavel.email],
    ]) {
      cookies[nome] = await cenario.entrar(email);
    }
  });

  afterAll(() => cenario.encerrar());

  const nova = (extra: Record<string, unknown> = {}) => ({
    nome: 'Davi Souza',
    dataNascimento: nascidoHa(6),
    turmaId: turma,
    nivelAlfabetizacao: 'SILABICO',
    responsaveis: [responsavel.responsavelId],
    cuidadores: [cuidador.profissionalId],
    ...extra,
  });

  const nomes = (body: { itens: { nome: string }[] }) => body.itens.map((c) => c.nome).sort();

  it('visitante recebe 401 em todas as rotas, e só o gestor cadastra e altera (403 para os demais)', async () => {
    await cenario.http.get('/api/criancas').expect(401);
    await cenario.http.get(`/api/criancas/${lucas}`).expect(401);
    await cenario.http.post('/api/criancas').send(nova()).expect(401);
    for (const perfil of ['professor', 'cuidador', 'responsavel']) {
      await cenario.http
        .post('/api/criancas')
        .set('Cookie', cookies[perfil])
        .send(nova())
        .expect(403);
      await cenario.http
        .put(`/api/criancas/${lucas}`)
        .set('Cookie', cookies[perfil])
        .send({})
        .expect(403);
      await cenario.http.get('/api/criancas/opcoes').set('Cookie', cookies[perfil]).expect(403);
    }
    await cenario.http
      .patch(`/api/criancas/${lucas}/nivel`)
      .set('Cookie', cookies.gestor)
      .send({ nivelAlfabetizacao: 'ALFABETICO' })
      .expect(403);
  });

  it('GET / devolve ao gestor todas as crianças da escola, ao professor só as das suas turmas, ao cuidador só as vinculadas e ao responsável só as suas', async () => {
    const lista = async (perfil: string) =>
      nomes(
        (await cenario.http.get('/api/criancas').set('Cookie', cookies[perfil]).expect(200)).body,
      );
    expect(await lista('gestor')).toEqual(expect.arrayContaining(['Lucas Silva', 'Mia Souza']));
    expect(await lista('professor')).toEqual(['Lucas Silva']);
    expect(await lista('cuidador')).toEqual(['Lucas Silva']);
    expect(await lista('outroCuidador')).toEqual(['Mia Souza']);
    expect(await lista('responsavel')).toEqual(['Lucas Silva']);
  });

  it('GET /:id de uma criança não visível responde 404, inclusive de outra escola', async () => {
    await cenario.http.get(`/api/criancas/${mia}`).set('Cookie', cookies.professor).expect(404);
    await cenario.http.get(`/api/criancas/${mia}`).set('Cookie', cookies.responsavel).expect(404);
    const outraEscola = await cenario.criarEscola();
    const professorFora = await cenario.criarProfissional(outraEscola, ['PROFESSOR']);
    const turmaFora = await cenario.criarTurma(
      outraEscola,
      professorFora.profissionalId,
      'Fora',
      ANO,
    );
    const deFora = await cenario.criarCrianca(outraEscola, turmaFora, 'Caio Fora', []);
    await cenario.http.get(`/api/criancas/${deFora}`).set('Cookie', cookies.gestor).expect(404);
  });

  it('POST cria a criança com os vínculos, e GET /:id mostra a série da turma', async () => {
    const { body } = await cenario.http
      .post('/api/criancas')
      .set('Cookie', cookies.gestor)
      .send(nova())
      .expect(201);
    const detalhe = await cenario.http
      .get(`/api/criancas/${body.id}`)
      .set('Cookie', cookies.gestor)
      .expect(200);
    expect(detalhe.body).toMatchObject({
      nome: 'Davi Souza',
      serie: 'ANO_1',
      turma: 'Pré II A',
      responsaveis: [{ id: responsavel.responsavelId, nome: 'Maria Silva' }],
      cuidadores: [{ id: cuidador.profissionalId, nome: 'Ana Lima' }],
    });
  });

  it('POST com idade fora da faixa responde 400 com a mensagem do documento', async () => {
    const resposta = await cenario.http
      .post('/api/criancas')
      .set('Cookie', cookies.gestor)
      .send(nova({ dataNascimento: nascidoHa(9) }))
      .expect(400);
    expect(resposta.body.message).toBe(
      'Informe uma data de nascimento válida (idade entre 4 e 8 anos)',
    );
  });

  it('POST sem responsável ou sem cuidador responde 400', async () => {
    await cenario.http
      .post('/api/criancas')
      .set('Cookie', cookies.gestor)
      .send(nova({ responsaveis: [] }))
      .expect(400);
    await cenario.http
      .post('/api/criancas')
      .set('Cookie', cookies.gestor)
      .send(nova({ cuidadores: [] }))
      .expect(400);
  });

  async function alteracao(id: number, extra: Record<string, unknown> = {}) {
    const { body } = await cenario.http
      .get(`/api/criancas/${id}`)
      .set('Cookie', cookies.gestor)
      .expect(200);
    return {
      nome: body.nome,
      dataNascimento: body.dataNascimento,
      nivelAlfabetizacao: body.nivelAlfabetizacao,
      cuidadores: body.cuidadores.map((c: { id: number }) => c.id),
      status: body.status,
      ...extra,
    };
  }

  async function historico(criancaId: number) {
    const { rows } = await cenario.admin.query<{ nivel_novo: string; alterado_por: number }>(
      'SELECT nivel_novo, alterado_por FROM historico_nivel_crianca WHERE crianca_id = $1 ORDER BY id',
      [criancaId],
    );
    return rows;
  }

  it('PUT mudando o nível grava uma linha no histórico com o gestor como autor', async () => {
    await cenario.http
      .put(`/api/criancas/${lucas}`)
      .set('Cookie', cookies.gestor)
      .send(await alteracao(lucas, { nivelAlfabetizacao: 'SILABICO_ALFABETICO' }))
      .expect(200);
    expect(await historico(lucas)).toEqual([
      { nivel_novo: 'SILABICO_ALFABETICO', alterado_por: gestor.usuarioId },
    ]);
  });

  it('PATCH /:id/nivel pelo cuidador vinculado grava o nível e o histórico com ele como autor; por outro cuidador responde 404', async () => {
    await cenario.http
      .patch(`/api/criancas/${mia}/nivel`)
      .set('Cookie', cookies.outroCuidador)
      .send({ nivelAlfabetizacao: 'ALFABETICO' })
      .expect(200);
    expect(await historico(mia)).toEqual([
      { nivel_novo: 'ALFABETICO', alterado_por: outroCuidador.usuarioId },
    ]);
    await cenario.http
      .patch(`/api/criancas/${mia}/nivel`)
      .set('Cookie', cookies.cuidador)
      .send({ nivelAlfabetizacao: 'SILABICO' })
      .expect(404);
  });

  it('PUT desativando sem motivo responde 400, e com motivo desativa', async () => {
    const id = await cenario.criarCrianca(escola, turma, 'Eva Lopes', [cuidador.profissionalId]);
    await cenario.vincularResponsavel(id, responsavel.responsavelId);
    await cenario.http
      .put(`/api/criancas/${id}`)
      .set('Cookie', cookies.gestor)
      .send(await alteracao(id, { status: 'DESATIVADO' }))
      .expect(400);
    await cenario.http
      .put(`/api/criancas/${id}`)
      .set('Cookie', cookies.gestor)
      .send(await alteracao(id, { status: 'DESATIVADO', motivoDesativacao: 'TRANSFERENCIA' }))
      .expect(200);
    const { body } = await cenario.http
      .get(`/api/criancas/${id}`)
      .set('Cookie', cookies.gestor)
      .expect(200);
    expect(body).toMatchObject({ status: 'DESATIVADO', motivoDesativacao: 'TRANSFERENCIA' });
  });

  it('PUT reativando uma criança sem responsável ativo responde 409; com um novo responsável no mesmo pedido, reativa', async () => {
    const semResponsavel = await cenario.criarResponsavel(escola, 'Ex Responsavel', 'DESATIVADO');
    const id = await cenario.criarCrianca(escola, turma, 'Gil Moura', [cuidador.profissionalId]);
    await cenario.vincularResponsavel(id, semResponsavel.responsavelId);
    await cenario.admin.query(
      `UPDATE crianca SET status = 'DESATIVADO', motivo_desativacao = 'SEM_RESPONSAVEL_ATIVO' WHERE id = $1`,
      [id],
    );
    const pendente = await cenario.http
      .put(`/api/criancas/${id}`)
      .set('Cookie', cookies.gestor)
      .send(await alteracao(id, { status: 'ATIVO' }))
      .expect(409);
    expect(pendente.body.message).toBe('A criança precisa ter ao menos um responsável ativo');
    await cenario.http
      .put(`/api/criancas/${id}`)
      .set('Cookie', cookies.gestor)
      .send(
        await alteracao(id, { status: 'ATIVO', novosResponsaveis: [responsavel.responsavelId] }),
      )
      .expect(200);
    const { body } = await cenario.http
      .get(`/api/criancas/${id}`)
      .set('Cookie', cookies.gestor)
      .expect(200);
    expect(body).toMatchObject({ status: 'ATIVO', motivoDesativacao: null });
    expect(body.responsaveis).toHaveLength(2);
  });

  it('GET /opcoes traz só turmas ativas do ano atual, responsáveis ativos e cuidadores ativos da escola', async () => {
    const escolaOpcoes = await cenario.criarEscola();
    const gestorOpcoes = await cenario.criarProfissional(escolaOpcoes, ['GESTOR']);
    const prof = await cenario.criarProfissional(escolaOpcoes, ['PROFESSOR']);
    await cenario.criarTurma(escolaOpcoes, prof.profissionalId, 'Atual', ANO);
    await cenario.criarTurma(escolaOpcoes, prof.profissionalId, 'Passada', ANO - 1);
    await cenario.criarTurma(escolaOpcoes, prof.profissionalId, 'Fechada', ANO, 'DESATIVADA');
    await cenario.criarResponsavel(escolaOpcoes, 'Ativa Resp');
    await cenario.criarResponsavel(escolaOpcoes, 'Inativa Resp', 'DESATIVADO');
    await cenario.criarProfissional(escolaOpcoes, ['CUIDADOR'], 'Ativo Cuidador');
    await cenario.criarProfissional(escolaOpcoes, ['CUIDADOR'], 'Inativo Cuidador', 'DESATIVADO');
    const cookie = await cenario.entrar(gestorOpcoes.email);
    const { body } = await cenario.http
      .get('/api/criancas/opcoes')
      .set('Cookie', cookie)
      .expect(200);
    expect(body.turmas.map((t: { nome: string }) => t.nome)).toEqual(['Atual']);
    expect(body.responsaveis.map((r: { nome: string }) => r.nome)).toEqual(['Ativa Resp']);
    expect(body.cuidadores.map((c: { nome: string }) => c.nome)).toEqual(['Ativo Cuidador']);
  });
});
