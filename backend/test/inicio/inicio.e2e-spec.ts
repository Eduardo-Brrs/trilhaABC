import { anoAtualEmBrasilia, hojeEmBrasilia } from '../../src/compartilhado/datas';
import type { Quadro } from '../../src/inicio/tipos';
import { Cenario, type Pessoa } from '../api/cenario';

function diasDeHoje(dias: number): string {
  const [a, m, d] = hojeEmBrasilia().split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, d + dias)).toISOString().slice(0, 10);
}

function textos(quadros: Quadro[], perfil: string): string[] {
  return quadros.find((q) => q.perfil === perfil)!.avisos.map((a) => a.texto);
}

// Spec 0013: rota /api/inicio contra o banco de teste.
describe('Início (rotas)', () => {
  const cenario = new Cenario('e2e-inicio');
  const ANO = anoAtualEmBrasilia();
  let gestor: Pessoa;
  let professor: Pessoa;
  let cuidador: Pessoa;
  let responsavel: { responsavelId: number; usuarioId: number; email: string };
  const cookies: Record<string, string> = {};

  beforeAll(async () => {
    await cenario.iniciar();
    const escola = await cenario.criarEscola();
    gestor = await cenario.criarProfissional(escola, ['GESTOR'], 'Rosa Melo');
    professor = await cenario.criarProfissional(escola, ['PROFESSOR'], 'Paulo Reis');
    cuidador = await cenario.criarProfissional(escola, ['CUIDADOR'], 'Ana Lima');
    const novato = await cenario.criarProfissional(escola, ['PROFESSOR'], 'Novo Professor');
    await cenario.admin.query(`UPDATE usuario SET deve_trocar_senha = true WHERE id = $1`, [
      novato.usuarioId,
    ]);
    const turmaA = await cenario.criarTurma(escola, professor.profissionalId, 'Pré II A', ANO);
    await cenario.criarTurma(escola, professor.profissionalId, 'Pré II B', ANO);
    const letras = await cenario.criarConteudo(escola, 'Letras');
    const numeros = await cenario.criarConteudo(escola, 'Números');
    await cenario.criarConteudoTurma(escola, turmaA, letras, diasDeHoje(-2), diasDeHoje(4));
    const encerrado = await cenario.criarConteudoTurma(
      escola,
      turmaA,
      numeros,
      diasDeHoje(-20),
      diasDeHoje(-14),
    );
    responsavel = await cenario.criarResponsavel(escola, 'Maria Silva');
    const lucas = await cenario.criarCrianca(escola, turmaA, 'Lucas Silva', [
      cuidador.profissionalId,
    ]);
    await cenario.vincularResponsavel(lucas, responsavel.responsavelId);
    await cenario.criarCrianca(escola, turmaA, 'Mia Souza', [cuidador.profissionalId]);
    const atividade = await cenario.criarAtividade(escola, cuidador.profissionalId, numeros);
    const outra = await cenario.criarAtividade(escola, cuidador.profissionalId, letras, 'Vogais');
    await cenario.vincularAtividade(
      escola,
      lucas,
      atividade.atividadeId,
      cuidador.profissionalId,
      encerrado,
    );
    await cenario.vincularAtividade(escola, lucas, outra.atividadeId, cuidador.profissionalId);

    // Outra escola, com pendências que não podem entrar nas contagens.
    const outraEscola = await cenario.criarEscola();
    const outroProf = await cenario.criarProfissional(outraEscola, ['PROFESSOR']);
    await cenario.admin.query(`UPDATE usuario SET deve_trocar_senha = true WHERE id = $1`, [
      outroProf.usuarioId,
    ]);
    const turmaDeFora = await cenario.criarTurma(
      outraEscola,
      outroProf.profissionalId,
      'Pré I',
      ANO,
    );
    await cenario.criarCrianca(outraEscola, turmaDeFora, 'Zeca Lima', []);

    cookies.gestor = await cenario.entrar(gestor.email);
    cookies.professor = await cenario.entrar(professor.email);
    cookies.cuidador = await cenario.entrar(cuidador.email);
    cookies.responsavel = await cenario.entrar(responsavel.email);
  });

  afterAll(() => cenario.encerrar());

  it('visitante recebe 401', async () => {
    await cenario.http.get('/api/inicio').expect(401);
  });

  it('o gestor vê as pendências da sua escola, sem as de outra', async () => {
    const { body } = await cenario.http
      .get('/api/inicio')
      .set('Cookie', cookies.gestor)
      .expect(200);
    expect(body).toHaveLength(1);
    expect(textos(body, 'GESTOR')).toEqual([
      '1 usuário(s) com primeiro acesso pendente',
      '1 criança(s) sem atividades vinculadas',
      '1 turma(s) sem conteúdo em andamento',
    ]);
  });

  it('o professor vê as suas turmas e os conteúdos em andamento', async () => {
    const { body } = await cenario.http
      .get('/api/inicio')
      .set('Cookie', cookies.professor)
      .expect(200);
    expect(textos(body, 'PROFESSOR')).toEqual([
      'Suas turmas: Pré II A, Pré II B',
      'Conteúdos em andamento: Letras',
    ]);
  });

  it('o cuidador vê as crianças vinculadas, as sem atividades e as com assuntos pendentes', async () => {
    const { body } = await cenario.http
      .get('/api/inicio')
      .set('Cookie', cookies.cuidador)
      .expect(200);
    expect(textos(body, 'CUIDADOR')).toEqual([
      'Crianças vinculadas: 2',
      'Sem atividades a realizar: Mia Souza',
      'Com assuntos pendentes: Lucas Silva (1)',
    ]);
  });

  it('o responsável vê as atividades a realizar e os assuntos pendentes de cada criança', async () => {
    const { body } = await cenario.http
      .get('/api/inicio')
      .set('Cookie', cookies.responsavel)
      .expect(200);
    expect(textos(body, 'RESPONSAVEL')).toEqual([
      'Lucas Silva: 2 atividade(s) a realizar',
      'Lucas Silva: você tem 1 assunto(s) pendente(s) de semanas anteriores',
    ]);
  });
});
