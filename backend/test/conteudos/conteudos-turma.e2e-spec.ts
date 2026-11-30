import { anoAtualEmBrasilia, hojeEmBrasilia } from '../../src/compartilhado/datas';
import { Cenario, type Pessoa } from '../api/cenario';

function diasDeHoje(dias: number): string {
  const [a, m, d] = hojeEmBrasilia().split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, d + dias)).toISOString().slice(0, 10);
}

// Spec 0009: rotas de /api/conteudos-turma contra o banco de teste.
describe('Conteúdo da turma (rotas)', () => {
  const cenario = new Cenario('e2e-cont');
  const ANO = anoAtualEmBrasilia();
  let escola: number;
  let professor: Pessoa;
  let outroProfessor: Pessoa;
  let cuidador: Pessoa;
  let turma: number;
  let turmaDoOutro: number;
  let letras: number;
  let numeros: number;
  const cookies: Record<string, string> = {};

  beforeAll(async () => {
    await cenario.iniciar();
    escola = await cenario.criarEscola();
    professor = await cenario.criarProfissional(escola, ['PROFESSOR'], 'Paulo Reis');
    outroProfessor = await cenario.criarProfissional(escola, ['PROFESSOR'], 'Lia Costa');
    cuidador = await cenario.criarProfissional(escola, ['CUIDADOR'], 'Ana Lima');
    turma = await cenario.criarTurma(escola, professor.profissionalId, 'Pré II A', ANO);
    turmaDoOutro = await cenario.criarTurma(escola, outroProfessor.profissionalId, '1º ano B', ANO);
    letras = await cenario.criarConteudo(escola, 'Letras');
    numeros = await cenario.criarConteudo(escola, 'Números');
    cookies.professor = await cenario.entrar(professor.email);
    cookies.outro = await cenario.entrar(outroProfessor.email);
    cookies.cuidador = await cenario.entrar(cuidador.email);
  });

  afterAll(() => cenario.encerrar());

  it('visitante recebe 401, e usuário sem o perfil Professor recebe 403 em todas as rotas', async () => {
    const id = await cenario.criarConteudoTurma(
      escola,
      turma,
      letras,
      diasDeHoje(0),
      diasDeHoje(6),
    );
    for (const [metodo, rota] of [
      ['get', '/api/conteudos-turma'],
      ['get', '/api/conteudos-turma/opcoes'],
      ['get', `/api/conteudos-turma/${id}`],
      ['post', '/api/conteudos-turma'],
      ['put', `/api/conteudos-turma/${id}`],
      ['delete', `/api/conteudos-turma/${id}`],
    ] as const) {
      await cenario.http[metodo](rota).expect(401);
      await cenario.http[metodo](rota).set('Cookie', cookies.cuidador).expect(403);
    }
  });

  it('o professor não vê, não altera e não exclui conteúdo de turma de outro professor (404)', async () => {
    const id = await cenario.criarConteudoTurma(
      escola,
      turmaDoOutro,
      letras,
      diasDeHoje(0),
      diasDeHoje(6),
    );
    await cenario.http
      .get(`/api/conteudos-turma/${id}`)
      .set('Cookie', cookies.professor)
      .expect(404);
    await cenario.http
      .put(`/api/conteudos-turma/${id}`)
      .set('Cookie', cookies.professor)
      .send({ turmaId: turma, conteudoId: letras, dataInicio: diasDeHoje(0) })
      .expect(404);
    await cenario.http
      .delete(`/api/conteudos-turma/${id}`)
      .set('Cookie', cookies.professor)
      .expect(404);
  });

  it('POST cria o conteúdo, e GET o lista com a situação calculada', async () => {
    const { body } = await cenario.http
      .post('/api/conteudos-turma')
      .set('Cookie', cookies.professor)
      .send({
        turmaId: turma,
        conteudoId: numeros,
        descricao: 'Contagem até 10',
        dataInicio: diasDeHoje(0),
      })
      .expect(201);
    const detalhe = await cenario.http
      .get(`/api/conteudos-turma/${body.id}`)
      .set('Cookie', cookies.professor)
      .expect(200);
    expect(detalhe.body).toMatchObject({
      conteudo: 'Números',
      dataInicio: diasDeHoje(0),
      dataTermino: diasDeHoje(6),
      situacao: 'EM_ANDAMENTO',
    });
  });

  it('a situação é Previsto, Em andamento ou Encerrado conforme a data de hoje, inclusive nos dias de início e de término', async () => {
    const casos: [string, string, string][] = [
      [diasDeHoje(1), diasDeHoje(5), 'PREVISTO'],
      [diasDeHoje(0), diasDeHoje(3), 'EM_ANDAMENTO'],
      [diasDeHoje(-3), diasDeHoje(0), 'EM_ANDAMENTO'],
      [diasDeHoje(-7), diasDeHoje(-1), 'ENCERRADO'],
    ];
    for (const [inicio, termino, situacao] of casos) {
      // O ano letivo da turma pode não conter as datas na virada do ano: grava direto.
      const id = await cenario.criarConteudoTurma(escola, turma, letras, inicio, termino);
      const { body } = await cenario.http
        .get(`/api/conteudos-turma/${id}`)
        .set('Cookie', cookies.professor)
        .expect(200);
      expect(body.situacao).toBe(situacao);
    }
  });

  it('POST com início fora do ano letivo responde 400 com a mensagem do documento', async () => {
    const resposta = await cenario.http
      .post('/api/conteudos-turma')
      .set('Cookie', cookies.professor)
      .send({ turmaId: turma, conteudoId: letras, dataInicio: `${ANO + 1}-02-10` })
      .expect(400);
    expect(resposta.body.message).toBe('A data de início deve estar dentro do ano letivo da turma');
  });

  it('GET filtra por turma, conteúdo e situação', async () => {
    const outraEscola = await cenario.criarEscola();
    const prof = await cenario.criarProfissional(outraEscola, ['PROFESSOR']);
    const t1 = await cenario.criarTurma(outraEscola, prof.profissionalId, 'T1', ANO);
    const t2 = await cenario.criarTurma(outraEscola, prof.profissionalId, 'T2', ANO);
    const c1 = await cenario.criarConteudo(outraEscola, 'Letras');
    const c2 = await cenario.criarConteudo(outraEscola, 'Sílabas');
    await cenario.criarConteudoTurma(outraEscola, t1, c1, diasDeHoje(0), diasDeHoje(6));
    await cenario.criarConteudoTurma(outraEscola, t2, c2, diasDeHoje(-10), diasDeHoje(-4));
    const cookie = await cenario.entrar(prof.email);
    const total = async (consulta: string) =>
      (await cenario.http.get(`/api/conteudos-turma?${consulta}`).set('Cookie', cookie).expect(200))
        .body.total;
    expect(await total('')).toBe(2);
    expect(await total(`turmaId=${t1}`)).toBe(1);
    expect(await total(`conteudoId=${c2}`)).toBe(1);
    expect(await total('situacao=ENCERRADO')).toBe(1);
    expect(await total('situacao=PREVISTO')).toBe(0);
  });

  it('DELETE de conteúdo sem realização responde 204 e deixa os vínculos associados com conteudo_turma_id nulo', async () => {
    const id = await cenario.criarConteudoTurma(
      escola,
      turma,
      letras,
      diasDeHoje(0),
      diasDeHoje(6),
    );
    const crianca = await cenario.criarCrianca(escola, turma, 'Lucas Silva', []);
    const { atividadeId } = await cenario.criarAtividade(escola, cuidador.profissionalId, letras);
    const vinculo = await cenario.vincularAtividade(
      escola,
      crianca,
      atividadeId,
      cuidador.profissionalId,
      id,
    );
    await cenario.http
      .delete(`/api/conteudos-turma/${id}`)
      .set('Cookie', cookies.professor)
      .expect(204);
    const { rows } = await cenario.admin.query<{ conteudo_turma_id: number | null }>(
      'SELECT conteudo_turma_id FROM vinculo_atividade WHERE id = $1',
      [vinculo],
    );
    expect(rows[0].conteudo_turma_id).toBeNull();
  });

  it('DELETE de conteúdo com atividade realizada responde 409 com a mensagem do documento', async () => {
    const id = await cenario.criarConteudoTurma(
      escola,
      turma,
      letras,
      diasDeHoje(0),
      diasDeHoje(6),
    );
    const crianca = await cenario.criarCrianca(escola, turma, 'Mia Souza', []);
    const responsavel = await cenario.criarResponsavel(escola);
    await cenario.vincularResponsavel(crianca, responsavel.responsavelId);
    const { atividadeId } = await cenario.criarAtividade(
      escola,
      cuidador.profissionalId,
      letras,
      'Feita',
    );
    await cenario.vincularAtividade(escola, crianca, atividadeId, cuidador.profissionalId, id);
    await cenario.criarRealizacao(escola, crianca, atividadeId, responsavel.responsavelId);
    const resposta = await cenario.http
      .delete(`/api/conteudos-turma/${id}`)
      .set('Cookie', cookies.professor)
      .expect(409);
    expect(resposta.body.message).toBe(
      'Este conteúdo já possui atividades realizadas e não pode ser excluído. Você pode alterar a data de término',
    );
  });
});
