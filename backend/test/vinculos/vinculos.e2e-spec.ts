import { anoAtualEmBrasilia, hojeEmBrasilia } from '../../src/compartilhado/datas';
import { Cenario, type Pessoa } from '../api/cenario';

function diasDeHoje(dias: number): string {
  const [a, m, d] = hojeEmBrasilia().split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, d + dias)).toISOString().slice(0, 10);
}

// Spec 0010: rotas de /api/vinculos contra o banco de teste.
describe('Vínculos (rotas)', () => {
  const cenario = new Cenario('e2e-vinc');
  const ANO = anoAtualEmBrasilia();
  let escola: number;
  let cuidador: Pessoa;
  let outroCuidador: Pessoa;
  let professor: Pessoa;
  let turma: number;
  let letras: number;
  let lucas: number;
  let mia: number;
  const cookies: Record<string, string> = {};

  beforeAll(async () => {
    await cenario.iniciar();
    escola = await cenario.criarEscola();
    cuidador = await cenario.criarProfissional(escola, ['CUIDADOR'], 'Ana Lima');
    outroCuidador = await cenario.criarProfissional(escola, ['CUIDADOR'], 'Bia Rocha');
    professor = await cenario.criarProfissional(escola, ['PROFESSOR'], 'Paulo Reis');
    turma = await cenario.criarTurma(escola, professor.profissionalId, 'Pré II A', ANO);
    letras = await cenario.criarConteudo(escola, 'Letras');
    lucas = await cenario.criarCrianca(escola, turma, 'Lucas Silva', [cuidador.profissionalId]);
    mia = await cenario.criarCrianca(escola, turma, 'Mia Souza', [outroCuidador.profissionalId]);
    cookies.cuidador = await cenario.entrar(cuidador.email);
    cookies.outro = await cenario.entrar(outroCuidador.email);
    cookies.professor = await cenario.entrar(professor.email);
  });

  afterAll(() => cenario.encerrar());

  it('visitante recebe 401, e usuário sem o perfil Cuidador/pedagogo recebe 403 em todas as rotas', async () => {
    for (const [metodo, rota] of [
      ['get', '/api/vinculos/criancas'],
      ['get', `/api/vinculos/criancas/${lucas}`],
      ['post', `/api/vinculos/criancas/${lucas}`],
      ['delete', '/api/vinculos/1'],
    ] as const) {
      await cenario.http[metodo](rota).expect(401);
      await cenario.http[metodo](rota).set('Cookie', cookies.professor).expect(403);
    }
  });

  it('GET /criancas traz só as crianças ativas vinculadas ao cuidador', async () => {
    const desativada = await cenario.criarCrianca(escola, turma, 'Eva Lopes', [
      cuidador.profissionalId,
    ]);
    await cenario.admin.query(
      `UPDATE crianca SET status = 'DESATIVADO', motivo_desativacao = 'OUTRO' WHERE id = $1`,
      [desativada],
    );
    const { body } = await cenario.http
      .get('/api/vinculos/criancas')
      .set('Cookie', cookies.cuidador)
      .expect(200);
    expect(body.map((c: { nome: string }) => c.nome)).toEqual(['Lucas Silva']);
  });

  it('GET /criancas/:id traz no catálogo as gerais e as exclusivas da criança, sem as já vinculadas, e nos conteúdos só os Previstos e Em andamento', async () => {
    const geral = await cenario.criarAtividade(escola, cuidador.profissionalId, letras, 'Geral');
    const doLucas = await cenario.criarAtividade(
      escola,
      cuidador.profissionalId,
      letras,
      'Exclusiva do Lucas',
      lucas,
    );
    await cenario.criarAtividade(
      escola,
      outroCuidador.profissionalId,
      letras,
      'Exclusiva da Mia',
      mia,
    );
    const vinculada = await cenario.criarAtividade(
      escola,
      cuidador.profissionalId,
      letras,
      'Vinculada',
    );
    await cenario.vincularAtividade(escola, lucas, vinculada.atividadeId, cuidador.profissionalId);
    await cenario.criarConteudoTurma(escola, turma, letras, diasDeHoje(1), diasDeHoje(7));
    await cenario.criarConteudoTurma(escola, turma, letras, diasDeHoje(0), diasDeHoje(6));
    await cenario.criarConteudoTurma(escola, turma, letras, diasDeHoje(-10), diasDeHoje(-4));

    const { body } = await cenario.http
      .get(`/api/vinculos/criancas/${lucas}`)
      .set('Cookie', cookies.cuidador)
      .expect(200);
    const titulos = body.catalogo.map((a: { titulo: string }) => a.titulo);
    expect(titulos).toEqual(expect.arrayContaining(['Geral', 'Exclusiva do Lucas']));
    expect(titulos).not.toContain('Exclusiva da Mia');
    expect(titulos).not.toContain('Vinculada');
    expect(body.vinculos.map((v: { atividade: string }) => v.atividade)).toEqual(['Vinculada']);
    expect(body.conteudos).toHaveLength(2);
    expect(geral.atividadeId + doLucas.atividadeId).toBeGreaterThan(0);
  });

  it('POST vincula várias atividades, associadas ao conteúdo escolhido', async () => {
    const a = await cenario.criarAtividade(escola, cuidador.profissionalId, letras, 'Primeira');
    const b = await cenario.criarAtividade(escola, cuidador.profissionalId, letras, 'Segunda');
    const conteudo = await cenario.criarConteudoTurma(
      escola,
      turma,
      letras,
      diasDeHoje(0),
      diasDeHoje(6),
    );
    await cenario.http
      .post(`/api/vinculos/criancas/${lucas}`)
      .set('Cookie', cookies.cuidador)
      .send({ atividades: [a.atividadeId, b.atividadeId], conteudoTurmaId: conteudo })
      .expect(201);
    const { rows } = await cenario.admin.query<{ conteudo_turma_id: number }>(
      'SELECT conteudo_turma_id FROM vinculo_atividade WHERE crianca_id = $1 AND atividade_id = ANY($2)',
      [lucas, [a.atividadeId, b.atividadeId]],
    );
    expect(rows.map((r) => r.conteudo_turma_id)).toEqual([conteudo, conteudo]);
  });

  it('POST sem atividades responde 400 com "Selecione ao menos uma atividade"', async () => {
    const resposta = await cenario.http
      .post(`/api/vinculos/criancas/${lucas}`)
      .set('Cookie', cookies.cuidador)
      .send({ atividades: [] })
      .expect(400);
    expect(resposta.body.message).toEqual(['Selecione ao menos uma atividade']);
  });

  it('DELETE de vínculo não realizado responde 204; de vínculo realizado, 409 com a mensagem', async () => {
    const livre = await cenario.criarAtividade(escola, cuidador.profissionalId, letras, 'Livre');
    const vinculoLivre = await cenario.vincularAtividade(
      escola,
      lucas,
      livre.atividadeId,
      cuidador.profissionalId,
    );
    await cenario.http
      .delete(`/api/vinculos/${vinculoLivre}`)
      .set('Cookie', cookies.cuidador)
      .expect(204);

    const responsavel = await cenario.criarResponsavel(escola);
    await cenario.vincularResponsavel(lucas, responsavel.responsavelId);
    const feita = await cenario.criarAtividade(escola, cuidador.profissionalId, letras, 'Feita');
    const vinculoFeito = await cenario.vincularAtividade(
      escola,
      lucas,
      feita.atividadeId,
      cuidador.profissionalId,
    );
    await cenario.criarRealizacao(escola, lucas, feita.atividadeId, responsavel.responsavelId);
    const resposta = await cenario.http
      .delete(`/api/vinculos/${vinculoFeito}`)
      .set('Cookie', cookies.cuidador)
      .expect(409);
    expect(resposta.body.message).toBe('Esta atividade já foi realizada e não pode ser removida');
  });

  it('o cuidador não remove vínculo de criança que não é vinculada a ele (404)', async () => {
    const atividade = await cenario.criarAtividade(
      escola,
      outroCuidador.profissionalId,
      letras,
      'Da Mia',
    );
    const vinculo = await cenario.vincularAtividade(
      escola,
      mia,
      atividade.atividadeId,
      outroCuidador.profissionalId,
    );
    await cenario.http
      .delete(`/api/vinculos/${vinculo}`)
      .set('Cookie', cookies.cuidador)
      .expect(404);
  });
});
