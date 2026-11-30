import { anoAtualEmBrasilia } from '../../src/compartilhado/datas';
import { Cenario, type Pessoa } from '../api/cenario';

// Spec 0006: rotas de /api/responsaveis contra o banco de teste.
describe('Responsáveis (rotas)', () => {
  const cenario = new Cenario('e2e-resp');
  const ANO = anoAtualEmBrasilia();
  let escola: number;
  let gestor: Pessoa;
  let professor: Pessoa;
  let cuidador: Pessoa;
  let turma: number;
  let cookieGestor: string;
  let cookieProfessor: string;

  const novo = (extra: Record<string, unknown> = {}) => ({
    nome: 'Maria Silva',
    cpf: '529.982.247-25',
    parentesco: 'MAE',
    email: 'e2e-resp-maria@escola.br',
    telefone: '(82) 98765-4321',
    senhaProvisoria: 'provi123',
    ...extra,
  });

  async function dadosAtuais(id: number): Promise<Record<string, unknown>> {
    const { body } = await cenario.http
      .get(`/api/responsaveis/${id}`)
      .set('Cookie', cookieGestor)
      .expect(200);
    const { nome, cpf, parentesco, email, telefone, status } = body as Record<string, unknown>;
    return { nome, cpf, parentesco, email, telefone, status };
  }

  beforeAll(async () => {
    await cenario.iniciar();
    escola = await cenario.criarEscola();
    gestor = await cenario.criarProfissional(escola, ['GESTOR'], 'Rosa Melo');
    professor = await cenario.criarProfissional(escola, ['PROFESSOR'], 'Paulo Reis');
    cuidador = await cenario.criarProfissional(escola, ['CUIDADOR'], 'Ana Lima');
    turma = await cenario.criarTurma(escola, professor.profissionalId, 'Pré II A', ANO);
    cookieGestor = await cenario.entrar(gestor.email);
    cookieProfessor = await cenario.entrar(professor.email);
  });

  afterAll(() => cenario.encerrar());

  it('visitante recebe 401, e usuário sem o perfil Gestor recebe 403 em todas as rotas', async () => {
    const alvo = await cenario.criarResponsavel(escola, 'Acesso Teste');
    await cenario.http.get('/api/responsaveis').expect(401);
    await cenario.http.get('/api/responsaveis').set('Cookie', cookieProfessor).expect(403);
    await cenario.http.get('/api/responsaveis/opcoes').set('Cookie', cookieProfessor).expect(403);
    await cenario.http
      .get(`/api/responsaveis/${alvo.responsavelId}`)
      .set('Cookie', cookieProfessor)
      .expect(403);
    await cenario.http
      .post('/api/responsaveis')
      .set('Cookie', cookieProfessor)
      .send(novo())
      .expect(403);
    await cenario.http
      .put(`/api/responsaveis/${alvo.responsavelId}`)
      .set('Cookie', cookieProfessor)
      .send({})
      .expect(403);
  });

  it('o gestor não vê nem altera responsável de outra escola (404)', async () => {
    const outraEscola = await cenario.criarEscola();
    const deFora = await cenario.criarResponsavel(outraEscola);
    await cenario.http
      .get(`/api/responsaveis/${deFora.responsavelId}`)
      .set('Cookie', cookieGestor)
      .expect(404);
    await cenario.http
      .put(`/api/responsaveis/${deFora.responsavelId}`)
      .set('Cookie', cookieGestor)
      .send({
        nome: 'Maria Silva',
        cpf: '111.444.777-35',
        parentesco: 'MAE',
        email: 'fora@escola.br',
        telefone: '(82) 98765-4321',
        status: 'ATIVO',
      })
      .expect(404);
  });

  it('POST cria o responsável, que consegue entrar com a senha provisória e é obrigado a trocá-la', async () => {
    await cenario.http
      .post('/api/responsaveis')
      .set('Cookie', cookieGestor)
      .send(novo())
      .expect(201);
    const login = await cenario.http
      .post('/api/auth/login')
      .send({ email: 'e2e-resp-maria@escola.br', senha: 'provi123' })
      .expect(200);
    expect(login.body).toMatchObject({ perfis: ['RESPONSAVEL'], deveTrocarSenha: true });
  });

  it('POST com CPF repetido na escola ou e-mail repetido no sistema (inclusive de um profissional) responde 409 com a mensagem', async () => {
    const cpf = await cenario.http
      .post('/api/responsaveis')
      .set('Cookie', cookieGestor)
      .send(novo({ email: 'e2e-resp-outra@escola.br' }))
      .expect(409);
    expect(cpf.body.message).toBe('CPF já cadastrado nesta escola');
    const email = await cenario.http
      .post('/api/responsaveis')
      .set('Cookie', cookieGestor)
      .send(novo({ cpf: '111.444.777-35', email: professor.email }))
      .expect(409);
    expect(email.body.message).toBe('E-mail já cadastrado');
  });

  it('POST com CPF, telefone, nome, parentesco ou senha inválidos responde 400', async () => {
    for (const extra of [
      { cpf: '529.982.247-24' },
      { telefone: '(20) 98765-4321' },
      { nome: 'Maria' },
      { parentesco: 'AVO' },
      { senhaProvisoria: '12345678' },
    ]) {
      await cenario.http
        .post('/api/responsaveis')
        .set('Cookie', cookieGestor)
        .send(novo({ cpf: '390.533.447-05', email: 'e2e-resp-x@escola.br', ...extra }))
        .expect(400);
    }
  });

  it('GET lista 20 por página, só ativos por padrão, com as crianças vinculadas, e pesquisa nome e e-mail sem diferenciar acentos e o CPF com ou sem máscara', async () => {
    const escolaLista = await cenario.criarEscola();
    const gestorLista = await cenario.criarProfissional(escolaLista, ['GESTOR']);
    const professorLista = await cenario.criarProfissional(escolaLista, ['PROFESSOR']);
    const turmaLista = await cenario.criarTurma(
      escolaLista,
      professorLista.profissionalId,
      'T',
      ANO,
    );
    for (let i = 0; i < 20; i++)
      await cenario.criarResponsavel(escolaLista, `Responsavel Numero ${i}`);
    const joana = await cenario.criarResponsavel(escolaLista, 'Joana Conceição');
    const crianca = await cenario.criarCrianca(escolaLista, turmaLista, 'Lucas Silva', []);
    await cenario.vincularResponsavel(crianca, joana.responsavelId);
    await cenario.criarResponsavel(escolaLista, 'Inativa Teste', 'DESATIVADO');
    const cookie = await cenario.entrar(gestorLista.email);

    const pagina1 = await cenario.http.get('/api/responsaveis').set('Cookie', cookie).expect(200);
    expect(pagina1.body.itens).toHaveLength(20);
    expect(pagina1.body.total).toBe(21);

    const porNome = await cenario.http
      .get('/api/responsaveis?nome=conceicao')
      .set('Cookie', cookie)
      .expect(200);
    expect(porNome.body.itens).toEqual([
      expect.objectContaining({ nome: 'Joana Conceição', criancas: ['Lucas Silva'] }),
    ]);

    const porEmail = await cenario.http
      .get(`/api/responsaveis?email=${encodeURIComponent(joana.email.toUpperCase())}`)
      .set('Cookie', cookie)
      .expect(200);
    expect(porEmail.body.itens).toHaveLength(1);

    const { rows } = await cenario.admin.query<{ cpf: string }>(
      'SELECT cpf FROM responsavel WHERE id = $1',
      [joana.responsavelId],
    );
    const c = rows[0].cpf;
    for (const busca of [c, `${c.slice(0, 3)}.${c.slice(3, 6)}.${c.slice(6, 9)}-${c.slice(9)}`]) {
      const porCpf = await cenario.http
        .get(`/api/responsaveis?cpf=${encodeURIComponent(busca)}`)
        .set('Cookie', cookie)
        .expect(200);
      expect(porCpf.body.itens.map((r: { nome: string }) => r.nome)).toEqual(['Joana Conceição']);
    }
  });

  it('PUT desativando sem motivo responde 400', async () => {
    const alvo = await cenario.criarResponsavel(escola, 'Sem Motivo');
    await cenario.http
      .put(`/api/responsaveis/${alvo.responsavelId}`)
      .set('Cookie', cookieGestor)
      .send({ ...(await dadosAtuais(alvo.responsavelId)), status: 'DESATIVADO' })
      .expect(400);
  });

  it('PUT desativando o único responsável ativo de uma criança, com motivo Saída da escola, responde 409 com a mensagem', async () => {
    const alvo = await cenario.criarResponsavel(escola, 'Unico Responsavel');
    const crianca = await cenario.criarCrianca(escola, turma, 'Davi Souza', [
      cuidador.profissionalId,
    ]);
    await cenario.vincularResponsavel(crianca, alvo.responsavelId);
    const resposta = await cenario.http
      .put(`/api/responsaveis/${alvo.responsavelId}`)
      .set('Cookie', cookieGestor)
      .send({
        ...(await dadosAtuais(alvo.responsavelId)),
        status: 'DESATIVADO',
        motivoDesativacao: 'SAIDA_DA_ESCOLA',
      })
      .expect(409);
    expect(resposta.body.message).toBe(
      'A criança precisa ter ao menos um responsável ativo. Cadastre outro responsável antes de desativar ou informe o motivo Alteração de guarda',
    );
  });

  it('PUT com motivo Alteração de guarda responde 409 com a lista de crianças; reenviado com a confirmação, desativa o responsável e as crianças com o motivo "Sem responsável ativo", numa transação', async () => {
    const alvo = await cenario.criarResponsavel(escola, 'Guarda Alterada');
    const crianca = await cenario.criarCrianca(escola, turma, 'Mia Costa', [
      cuidador.profissionalId,
    ]);
    await cenario.vincularResponsavel(crianca, alvo.responsavelId);
    const dados = {
      ...(await dadosAtuais(alvo.responsavelId)),
      status: 'DESATIVADO',
      motivoDesativacao: 'ALTERACAO_DE_GUARDA',
    };
    const pendente = await cenario.http
      .put(`/api/responsaveis/${alvo.responsavelId}`)
      .set('Cookie', cookieGestor)
      .send(dados)
      .expect(409);
    expect(pendente.body.criancas).toEqual([{ id: crianca, nome: 'Mia Costa' }]);
    expect(pendente.body.message).toContain('Mia Costa');

    await cenario.http
      .put(`/api/responsaveis/${alvo.responsavelId}`)
      .set('Cookie', cookieGestor)
      .send({ ...dados, confirmarAlteracaoDeGuarda: true })
      .expect(200);
    const { rows } = await cenario.admin.query<{ status: string; motivo_desativacao: string }>(
      'SELECT status, motivo_desativacao FROM crianca WHERE id = $1',
      [crianca],
    );
    expect(rows[0]).toEqual({ status: 'DESATIVADO', motivo_desativacao: 'SEM_RESPONSAVEL_ATIVO' });
    expect((await dadosAtuais(alvo.responsavelId)).status).toBe('DESATIVADO');
  });

  it('depois de desativado, a sessão aberta do responsável responde 401', async () => {
    const alvo = await cenario.criarResponsavel(escola, 'Sessao Aberta');
    const cookieAlvo = await cenario.entrar(alvo.email);
    await cenario.http
      .put(`/api/responsaveis/${alvo.responsavelId}`)
      .set('Cookie', cookieGestor)
      .send({
        ...(await dadosAtuais(alvo.responsavelId)),
        status: 'DESATIVADO',
        motivoDesativacao: 'OUTRO',
      })
      .expect(200);
    await cenario.http.get('/api/auth/eu').set('Cookie', cookieAlvo).expect(401);
  });

  it('GET /opcoes lista só os responsáveis ativos da escola', async () => {
    const escolaOpcoes = await cenario.criarEscola();
    const gestorOpcoes = await cenario.criarProfissional(escolaOpcoes, ['GESTOR']);
    await cenario.criarResponsavel(escolaOpcoes, 'Ativa Opcao');
    await cenario.criarResponsavel(escolaOpcoes, 'Inativa Opcao', 'DESATIVADO');
    const cookie = await cenario.entrar(gestorOpcoes.email);
    const resposta = await cenario.http
      .get('/api/responsaveis/opcoes')
      .set('Cookie', cookie)
      .expect(200);
    expect(resposta.body.map((r: { nome: string }) => r.nome)).toEqual(['Ativa Opcao']);
  });
});
