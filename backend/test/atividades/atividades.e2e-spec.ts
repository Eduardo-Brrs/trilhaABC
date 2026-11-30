import { anoAtualEmBrasilia } from '../../src/compartilhado/datas';
import { Cenario, type Pessoa } from '../api/cenario';

// Spec 0008: rotas de /api/atividades contra o banco de teste.
describe('Atividades (rotas)', () => {
  const cenario = new Cenario('e2e-ativ');
  const ANO = anoAtualEmBrasilia();
  let escola: number;
  let cuidador: Pessoa;
  let outroCuidador: Pessoa;
  let professor: Pessoa;
  let letras: number;
  let silabas: number;
  let crianca: number;
  const cookies: Record<string, string> = {};

  const nova = (extra: Record<string, unknown> = {}) => ({
    titulo: 'Sílabas com B',
    conteudoId: letras,
    formato: 'QUESTOES',
    enunciado: 'Escolha a figura que começa com B',
    questoes: [
      {
        pergunta: 'Qual começa com B?',
        alternativas: [
          { texto: 'Bola', correta: true },
          { texto: 'Casa', correta: false },
        ],
      },
      {
        pergunta: 'E qual começa com C?',
        alternativas: [
          { texto: 'Dado', correta: false },
          { texto: 'Cama', correta: true },
        ],
      },
    ],
    duracaoMinutos: 10,
    visibilidade: 'GERAL',
    ...extra,
  });

  beforeAll(async () => {
    await cenario.iniciar();
    escola = await cenario.criarEscola();
    cuidador = await cenario.criarProfissional(escola, ['CUIDADOR'], 'Ana Lima');
    outroCuidador = await cenario.criarProfissional(escola, ['CUIDADOR'], 'Bia Rocha');
    professor = await cenario.criarProfissional(escola, ['PROFESSOR'], 'Paulo Reis');
    letras = await cenario.criarConteudo(escola, 'Letras');
    silabas = await cenario.criarConteudo(escola, 'Sílabas');
    await cenario.criarConteudo(escola, 'Desativado', 'DESATIVADA');
    const turma = await cenario.criarTurma(escola, professor.profissionalId, 'Pré II A', ANO);
    crianca = await cenario.criarCrianca(escola, turma, 'Lucas Silva', [cuidador.profissionalId]);
    cookies.cuidador = await cenario.entrar(cuidador.email);
    cookies.outro = await cenario.entrar(outroCuidador.email);
    cookies.professor = await cenario.entrar(professor.email);
  });

  afterAll(() => cenario.encerrar());

  it('visitante recebe 401, e usuário sem o perfil Cuidador/pedagogo recebe 403 em todas as rotas', async () => {
    const { atividadeId } = await cenario.criarAtividade(escola, cuidador.profissionalId, letras);
    for (const [metodo, rota] of [
      ['get', '/api/atividades'],
      ['get', '/api/atividades/opcoes'],
      ['get', `/api/atividades/${atividadeId}`],
      ['post', '/api/atividades'],
      ['put', `/api/atividades/${atividadeId}`],
    ] as const) {
      await cenario.http[metodo](rota).expect(401);
      await cenario.http[metodo](rota).set('Cookie', cookies.professor).expect(403);
    }
  });

  it('POST cria uma atividade de cada formato, e GET /:id devolve as questões e alternativas em ordem', async () => {
    const formatos = [
      nova(),
      nova({ titulo: 'Leitura', formato: 'TEXTO', texto: 'A bola é azul.' }),
      nova({ titulo: 'Roda', formato: 'DINAMICA', texto: 'Façam uma roda.' }),
      nova({ titulo: 'Vídeo das letras', formato: 'VIDEO', linkVideo: 'https://exemplo.com/v' }),
    ];
    const ids: number[] = [];
    for (const dados of formatos) {
      const { body } = await cenario.http
        .post('/api/atividades')
        .set('Cookie', cookies.cuidador)
        .send(dados)
        .expect(201);
      ids.push(body.id);
    }
    const { body } = await cenario.http
      .get(`/api/atividades/${ids[0]}`)
      .set('Cookie', cookies.cuidador)
      .expect(200);
    expect(body.questoes.map((q: { pergunta: string }) => q.pergunta)).toEqual([
      'Qual começa com B?',
      'E qual começa com C?',
    ]);
    expect(
      body.questoes[1].alternativas.map((a: { texto: string; correta: boolean }) => [
        a.texto,
        a.correta,
      ]),
    ).toEqual([
      ['Dado', false],
      ['Cama', true],
    ]);
    expect(body).toMatchObject({ realizada: false, podeEditar: true, texto: null });
    // Texto: as questões enviadas são descartadas pelo formato.
    const texto = await cenario.http
      .get(`/api/atividades/${ids[1]}`)
      .set('Cookie', cookies.cuidador)
      .expect(200);
    expect(texto.body).toMatchObject({ questoes: [], linkVideo: null });
  });

  it('POST de Questões com alternativas repetidas, sem correta ou com link http:// em Vídeo responde 400 com a mensagem do documento', async () => {
    const casos: [Record<string, unknown>, string][] = [
      [
        {
          questoes: [
            {
              pergunta: 'Qual?',
              alternativas: [
                { texto: 'Bola', correta: true },
                { texto: 'bóla', correta: false },
              ],
            },
          ],
        },
        'As alternativas de uma questão não podem ser iguais',
      ],
      [
        {
          questoes: [
            {
              pergunta: 'Qual?',
              alternativas: [
                { texto: 'Bola', correta: false },
                { texto: 'Casa', correta: false },
              ],
            },
          ],
        },
        'Selecione a resposta correta de cada questão',
      ],
      [
        { formato: 'VIDEO', linkVideo: 'http://exemplo.com/v' },
        'Informe um link válido, iniciando com https://',
      ],
    ];
    for (const [extra, mensagem] of casos) {
      const resposta = await cenario.http
        .post('/api/atividades')
        .set('Cookie', cookies.cuidador)
        .send(nova(extra))
        .expect(400);
      expect(resposta.body.message).toBe(mensagem);
    }
  });

  it('GET lista 20 por página, só ativas por padrão, pesquisa título sem diferenciar acentos e filtra por conteúdo e formato', async () => {
    const escolaLista = await cenario.criarEscola();
    const autor = await cenario.criarProfissional(escolaLista, ['CUIDADOR']);
    const conteudo = await cenario.criarConteudo(escolaLista, 'Letras');
    const outroConteudo = await cenario.criarConteudo(escolaLista, 'Números');
    for (let i = 0; i < 20; i++) {
      await cenario.criarAtividade(escolaLista, autor.profissionalId, conteudo, `Atividade ${i}`);
    }
    await cenario.criarAtividade(
      escolaLista,
      autor.profissionalId,
      outroConteudo,
      'Números até dez',
    );
    const { atividadeId } = await cenario.criarAtividade(
      escolaLista,
      autor.profissionalId,
      conteudo,
      'Parada',
    );
    await cenario.admin.query(`UPDATE atividade SET status = 'DESATIVADA' WHERE id = $1`, [
      atividadeId,
    ]);
    const cookie = await cenario.entrar(autor.email);

    const pagina1 = await cenario.http.get('/api/atividades').set('Cookie', cookie).expect(200);
    expect(pagina1.body.itens).toHaveLength(20);
    expect(pagina1.body.total).toBe(21);
    const semAcento = await cenario.http
      .get('/api/atividades?titulo=numeros')
      .set('Cookie', cookie)
      .expect(200);
    expect(semAcento.body.itens.map((a: { titulo: string }) => a.titulo)).toEqual([
      'Números até dez',
    ]);
    const porConteudo = await cenario.http
      .get(`/api/atividades?conteudoId=${outroConteudo}`)
      .set('Cookie', cookie)
      .expect(200);
    expect(porConteudo.body.total).toBe(1);
    const porFormato = await cenario.http
      .get('/api/atividades?formato=VIDEO')
      .set('Cookie', cookie)
      .expect(200);
    expect(porFormato.body.itens).toEqual([]);
  });

  it('uma atividade exclusiva aparece para o cuidador da criança e para o autor, e não aparece para outro cuidador (404 no GET /:id)', async () => {
    const autorDeFora = await cenario.criarProfissional(escola, ['CUIDADOR'], 'Caio Autor');
    // Autor não é cuidador da criança: a exclusiva é criada direto no banco.
    const { atividadeId } = await cenario.criarAtividade(
      escola,
      autorDeFora.profissionalId,
      letras,
      'Exclusiva do Lucas',
      crianca,
    );
    const cookieAutor = await cenario.entrar(autorDeFora.email);
    await cenario.http.get(`/api/atividades/${atividadeId}`).set('Cookie', cookieAutor).expect(200);
    await cenario.http
      .get(`/api/atividades/${atividadeId}`)
      .set('Cookie', cookies.cuidador)
      .expect(200);
    await cenario.http
      .get(`/api/atividades/${atividadeId}`)
      .set('Cookie', cookies.outro)
      .expect(404);
    const lista = await cenario.http
      .get('/api/atividades?titulo=exclusiva')
      .set('Cookie', cookies.outro)
      .expect(200);
    expect(lista.body.itens).toEqual([]);
  });

  it('PUT por outro cuidador responde 403', async () => {
    const { body } = await cenario.http
      .post('/api/atividades')
      .set('Cookie', cookies.cuidador)
      .send(nova({ titulo: 'Da Ana' }))
      .expect(201);
    const atual = await cenario.http
      .get(`/api/atividades/${body.id}`)
      .set('Cookie', cookies.outro)
      .expect(200);
    expect(atual.body.podeEditar).toBe(false);
    await cenario.http
      .put(`/api/atividades/${body.id}`)
      .set('Cookie', cookies.outro)
      .send({ ...nova({ titulo: 'Mudei' }), status: 'ATIVA' })
      .expect(403);
  });

  it('PUT mudando as questões de uma atividade com realização responde 400', async () => {
    const responsavel = await cenario.criarResponsavel(escola);
    await cenario.vincularResponsavel(crianca, responsavel.responsavelId);
    const { atividadeId } = await cenario.criarAtividade(
      escola,
      cuidador.profissionalId,
      letras,
      'Já feita',
    );
    await cenario.vincularAtividade(escola, crianca, atividadeId, cuidador.profissionalId);
    await cenario.criarRealizacao(escola, crianca, atividadeId, responsavel.responsavelId);
    const { body } = await cenario.http
      .get(`/api/atividades/${atividadeId}`)
      .set('Cookie', cookies.cuidador)
      .expect(200);
    expect(body.realizada).toBe(true);
    const dados = {
      titulo: body.titulo,
      conteudoId: body.conteudoId,
      formato: body.formato,
      enunciado: body.enunciado,
      duracaoMinutos: body.duracaoMinutos,
      visibilidade: body.visibilidade,
      status: 'ATIVA',
      questoes: body.questoes.map(
        (q: { id: number; pergunta: string; alternativas: Record<string, unknown>[] }) => ({
          id: q.id,
          pergunta: q.pergunta,
          alternativas: q.alternativas.map(({ id, texto, correta }) => ({ id, texto, correta })),
        }),
      ),
    };
    await cenario.http
      .put(`/api/atividades/${atividadeId}`)
      .set('Cookie', cookies.cuidador)
      .send({ ...dados, questoes: [{ ...dados.questoes[0], pergunta: 'Outra pergunta?' }] })
      .expect(400);
    // O título continua editável.
    await cenario.http
      .put(`/api/atividades/${atividadeId}`)
      .set('Cookie', cookies.cuidador)
      .send({ ...dados, titulo: 'Já feita (revisada)' })
      .expect(200);
  });

  it('GET /opcoes traz os conteúdos ativos e só as crianças ativas vinculadas ao cuidador', async () => {
    const { body } = await cenario.http
      .get('/api/atividades/opcoes')
      .set('Cookie', cookies.cuidador)
      .expect(200);
    expect(body.conteudos.map((c: { nome: string }) => c.nome)).toEqual(['Letras', 'Sílabas']);
    expect(body.criancas.map((c: { nome: string }) => c.nome)).toEqual(['Lucas Silva']);
    const doOutro = await cenario.http
      .get('/api/atividades/opcoes')
      .set('Cookie', cookies.outro)
      .expect(200);
    expect(doOutro.body.criancas).toEqual([]);
    expect(silabas).toBeGreaterThan(0);
  });
});
