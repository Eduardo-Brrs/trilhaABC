import { anoAtualEmBrasilia } from '../../src/compartilhado/datas';
import { Cenario, SENHA, type Pessoa } from '../api/cenario';

// Spec 0004: rotas de /api/profissionais contra o banco de teste.
describe('Profissionais (rotas)', () => {
  const cenario = new Cenario('e2e-prof');
  const ANO = anoAtualEmBrasilia();
  let escola: number;
  let outraEscola: number;
  let gestor: Pessoa;
  let professor: Pessoa;
  let cookieGestor: string;
  let cookieProfessor: string;

  const novo = (extra: Record<string, unknown> = {}) => ({
    nome: 'Ana Lima',
    cpf: '529.982.247-25',
    email: 'e2e-prof-ana@escola.br',
    telefone: '(82) 98765-4321',
    perfis: ['CUIDADOR'],
    senhaProvisoria: 'provi123',
    ...extra,
  });

  async function dadosAtuais(id: number): Promise<Record<string, unknown>> {
    const { body } = await cenario.http
      .get(`/api/profissionais/${id}`)
      .set('Cookie', cookieGestor)
      .expect(200);
    const { nome, cpf, email, telefone, perfis, status } = body as Record<string, unknown>;
    return { nome, cpf, email, telefone, perfis, status };
  }

  beforeAll(async () => {
    await cenario.iniciar();
    escola = await cenario.criarEscola();
    outraEscola = await cenario.criarEscola();
    gestor = await cenario.criarProfissional(escola, ['GESTOR'], 'Rosa Melo');
    professor = await cenario.criarProfissional(escola, ['PROFESSOR'], 'Paulo Reis');
    cookieGestor = await cenario.entrar(gestor.email);
    cookieProfessor = await cenario.entrar(professor.email);
  });

  afterAll(() => cenario.encerrar());

  it('visitante recebe 401, e usuário sem o perfil Gestor recebe 403 em todas as rotas', async () => {
    const rotas: [string, string][] = [
      ['get', '/api/profissionais'],
      ['get', '/api/profissionais/opcoes?perfil=PROFESSOR'],
      ['get', `/api/profissionais/${gestor.profissionalId}`],
      ['post', '/api/profissionais'],
      ['put', `/api/profissionais/${gestor.profissionalId}`],
    ];
    for (const [metodo, rota] of rotas) {
      const chamada = (cookie?: string) => {
        const req = (
          cenario.http as unknown as Record<
            string,
            (r: string) => ReturnType<typeof cenario.http.get>
          >
        )[metodo](rota);
        return cookie ? req.set('Cookie', cookie) : req;
      };
      await chamada().expect(401);
      await chamada(cookieProfessor).expect(403);
    }
  });

  it('o gestor não vê nem altera profissional de outra escola (404)', async () => {
    const deFora = await cenario.criarProfissional(outraEscola, ['PROFESSOR']);
    await cenario.http
      .get(`/api/profissionais/${deFora.profissionalId}`)
      .set('Cookie', cookieGestor)
      .expect(404);
    await cenario.http
      .put(`/api/profissionais/${deFora.profissionalId}`)
      .set('Cookie', cookieGestor)
      .send({
        nome: 'Ana Lima',
        cpf: '111.444.777-35',
        email: 'fora@escola.br',
        telefone: '(82) 98765-4321',
        perfis: ['PROFESSOR'],
        status: 'ATIVO',
      })
      .expect(404);
  });

  it('POST cria o profissional, que consegue entrar com a senha provisória e é obrigado a trocá-la', async () => {
    await cenario.http
      .post('/api/profissionais')
      .set('Cookie', cookieGestor)
      .send(novo())
      .expect(201);
    const login = await cenario.http
      .post('/api/auth/login')
      .send({ email: 'e2e-prof-ana@escola.br', senha: 'provi123' })
      .expect(200);
    expect(login.body.deveTrocarSenha).toBe(true);
  });

  it('POST com CPF repetido na escola ou e-mail repetido no sistema responde 409 com a mensagem; o mesmo CPF em outra escola é aceito', async () => {
    const cpfRepetido = await cenario.http
      .post('/api/profissionais')
      .set('Cookie', cookieGestor)
      .send(novo({ email: 'e2e-prof-outra@escola.br' }))
      .expect(409);
    expect(cpfRepetido.body.message).toBe('CPF já cadastrado nesta escola');

    const emailRepetido = await cenario.http
      .post('/api/profissionais')
      .set('Cookie', cookieGestor)
      .send(novo({ cpf: '111.444.777-35', email: professor.email }))
      .expect(409);
    expect(emailRepetido.body.message).toBe('E-mail já cadastrado');

    const gestorDeFora = await cenario.criarProfissional(outraEscola, ['GESTOR']);
    const cookieDeFora = await cenario.entrar(gestorDeFora.email);
    await cenario.http
      .post('/api/profissionais')
      .set('Cookie', cookieDeFora)
      .send(novo({ email: 'e2e-prof-ana-fora@escola.br' }))
      .expect(201);
  });

  it('POST com CPF, telefone, nome ou senha inválidos, ou sem perfil, responde 400', async () => {
    const invalidos = [
      { cpf: '529.982.247-24' },
      { telefone: '(20) 98765-4321' },
      { nome: 'Ana' },
      { senhaProvisoria: 'semnumero' },
      { perfis: [] },
    ];
    for (const extra of invalidos) {
      await cenario.http
        .post('/api/profissionais')
        .set('Cookie', cookieGestor)
        .send(novo({ cpf: '390.533.447-05', email: 'e2e-prof-x@escola.br', ...extra }))
        .expect(400);
    }
  });

  it('GET lista 20 por página, só ativos por padrão, e pesquisa o nome sem diferenciar acentos e o CPF com ou sem máscara', async () => {
    const escolaLista = await cenario.criarEscola();
    const gestorLista = await cenario.criarProfissional(escolaLista, ['GESTOR'], 'Gestora Lista');
    for (let i = 0; i < 21; i++) {
      await cenario.criarProfissional(escolaLista, ['PROFESSOR'], `Professor Numero ${i}`);
    }
    await cenario.criarProfissional(escolaLista, ['PROFESSOR'], 'José Inativo', 'DESATIVADO');
    const cookie = await cenario.entrar(gestorLista.email);

    const pagina1 = await cenario.http.get('/api/profissionais').set('Cookie', cookie).expect(200);
    expect(pagina1.body.itens).toHaveLength(20);
    expect(pagina1.body.total).toBe(22);
    const pagina2 = await cenario.http
      .get('/api/profissionais?pagina=2')
      .set('Cookie', cookie)
      .expect(200);
    expect(pagina2.body.itens).toHaveLength(2);

    const semAcento = await cenario.http
      .get('/api/profissionais?nome=jose&status=TODOS')
      .set('Cookie', cookie)
      .expect(200);
    expect(semAcento.body.itens.map((p: { nome: string }) => p.nome)).toEqual(['José Inativo']);

    const { rows } = await cenario.admin.query<{ cpf: string }>(
      'SELECT cpf FROM profissional WHERE usuario_id = $1',
      [gestorLista.usuarioId],
    );
    const cpf = rows[0].cpf;
    const mascarado = `${cpf.slice(0, 3)}.${cpf.slice(3, 6)}.${cpf.slice(6, 9)}-${cpf.slice(9)}`;
    for (const busca of [cpf, mascarado]) {
      const porCpf = await cenario.http
        .get(`/api/profissionais?cpf=${encodeURIComponent(busca)}`)
        .set('Cookie', cookie)
        .expect(200);
      expect(porCpf.body.itens.map((p: { nome: string }) => p.nome)).toEqual(['Gestora Lista']);
      expect(porCpf.body.itens[0].cpf).toMatch(/^\*\*\*\.\d{3}\.\d{3}-\*\*$/);
    }
  });

  it('PUT desativando um professor com turmas ativas responde 409 com as turmas; reenviado com as substituições, troca o professor das turmas e desativa', async () => {
    const alvo = await cenario.criarProfissional(escola, ['PROFESSOR'], 'Carlos Alvo');
    const substituto = await cenario.criarProfissional(escola, ['PROFESSOR'], 'Lia Substituta');
    const turma = await cenario.criarTurma(escola, alvo.profissionalId, 'Pré II A', ANO);
    const dados = { ...(await dadosAtuais(alvo.profissionalId)), status: 'DESATIVADO' };

    const pendente = await cenario.http
      .put(`/api/profissionais/${alvo.profissionalId}`)
      .set('Cookie', cookieGestor)
      .send(dados)
      .expect(409);
    expect(pendente.body.turmas).toEqual([{ id: turma, nome: 'Pré II A' }]);
    expect(pendente.body.message).toContain('Pré II A');

    await cenario.http
      .put(`/api/profissionais/${alvo.profissionalId}`)
      .set('Cookie', cookieGestor)
      .send({
        ...dados,
        substituicoes: { turmas: [{ turmaId: turma, professorId: substituto.profissionalId }] },
      })
      .expect(200);
    const { rows } = await cenario.admin.query<{ professor_id: number }>(
      'SELECT professor_id FROM turma WHERE id = $1',
      [turma],
    );
    expect(rows[0].professor_id).toBe(substituto.profissionalId);
    expect((await dadosAtuais(alvo.profissionalId)).status).toBe('DESATIVADO');
  });

  it('PUT retirando o perfil Cuidador/pedagogo responde 409 com as crianças sem outro cuidador; reenviado com as substituições, troca os vínculos', async () => {
    const alvo = await cenario.criarProfissional(escola, ['CUIDADOR', 'PROFESSOR'], 'Bia Alvo');
    const outro = await cenario.criarProfissional(escola, ['CUIDADOR'], 'Davi Outro');
    const novoCuidador = await cenario.criarProfissional(escola, ['CUIDADOR'], 'Eva Nova');
    const turma = await cenario.criarTurma(escola, professor.profissionalId, 'Turma Criancas', ANO);
    const sozinha = await cenario.criarCrianca(escola, turma, 'Lucas Silva', [alvo.profissionalId]);
    await cenario.criarCrianca(escola, turma, 'Mia Souza', [
      alvo.profissionalId,
      outro.profissionalId,
    ]);
    const dados = { ...(await dadosAtuais(alvo.profissionalId)), perfis: ['PROFESSOR'] };

    const pendente = await cenario.http
      .put(`/api/profissionais/${alvo.profissionalId}`)
      .set('Cookie', cookieGestor)
      .send(dados)
      .expect(409);
    expect(pendente.body.criancas).toEqual([{ id: sozinha, nome: 'Lucas Silva' }]);

    await cenario.http
      .put(`/api/profissionais/${alvo.profissionalId}`)
      .set('Cookie', cookieGestor)
      .send({
        ...dados,
        substituicoes: {
          criancas: [{ criancaId: sozinha, cuidadorId: novoCuidador.profissionalId }],
        },
      })
      .expect(200);
    const { rows } = await cenario.admin.query<{ profissional_id: number }>(
      'SELECT profissional_id FROM crianca_cuidador WHERE crianca_id = $1',
      [sozinha],
    );
    expect(rows.map((r) => r.profissional_id)).toEqual([novoCuidador.profissionalId]);
  });

  it('uma falha no meio da alteração com substituições não grava nada (transação)', async () => {
    const alvo = await cenario.criarProfissional(escola, ['PROFESSOR'], 'Gil Alvo');
    const substituto = await cenario.criarProfissional(escola, ['PROFESSOR'], 'Ivo Substituto');
    const turma = await cenario.criarTurma(escola, alvo.profissionalId, 'Turma Falha', ANO);
    // Uma trigger temporária faz a troca de professor da turma falhar.
    await cenario.admin.query(`
      CREATE FUNCTION fn_teste_falha() RETURNS trigger LANGUAGE plpgsql AS
        $$ BEGIN RAISE EXCEPTION 'falha simulada'; END $$;
      CREATE TRIGGER trg_teste_falha BEFORE UPDATE ON turma FOR EACH ROW
        WHEN (OLD.id = ${turma}) EXECUTE FUNCTION fn_teste_falha();`);
    try {
      await cenario.http
        .put(`/api/profissionais/${alvo.profissionalId}`)
        .set('Cookie', cookieGestor)
        .send({
          ...(await dadosAtuais(alvo.profissionalId)),
          nome: 'Gil Alterado',
          status: 'DESATIVADO',
          substituicoes: { turmas: [{ turmaId: turma, professorId: substituto.profissionalId }] },
        })
        .expect(500);
    } finally {
      await cenario.admin.query(
        'DROP TRIGGER trg_teste_falha ON turma; DROP FUNCTION fn_teste_falha();',
      );
    }
    const atual = await dadosAtuais(alvo.profissionalId);
    expect(atual.nome).toBe('Gil Alvo');
    expect(atual.status).toBe('ATIVO');
  });

  it('depois de desativado, a sessão aberta do profissional responde 401', async () => {
    const alvo = await cenario.criarProfissional(escola, ['CUIDADOR'], 'Nina Alvo');
    const cookieAlvo = await cenario.entrar(alvo.email);
    await cenario.http
      .put(`/api/profissionais/${alvo.profissionalId}`)
      .set('Cookie', cookieGestor)
      .send({ ...(await dadosAtuais(alvo.profissionalId)), status: 'DESATIVADO' })
      .expect(200);
    await cenario.http.get('/api/auth/eu').set('Cookie', cookieAlvo).expect(401);
  });

  it('PUT com nova senha provisória encerra as sessões do profissional, e o próximo login exige a troca', async () => {
    const alvo = await cenario.criarProfissional(escola, ['CUIDADOR'], 'Olga Alvo');
    const cookieAlvo = await cenario.entrar(alvo.email);
    await cenario.http
      .put(`/api/profissionais/${alvo.profissionalId}`)
      .set('Cookie', cookieGestor)
      .send({ ...(await dadosAtuais(alvo.profissionalId)), novaSenhaProvisoria: 'outra123' })
      .expect(200);
    await cenario.http.get('/api/auth/eu').set('Cookie', cookieAlvo).expect(401);
    await cenario.http
      .post('/api/auth/login')
      .send({ email: alvo.email, senha: SENHA })
      .expect(401);
    const login = await cenario.http
      .post('/api/auth/login')
      .send({ email: alvo.email, senha: 'outra123' })
      .expect(200);
    expect(login.body.deveTrocarSenha).toBe(true);
  });

  it('o gestor não desativa o próprio cadastro (403 com a mensagem)', async () => {
    const resposta = await cenario.http
      .put(`/api/profissionais/${gestor.profissionalId}`)
      .set('Cookie', cookieGestor)
      .send({ ...(await dadosAtuais(gestor.profissionalId)), status: 'DESATIVADO' })
      .expect(403);
    expect(resposta.body.message).toBe(
      'Você não pode desativar o próprio cadastro nem retirar de si o perfil Gestor',
    );
  });

  it('GET /opcoes?perfil=PROFESSOR lista só profissionais ativos com o perfil Professor da escola', async () => {
    const escolaOpcoes = await cenario.criarEscola();
    const gestorOpcoes = await cenario.criarProfissional(escolaOpcoes, ['GESTOR'], 'Gestor Opcoes');
    await cenario.criarProfissional(escolaOpcoes, ['PROFESSOR'], 'Ativo Professor');
    await cenario.criarProfissional(escolaOpcoes, ['PROFESSOR'], 'Inativo Professor', 'DESATIVADO');
    await cenario.criarProfissional(escolaOpcoes, ['CUIDADOR'], 'Outro Perfil');
    const cookie = await cenario.entrar(gestorOpcoes.email);
    const resposta = await cenario.http
      .get('/api/profissionais/opcoes?perfil=PROFESSOR')
      .set('Cookie', cookie)
      .expect(200);
    expect(resposta.body.map((p: { nome: string }) => p.nome)).toEqual(['Ativo Professor']);
  });
});
