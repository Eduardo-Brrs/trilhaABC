import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { join } from 'node:path';
import { AtividadesModule } from './atividades/atividades.module';
import { AuthModule } from './auth/auth.module';
import { ConteudosModule } from './conteudos/conteudos.module';
import { CriancasModule } from './criancas/criancas.module';
import { TurmasModule } from './turmas/turmas.module';
import { urlBancoApp } from './compartilhado/config/ambiente';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      useFactory: () => ({
        type: 'postgres',
        url: urlBancoApp(),
        // O esquema é criado e alterado apenas por migrations (ADR 0003).
        synchronize: false,
        migrationsRun: false,
        entities: [
          join(__dirname, '**', '*.entity.{ts,js}'),
          join(__dirname, '**', '*.view-entity.{ts,js}'),
        ],
      }),
    }),
    AuthModule,
    TurmasModule,
    CriancasModule,
    AtividadesModule,
    ConteudosModule,
  ],
})
export class AppModule {}
