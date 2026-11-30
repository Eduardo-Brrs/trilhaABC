import { Controller, Get, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { Client } from 'pg';
import request from 'supertest';
import { AppModule } from '../../src/app.module';
import { Perfis } from '../../src/auth/decorators/perfis.decorator';
import { configurarApp } from '../../src/configurar-app';
import { conectar } from '../banco/ajudantes';

// Rota só do teste, para conferir o PerfisGuard e a trava da senha provisória.
@Controller('teste-gestor')
class RotaDeTesteController {
  @Perfis('GESTOR')
  @Get()
  ok(): { ok: true } {
    return { ok: true };
  }
}

const SENHA = 'senha123';
const PREFIXO = 'e2e-auth';

// Spec 0003: rotas de /api/auth contra o banco de teste. Os dados são criados
// com a conta admin e apagados no fim.
describe('Autenticação (rotas)', () => {
  let app: INestApplication;
  let admin: Client;
  const ids = { escolas: [] as number[], usuarios: [] as number[] };

  async function criarEscola(inep: string, status: 'ATIVA' | 'DESATIVADA'): Promise<number> {
    const { rows } = await admin.query<{ id: number }>(
      `INSERT INTO escola (codigo_inep, nome, email, telefone, cep, logradouro, sem_numero,
                           bairro, uf, municipio, status)
       VALUES ($1, 'Escola E2E', 'e2e@escola.br', '(82) 3000-0000', '57000-000', 'Rua A', true,
               'Centro', 'AL', 'Maceió', $2) RETURNING id`,
      [inep, status],
    );
    ids.escolas.push(rows[0].id);
    return rows[0].id;
  }

  async function criarProfissional(
    escolaId: number,
    apelido: string,
    perfil: 'GESTOR' | 'PROFESSOR',
    deveTrocarSenha = false,
  ): Promise<{ id: number; email: string }> {
    const email = `${PREFIXO}-${apelido}@escola.br`;
    const { rows } = await admin.query<{ id: number }>(
      `INSERT INTO usuario (escola_id, nome, email, telefone, senha_hash, deve_trocar_senha, status)
       VALUES ($1, 'Pessoa Teste', $2, '(82) 99999-0000', crypt($3, gen_salt('bf', 10)), $4, 'ATIVO')
       RETURNING id`,
      [escolaId, email, SENHA, deveTrocarSenha],
    );
    const usuarioId = rows[0].id;
    ids.usuarios.push(usuarioId);
    const cpf = String(10_000_000_000 + usuarioId * 7919).slice(0, 11);
    const profissional = await admin.query<{ id: number }>(
      `INSERT INTO profissional (usuario_id, escola_id, cpf) VALUES ($1, $2, $3) RETURNING id`,
      [usuarioId, escolaId, cpf],
    );
    await admin.query(`INSERT INTO profissional_perfil (profissional_id, perfil) VALUES ($1, $2)`, [
      profissional.rows[0].id,
      perfil,
    ]);
    return { id: usuarioId, email };
  }

  async function entrar(email: string, senha = SENHA): Promise<string> {
    const resposta = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email, senha })
      .expect(200);
    const cookie = (resposta.headers['set-cookie'] as unknown as string[])[0];
    return cookie.split(';')[0];
  }

  async function ultimaSessao(usuarioId: number): Promise<number> {
    const { rows } = await admin.query<{ id: number }>(
      'SELECT id FROM sessao WHERE usuario_id = $1 ORDER BY id DESC LIMIT 1',
      [usuarioId],
    );
    return rows[0].id;
  }

  let escolaA: number;
  let gestor: { id: number; email: string };
  let professor: { id: number; email: string };

  beforeAll(async () => {
    admin = await conectar('admin');
    escolaA = await criarEscola('91000001', 'ATIVA');
    gestor = await criarProfissional(escolaA, 'gestor', 'GESTOR');
    professor = await criarProfissional(escolaA, 'professor', 'PROFESSOR');

    const modulo = await Test.createTestingModule({
      imports: [AppModule],
      controllers: [RotaDeTesteController],
    }).compile();
    app = modulo.createNestApplication();
    configurarApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
    await admin.query('DELETE FROM sessao WHERE usuario_id = ANY($1)', [ids.usuarios]);
    await admin.query(
      `DELETE FROM profissional_perfil WHERE profissional_id IN
         (SELECT id FROM profissional WHERE usuario_id = ANY($1))`,
      [ids.usuarios],
    );
    await admin.query('DELETE FROM profissional WHERE usuario_id = ANY($1)', [ids.usuarios]);
    await admin.query('DELETE FROM usuario WHERE id = ANY($1)', [ids.usuarios]);
    await admin.query('DELETE FROM escola WHERE id = ANY($1)', [ids.escolas]);
    await admin.end();
  });

  describe('POST /api/auth/login', () => {
    it('certo responde 200 com o cookie httpOnly e SameSite=Strict', async () => {
      const resposta = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email: gestor.email, senha: SENHA })
        .expect(200);
      expect(resposta.body).toEqual({
        nome: 'Pessoa Teste',
        perfis: ['GESTOR'],
        deveTrocarSenha: false,
      });
      const cookie = (resposta.headers['set-cookie'] as unknown as string[])[0];
      expect(cookie).toMatch(/^sessao=/);
      expect(cookie).toMatch(/HttpOnly/);
      expect(cookie).toMatch(/SameSite=Strict/);
      expect(cookie).not.toMatch(/Max-Age/);
    });

    it('responde 401 com "E-mail ou senha incorretos"', async () => {
      const resposta = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email: gestor.email, senha: 'errada123' })
        .expect(401);
      expect(resposta.body.message).toBe('E-mail ou senha incorretos');
      await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email: 'ninguem@escola.br', senha: SENHA })
        .expect(401);
    });

    it('responde 403 com a mensagem de bloqueio após 5 erros', async () => {
      const alvo = await criarProfissional(escolaA, 'bloqueio', 'GESTOR');
      for (let i = 0; i < 4; i++) {
        await request(app.getHttpServer())
          .post('/api/auth/login')
          .send({ email: alvo.email, senha: 'errada123' })
          .expect(401);
      }
      const resposta = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email: alvo.email, senha: 'errada123' })
        .expect(403);
      expect(resposta.body.message).toBe(
        'Acesso bloqueado temporariamente por excesso de tentativas. Tente novamente em 15 minutos',
      );
      await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email: alvo.email, senha: SENHA })
        .expect(403);
    });

    it('responde 403 com as mensagens de usuário e de escola desativados', async () => {
      const desativado = await criarProfissional(escolaA, 'desativado', 'GESTOR');
      await admin.query(`UPDATE usuario SET status = 'DESATIVADO' WHERE id = $1`, [desativado.id]);
      const r1 = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email: desativado.email, senha: SENHA })
        .expect(403);
      expect(r1.body.message).toBe('Seu acesso está desativado. Procure a gestão da escola');

      const escolaB = await criarEscola('91000002', 'DESATIVADA');
      const deEscolaB = await criarProfissional(escolaB, 'escola-b', 'GESTOR');
      const r2 = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email: deEscolaB.email, senha: SENHA })
        .expect(403);
      expect(r2.body.message).toBe(
        'O acesso desta escola está desativado. Procure a gestão da escola',
      );
    });

    it('com campo vazio ou e-mail fora do formato responde 400', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email: '', senha: SENHA })
        .expect(400);
      await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email: 'sem-arroba', senha: SENHA })
        .expect(400);
      await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email: gestor.email })
        .expect(400);
    });

    it('aceita o e-mail com maiúsculas e espaços nas pontas', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email: `  ${gestor.email.toUpperCase()}  `, senha: SENHA })
        .expect(200);
    });
  });

  describe('sessão', () => {
    it('GET /api/auth/eu responde 401 sem cookie (visitante) e 200 com o próprio usuário (dono)', async () => {
      await request(app.getHttpServer()).get('/api/auth/eu').expect(401);
      const cookie = await entrar(gestor.email);
      const resposta = await request(app.getHttpServer())
        .get('/api/auth/eu')
        .set('Cookie', cookie)
        .expect(200);
      expect(resposta.body.perfis).toEqual(['GESTOR']);
    });

    it('depois do logout, o mesmo cookie responde 401', async () => {
      const cookie = await entrar(gestor.email);
      await request(app.getHttpServer()).post('/api/auth/logout').set('Cookie', cookie).expect(204);
      await request(app.getHttpServer()).get('/api/auth/eu').set('Cookie', cookie).expect(401);
    });

    it('uma sessão sem uso há mais de 30 minutos responde 401', async () => {
      const cookie = await entrar(gestor.email);
      const sessaoId = await ultimaSessao(gestor.id);
      await admin.query(
        `UPDATE sessao SET ultimo_uso_em = now() - interval '31 minutes' WHERE id = $1`,
        [sessaoId],
      );
      await request(app.getHttpServer()).get('/api/auth/eu').set('Cookie', cookie).expect(401);
    });

    it('desativar o usuário ou a escola no banco faz a sessão aberta responder 401', async () => {
      const usuario = await criarProfissional(escolaA, 'desativar-depois', 'GESTOR');
      const cookieUsuario = await entrar(usuario.email);
      await admin.query(`UPDATE usuario SET status = 'DESATIVADO' WHERE id = $1`, [usuario.id]);
      await request(app.getHttpServer())
        .get('/api/auth/eu')
        .set('Cookie', cookieUsuario)
        .expect(401);

      const escolaC = await criarEscola('91000003', 'ATIVA');
      const deEscolaC = await criarProfissional(escolaC, 'escola-c', 'GESTOR');
      const cookieEscola = await entrar(deEscolaC.email);
      await admin.query(`UPDATE escola SET status = 'DESATIVADA' WHERE id = $1`, [escolaC]);
      await request(app.getHttpServer())
        .get('/api/auth/eu')
        .set('Cookie', cookieEscola)
        .expect(401);
    });
  });

  describe('senha provisória', () => {
    it('com senha provisória, rota sem @LiberadoNaTrocaDeSenha responde 403, e /eu, /logout e /trocar-senha-inicial funcionam', async () => {
      const provisorio = await criarProfissional(escolaA, 'provisorio', 'GESTOR', true);
      const cookie = await entrar(provisorio.email);
      await request(app.getHttpServer()).get('/api/teste-gestor').set('Cookie', cookie).expect(403);
      const eu = await request(app.getHttpServer())
        .get('/api/auth/eu')
        .set('Cookie', cookie)
        .expect(200);
      expect(eu.body.deveTrocarSenha).toBe(true);
      await request(app.getHttpServer())
        .post('/api/auth/trocar-senha-inicial')
        .set('Cookie', cookie)
        .send({ novaSenha: 'nova1234', confirmacao: 'nova1234' })
        .expect(204);
      await request(app.getHttpServer()).post('/api/auth/logout').set('Cookie', cookie).expect(204);
    });

    it('POST /api/auth/trocar-senha-inicial responde 204 e encerra a outra sessão, mantendo a atual; valida formato e confirmação', async () => {
      const provisorio = await criarProfissional(escolaA, 'troca', 'GESTOR', true);
      const outra = await entrar(provisorio.email);
      const atual = await entrar(provisorio.email);

      await request(app.getHttpServer())
        .post('/api/auth/trocar-senha-inicial')
        .set('Cookie', atual)
        .send({ novaSenha: 'curta1', confirmacao: 'curta1' })
        .expect(400);
      const diferente = await request(app.getHttpServer())
        .post('/api/auth/trocar-senha-inicial')
        .set('Cookie', atual)
        .send({ novaSenha: 'nova1234', confirmacao: 'outra123' })
        .expect(400);
      expect(diferente.body.message).toBe('Campo preenchido incorretamente');

      await request(app.getHttpServer())
        .post('/api/auth/trocar-senha-inicial')
        .set('Cookie', atual)
        .send({ novaSenha: 'nova1234', confirmacao: 'nova1234' })
        .expect(204);
      await request(app.getHttpServer()).get('/api/auth/eu').set('Cookie', outra).expect(401);
      await request(app.getHttpServer()).get('/api/teste-gestor').set('Cookie', atual).expect(200);
      await entrar(provisorio.email, 'nova1234');
    });
  });

  it('uma rota com @Perfis("GESTOR") responde 403 para outro perfil e 200 para o gestor', async () => {
    const deProfessor = await entrar(professor.email);
    await request(app.getHttpServer())
      .get('/api/teste-gestor')
      .set('Cookie', deProfessor)
      .expect(403);
    const deGestor = await entrar(gestor.email);
    await request(app.getHttpServer()).get('/api/teste-gestor').set('Cookie', deGestor).expect(200);
  });
});
