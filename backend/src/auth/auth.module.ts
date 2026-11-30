import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { jwtSecret } from '../compartilhado/config/ambiente';
import { BcryptHashDeSenha } from '../compartilhado/seguranca/bcrypt-hash-de-senha';
import { HashDeSenha } from '../compartilhado/seguranca/hash-de-senha';
import { EscolasModule } from '../escolas/escolas.module';
import { UsuariosModule } from '../usuarios/usuarios.module';
import { AutenticacaoController } from './autenticacao.controller';
import { AutenticacaoService } from './autenticacao.service';
import { PerfisGuard } from './guards/perfis.guard';
import { SessaoGuard } from './guards/sessao.guard';
import { Sessao } from './sessao.entity';
import { SessaoRepositorio } from './sessao.repositorio';
import { TypeOrmSessaoRepositorio } from './typeorm-sessao.repositorio';

@Module({
  imports: [
    TypeOrmModule.forFeature([Sessao]),
    // O JWT não tem expiração própria: quem controla o tempo é a sessão no
    // banco (ADR 0007).
    JwtModule.registerAsync({ useFactory: () => ({ secret: jwtSecret() }) }),
    UsuariosModule,
    EscolasModule,
  ],
  controllers: [AutenticacaoController],
  providers: [
    AutenticacaoService,
    // Injeção de dependência: quem pede o contrato recebe a implementação.
    { provide: SessaoRepositorio, useClass: TypeOrmSessaoRepositorio },
    { provide: HashDeSenha, useClass: BcryptHashDeSenha },
    // Guards globais, nesta ordem: sessão e depois perfis (ADR 0011).
    { provide: APP_GUARD, useClass: SessaoGuard },
    { provide: APP_GUARD, useClass: PerfisGuard },
  ],
  exports: [SessaoRepositorio, HashDeSenha],
})
export class AuthModule {}
