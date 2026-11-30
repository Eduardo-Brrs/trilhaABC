import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { jwtSecret } from '../compartilhado/config/ambiente';
import { SegurancaModule } from '../compartilhado/seguranca/seguranca.module';
import { EscolasModule } from '../escolas/escolas.module';
import { UsuariosModule } from '../usuarios/usuarios.module';
import { AutenticacaoController } from './autenticacao.controller';
import { AutenticacaoService } from './autenticacao.service';
import { PerfisGuard } from './guards/perfis.guard';
import { SessaoGuard } from './guards/sessao.guard';
import { SessoesModule } from './sessoes.module';

@Module({
  imports: [
    // O JWT não tem expiração própria: quem controla o tempo é a sessão no
    // banco (ADR 0007).
    JwtModule.registerAsync({ useFactory: () => ({ secret: jwtSecret() }) }),
    UsuariosModule,
    EscolasModule,
    SessoesModule,
    SegurancaModule,
  ],
  controllers: [AutenticacaoController],
  providers: [
    AutenticacaoService,
    // Guards globais, nesta ordem: sessão e depois perfis (ADR 0011).
    { provide: APP_GUARD, useClass: SessaoGuard },
    { provide: APP_GUARD, useClass: PerfisGuard },
  ],
})
export class AuthModule {}
