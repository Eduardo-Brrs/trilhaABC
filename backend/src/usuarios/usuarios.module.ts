import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SessoesModule } from '../auth/sessoes.module';
import { SegurancaModule } from '../compartilhado/seguranca/seguranca.module';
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
  controllers: [ProfissionalController],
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
  ],
  exports: [UsuarioRepositorio, ProfissionalRepositorio],
})
export class UsuariosModule {}
