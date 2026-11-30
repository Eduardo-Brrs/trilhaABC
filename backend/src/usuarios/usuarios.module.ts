import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SessoesModule } from '../auth/sessoes.module';
import { SegurancaModule } from '../compartilhado/seguranca/seguranca.module';
import { DesativacaoPadrao } from './regras-de-desativacao/desativacao-padrao';
import { DesativacaoPorAlteracaoDeGuarda } from './regras-de-desativacao/desativacao-por-alteracao-de-guarda';
import { REGRAS_DE_DESATIVACAO } from './regras-de-desativacao';
import { ResponsavelController } from './responsavel.controller';
import { ResponsavelRepositorio } from './responsavel.repositorio';
import { ResponsavelService } from './responsavel.service';
import { TypeOrmResponsavelRepositorio } from './typeorm-responsavel.repositorio';
import { ProfissionalController } from './profissional.controller';
import { ProfissionalRepositorio } from './profissional.repositorio';
import { ProfissionalService } from './profissional.service';
import { ProfissionalPerfil } from './profissional-perfil.entity';
import { Profissional } from './profissional.entity';
import { REGRAS_DE_PERFIL } from './regras-de-perfil';
import { RegraCuidador } from './regras-de-perfil/regra-cuidador';
import { RegraGestor } from './regras-de-perfil/regra-gestor';
import { RegraProfessor } from './regras-de-perfil/regra-professor';
import { Responsavel } from './responsavel.entity';
import { TypeOrmProfissionalRepositorio } from './typeorm-profissional.repositorio';
import { TypeOrmUsuarioRepositorio } from './typeorm-usuario.repositorio';
import { Usuario } from './usuario.entity';
import { UsuarioRepositorio } from './usuario.repositorio';

@Module({
  imports: [
    TypeOrmModule.forFeature([Usuario, Profissional, ProfissionalPerfil, Responsavel]),
    SessoesModule,
    SegurancaModule,
  ],
  controllers: [ProfissionalController, ResponsavelController],
  providers: [
    // Quem pede o contrato recebe a implementação TypeORM (ADR 0010).
    { provide: UsuarioRepositorio, useClass: TypeOrmUsuarioRepositorio },
    { provide: ProfissionalRepositorio, useClass: TypeOrmProfissionalRepositorio },
    ProfissionalService,
    // As três regras entram no service como uma lista de RegraDePerfil, na
    // ordem em que as pendências são pedidas: turmas antes de crianças.
    RegraGestor,
    RegraProfessor,
    RegraCuidador,
    {
      provide: REGRAS_DE_PERFIL,
      useFactory: (gestor: RegraGestor, professor: RegraProfessor, cuidador: RegraCuidador) => [
        gestor,
        professor,
        cuidador,
      ],
      inject: [RegraGestor, RegraProfessor, RegraCuidador],
    },
    // Cadastro de responsável (Spec 0006), com as regras de desativação.
    { provide: ResponsavelRepositorio, useClass: TypeOrmResponsavelRepositorio },
    ResponsavelService,
    DesativacaoPadrao,
    DesativacaoPorAlteracaoDeGuarda,
    {
      provide: REGRAS_DE_DESATIVACAO,
      useFactory: (padrao: DesativacaoPadrao, guarda: DesativacaoPorAlteracaoDeGuarda) => [
        padrao,
        guarda,
      ],
      inject: [DesativacaoPadrao, DesativacaoPorAlteracaoDeGuarda],
    },
  ],
  exports: [UsuarioRepositorio, ProfissionalRepositorio, ResponsavelRepositorio],
})
export class UsuariosModule {}
