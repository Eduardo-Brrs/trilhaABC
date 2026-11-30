import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module';
import { configurarApp } from '../src/configurar-app';

// Spec 0001: o backend conecta ao PostgreSQL com a conta trilha_app e
// responde sob o prefixo /api.
describe('Conexão da API com o banco', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const modulo = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = modulo.createNestApplication();
    configurarApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('conecta com a conta trilha_app', async () => {
    const resultado: { usuario: string }[] = await app
      .get(DataSource)
      .query('SELECT current_user AS usuario');
    expect(resultado[0].usuario).toBe('trilha_app');
  });

  it('responde 404 para uma rota inexistente sob /api', async () => {
    await request(app.getHttpServer()).get('/api/rota-inexistente').expect(404);
  });
});
