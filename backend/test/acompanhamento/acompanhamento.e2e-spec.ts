import { anoAtualEmBrasilia, hojeEmBrasilia } from '../../src/compartilhado/datas';
import { Cenario, type Pessoa } from '../api/cenario';

function diasDeHoje(dias: number): string {
  const [a, m, d] = hojeEmBrasilia().split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, d + dias)).toISOString().slice(0, 10);
}

// Spec 0012: rotas de /api/acompanhamento contra o banco de teste.
describe('Acompanhamento (rotas)', () => {
  const cenario = new Cenario('e2e-acomp');
  const ANO = anoAtualEmBrasilia();
  let escola: number;
  let gestor: Pessoa;
  let professor: Pessoa;
  let cuidador: Pessoa;
  let turma: number;
  let letras: number;
  let numeros: number;
  let lucas: number;
  let mia: number;
  let responsavel: { responsavelId: number; email: string };
  const cookies: Record<string, string> = {};

  beforeAll(async () => {
    await cenario.iniciar();
    escola = await cenario.criarEscola();
    gestor = await cenario.criarProfissional(escola, ['GESTOR'], 'Rosa Melo');
    professor = await cenario.criarProfissional(escola, ['PROFESSOR'], 'Paulo Reis');
    const outroProfessor = await cenario.criarProfissional(escola, ['PROFESSOR'], 'Lia Costa');
    cuidador = await cenario.criarProfissional(escola, ['CUIDADOR'], 'Ana Lima');
    turma = await cenario.criarTurma(escola, professor.profissionalId, 'Pré II A', ANO);
    const outraTurma = await cenario.criarTurma(
      escola,
      outroProfessor.profissionalId,
      '1º ano B',
      ANO,
    );
    letras = await cenario.criarConteudo(escola, 'Letras');
    numeros = await cenario.criarConteudo(escola, 'Números');
    await cenario.criarEstado(escola, 'Calma');
    responsavel = await cenario.criarResponsavel(escola, 'Maria Silva');
    lucas = await cenario.criarCrianca(escola, turma, 'Lucas Silva', [cuidador.profissionalId]);
    await cenario.vincularResponsavel(lucas, responsavel.responsavelId);
    mia = await cenario.criarCrianca(escola, outraTurma, 'Mia Souza', []);
    cookies.gestor = await cenario.entrar(gestor.email);
    cookies.professor = await cenario.entrar(professor.email);
    cookies.cuidador = await cenario.entrar(cuidador.email);
    cookies.responsavel = await cenario.entrar(responsavel.email);
  });

  afterAll(() => cenario.encerrar());

  it('visitante recebe 401, e o responsável recebe 403 nas duas rotas', async () => {
    for (const rota of ['/api/acompanhamento/criancas', `/api/acompanhamento/criancas/${lucas}`]) {
      await cenario.http.get(rota).expect(401);
      await cenario.http.get(rota).set('Cookie', cookies.responsavel).expect(403);
    }
  });

  it('GET /criancas traz ao gestor todas as crianças da escola, ao professor as das suas turmas e ao cuidador as vinculadas', async () => {
    const nomes = async (perfil: string) =>
      (
        await cenario.http
          .get('/api/acompanhamento/criancas')
          .set('Cookie', cookies[perfil])
          .expect(200)
      ).body.map((c: { nome: string }) => c.nome);
    expect(await nomes('gestor')).toEqual(['Lucas Silva', 'Mia Souza']);
    expect(await nomes('professor')).toEqual(['Lucas Silva']);
    expect(await nomes('cuidador')).toEqual(['Lucas Silva']);
  });

  it('GET /criancas/:id de criança não visível responde 404, inclusive de outra escola', async () => {
    await cenario.http
      .get(`/api/acompanhamento/criancas/${mia}`)
      .set('Cookie', cookies.professor)
      .expect(404);
    const outraEscola = await cenario.criarEscola();
    const prof = await cenario.criarProfissional(outraEscola, ['PROFESSOR']);
    const t = await cenario.criarTurma(outraEscola, prof.profissionalId, 'Fora', ANO);
    const deFora = await cenario.criarCrianca(outraEscola, t, 'Caio Fora', []);
    await cenario.http
      .get(`/api/acompanhamento/criancas/${deFora}`)
      .set('Cookie', cookies.gestor)
      .expect(404);
  });

  it('GET /criancas/:id traz uma atividade concluída com tempo, acertos, feedback e quem registrou, e uma não concluída sem esses dados', async () => {
    const feita = await cenario.criarAtividade(escola, cuidador.profissionalId, letras, 'Feita');
    await cenario.vincularAtividade(escola, lucas, feita.atividadeId, cuidador.profissionalId);
    await cenario.criarRealizacao(escola, lucas, feita.atividadeId, responsavel.responsavelId);
    const pendente = await cenario.criarAtividade(
      escola,
      cuidador.profissionalId,
      numeros,
      'Pendente',
    );
    await cenario.vincularAtividade(escola, lucas, pendente.atividadeId, cuidador.profissionalId);

    const { body } = await cenario.http
      .get(`/api/acompanhamento/criancas/${lucas}`)
      .set('Cookie', cookies.cuidador)
      .expect(200);
    const concluida = body.atividades.find((a: { titulo: string }) => a.titulo === 'Feita');
    const naoConcluida = body.atividades.find((a: { titulo: string }) => a.titulo === 'Pendente');
    expect(concluida).toMatchObject({
      situacao: 'CONCLUIDA',
      acertos: 0,
      totalQuestoes: 1,
      atencao: 4,
      engajamento: 3,
      interesse: 5,
      estadoAntes: 'Calma',
      registradoPor: 'Maria Silva',
    });
    expect(concluida.tempo).toBeGreaterThanOrEqual(600);
    expect(naoConcluida).toMatchObject({
      situacao: 'NAO_CONCLUIDA',
      tempo: null,
      registradoPor: null,
    });
    expect(body.conteudos.map((c: { nome: string }) => c.nome)).toEqual(['Letras', 'Números']);
  });

  it('o filtro de período esconde as concluídas fora dele e mantém as não concluídas, e o filtro de conteúdo traz só as daquele conteúdo', async () => {
    const titulos = async (consulta: string) =>
      (
        await cenario.http
          .get(`/api/acompanhamento/criancas/${lucas}?${consulta}`)
          .set('Cookie', cookies.gestor)
          .expect(200)
      ).body.atividades.map((a: { titulo: string }) => a.titulo);
    const futuro = `inicio=${diasDeHoje(1)}&fim=${diasDeHoje(5)}`;
    expect(await titulos(futuro)).not.toContain('Feita');
    expect(await titulos(futuro)).toContain('Pendente');
    expect(await titulos(`inicio=${diasDeHoje(0)}&fim=${diasDeHoje(0)}`)).toContain('Feita');
    expect(await titulos(`conteudoId=${numeros}`)).toEqual(['Pendente']);
  });

  it('um conteúdo encerrado com atividade associada não concluída aparece em assuntosPendentes, e some quando ela é concluída', async () => {
    const encerrado = await cenario.criarConteudoTurma(
      escola,
      turma,
      letras,
      diasDeHoje(-10),
      diasDeHoje(-4),
    );
    const atividade = await cenario.criarAtividade(
      escola,
      cuidador.profissionalId,
      letras,
      'Atrasada',
    );
    await cenario.vincularAtividade(
      escola,
      lucas,
      atividade.atividadeId,
      cuidador.profissionalId,
      encerrado,
    );
    const pendentes = async () =>
      (
        await cenario.http
          .get(`/api/acompanhamento/criancas/${lucas}`)
          .set('Cookie', cookies.gestor)
          .expect(200)
      ).body.assuntosPendentes;
    expect(await pendentes()).toEqual(['Letras']);
    await cenario.criarRealizacao(escola, lucas, atividade.atividadeId, responsavel.responsavelId);
    expect(await pendentes()).toEqual([]);
  });

  it('um conteúdo em andamento com atividade não concluída não aparece em assuntosPendentes', async () => {
    const emAndamento = await cenario.criarConteudoTurma(
      escola,
      turma,
      numeros,
      diasDeHoje(0),
      diasDeHoje(6),
    );
    const atividade = await cenario.criarAtividade(
      escola,
      cuidador.profissionalId,
      numeros,
      'Em dia',
    );
    await cenario.vincularAtividade(
      escola,
      lucas,
      atividade.atividadeId,
      cuidador.profissionalId,
      emAndamento,
    );
    const { body } = await cenario.http
      .get(`/api/acompanhamento/criancas/${lucas}`)
      .set('Cookie', cookies.gestor)
      .expect(200);
    expect(body.assuntosPendentes).toEqual([]);
  });
});
