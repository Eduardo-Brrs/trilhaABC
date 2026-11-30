import { anoAtualEmBrasilia } from '../../src/compartilhado/datas';
import { Cenario, type Pessoa } from '../api/cenario';

// Spec 0005: rotas de /api/turmas contra o banco de teste.
describe('Turmas (rotas)', () => {
  const cenario = new Cenario('e2e-turma');
  const ANO = anoAtualEmBrasilia();
  let escola: number;
  let gestor: Pessoa;
  let professor: Pessoa;
  let cookieGestor: string;
  let cookieProfessor: string;

  const nova = (extra: Record<string, unknown> = {}) => ({
    nome: '1º ano B',
    serie: 'ANO_1',
    anoLetivo: ANO,
    professorId: professor.profissionalId,
    ...extra,
  });

  beforeAll(async () => {
    await cenario.iniciar();
    escola = await cenario.criarEscola();
    gestor = await cenario.criarProfissional(escola, ['GESTOR'], 'Rosa Melo');
    professor = await cenario.criarProfissional(escola, ['PROFESSOR'], 'Paulo Reis');
    cookieGestor = await cenario.entrar(gestor.email);
    cookieProfessor = await cenario.entrar(professor.email);
  });

  afterAll(() => cenario.encerrar());

  it('visitante recebe 401, e usuário sem o perfil Gestor recebe 403 em todas as rotas', async () => {
    const turma = await cenario.criarTurma(escola, professor.profissionalId, 'Turma Acesso', ANO);
    await cenario.http.get('/api/turmas').expect(401);
    await cenario.http.get('/api/turmas').set('Cookie', cookieProfessor).expect(403);
    await cenario.http.get(`/api/turmas/${turma}`).set('Cookie', cookieProfessor).expect(403);
    await cenario.http.post('/api/turmas').set('Cookie', cookieProfessor).send(nova()).expect(403);
    await cenario.http
      .put(`/api/turmas/${turma}`)
      .set('Cookie', cookieProfessor)
      .send({ ...nova(), status: 'ATIVA' })
      .expect(403);
    await cenario.http.post('/api/turmas').send(nova()).expect(401);
  });

  it('o gestor não vê nem altera turma de outra escola (404)', async () => {
    const outraEscola = await cenario.criarEscola();
    const professorDeFora = await cenario.criarProfissional(outraEscola, ['PROFESSOR']);
    const deFora = await cenario.criarTurma(
      outraEscola,
      professorDeFora.profissionalId,
      'Turma Fora',
      ANO,
    );
    await cenario.http.get(`/api/turmas/${deFora}`).set('Cookie', cookieGestor).expect(404);
    await cenario.http
      .put(`/api/turmas/${deFora}`)
      .set('Cookie', cookieGestor)
      .send({ ...nova(), status: 'ATIVA' })
      .expect(404);
  });

  it('POST cria a turma, e GET a lista com o nome do professor e 0 crianças', async () => {
    await cenario.http.post('/api/turmas').set('Cookie', cookieGestor).send(nova()).expect(201);
    const lista = await cenario.http
      .get(`/api/turmas?nome=${encodeURIComponent('1º ano B')}`)
      .set('Cookie', cookieGestor)
      .expect(200);
    expect(lista.body.itens).toEqual([
      expect.objectContaining({ nome: '1º ano B', professor: 'Paulo Reis', criancas: 0 }),
    ]);
  });

  it('POST com nome repetido no mesmo ano responde 409 com a mensagem', async () => {
    await cenario.http
      .post('/api/turmas')
      .set('Cookie', cookieGestor)
      .send(nova({ nome: 'Pré II B' }))
      .expect(201);
    const repetida = await cenario.http
      .post('/api/turmas')
      .set('Cookie', cookieGestor)
      .send(nova({ nome: 'Pré II B' }))
      .expect(409);
    expect(repetida.body.message).toBe('Já existe uma turma com esse nome neste ano letivo');
  });

  it('POST com ano letivo fora do intervalo, série inválida ou campo vazio responde 400', async () => {
    for (const extra of [{ anoLetivo: ANO + 2 }, { serie: 'ANO_4' }, { nome: '' }]) {
      await cenario.http
        .post('/api/turmas')
        .set('Cookie', cookieGestor)
        .send(nova({ nome: 'Turma Invalida', ...extra }))
        .expect(400);
    }
  });

  it('GET lista 20 por página, só ativas por padrão, pesquisa nome e professor sem diferenciar acentos e filtra por série e ano letivo', async () => {
    const escolaLista = await cenario.criarEscola();
    const gestorLista = await cenario.criarProfissional(escolaLista, ['GESTOR']);
    const joao = await cenario.criarProfissional(escolaLista, ['PROFESSOR'], 'João Avelar');
    for (let i = 0; i < 21; i++) {
      await cenario.criarTurma(
        escolaLista,
        joao.profissionalId,
        `Turma ${String(i).padStart(2, '0')}`,
        ANO,
      );
    }
    await cenario.criarTurma(escolaLista, joao.profissionalId, 'Ação Antiga', ANO - 1);
    await cenario.criarTurma(escolaLista, joao.profissionalId, 'Desativada', ANO, 'DESATIVADA');
    const cookie = await cenario.entrar(gestorLista.email);

    const pagina1 = await cenario.http.get('/api/turmas').set('Cookie', cookie).expect(200);
    expect(pagina1.body.itens).toHaveLength(20);
    expect(pagina1.body.total).toBe(22);

    const semAcento = await cenario.http
      .get('/api/turmas?nome=acao')
      .set('Cookie', cookie)
      .expect(200);
    expect(semAcento.body.itens.map((t: { nome: string }) => t.nome)).toEqual(['Ação Antiga']);

    const porProfessor = await cenario.http
      .get('/api/turmas?professor=joao&anoLetivo=' + (ANO - 1))
      .set('Cookie', cookie)
      .expect(200);
    expect(porProfessor.body.itens.map((t: { nome: string }) => t.nome)).toEqual(['Ação Antiga']);

    const porSerie = await cenario.http
      .get('/api/turmas?serie=ANO_3')
      .set('Cookie', cookie)
      .expect(200);
    expect(porSerie.body.itens).toEqual([]);
  });

  it('PUT desativando turma com criança ativa responde 409 com a mensagem', async () => {
    const turma = await cenario.criarTurma(escola, professor.profissionalId, 'Turma Cheia', ANO);
    await cenario.criarCrianca(escola, turma, 'Lucas Silva', []);
    const resposta = await cenario.http
      .put(`/api/turmas/${turma}`)
      .set('Cookie', cookieGestor)
      .send({ ...nova({ nome: 'Turma Cheia' }), status: 'DESATIVADA' })
      .expect(409);
    expect(resposta.body.message).toBe(
      'Esta turma possui crianças ativas. Mova as crianças para outra turma antes de desativá-la',
    );
  });

  it('PUT reativa uma turma desativada', async () => {
    const turma = await cenario.criarTurma(
      escola,
      professor.profissionalId,
      'Turma Parada',
      ANO,
      'DESATIVADA',
    );
    await cenario.http
      .put(`/api/turmas/${turma}`)
      .set('Cookie', cookieGestor)
      .send({ ...nova({ nome: 'Turma Parada' }), status: 'ATIVA' })
      .expect(200);
    const { body } = await cenario.http
      .get(`/api/turmas/${turma}`)
      .set('Cookie', cookieGestor)
      .expect(200);
    expect(body.status).toBe('ATIVA');
  });
});
