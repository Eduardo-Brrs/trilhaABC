import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Sessao } from './sessao.entity';
import { SessaoRepositorio } from './sessao.repositorio';
import { TypeOrmSessaoRepositorio } from './typeorm-sessao.repositorio';

// Sessões em módulo próprio: o login (AuthModule) e os cadastros que
// desativam usuários (RF-02 e RF-04) usam o mesmo repositório, sem que um
// módulo dependa do outro em círculo.
@Module({
  imports: [TypeOrmModule.forFeature([Sessao])],
  providers: [{ provide: SessaoRepositorio, useClass: TypeOrmSessaoRepositorio }],
  exports: [SessaoRepositorio],
})
export class SessoesModule {}
