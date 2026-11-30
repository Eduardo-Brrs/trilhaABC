import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ProfissionalPerfil } from './profissional-perfil.entity';
import { Profissional } from './profissional.entity';
import { Responsavel } from './responsavel.entity';
import { TypeOrmUsuarioRepositorio } from './typeorm-usuario.repositorio';
import { Usuario } from './usuario.entity';
import { UsuarioRepositorio } from './usuario.repositorio';

@Module({
  imports: [TypeOrmModule.forFeature([Usuario, Profissional, ProfissionalPerfil, Responsavel])],
  // Quem pede o contrato UsuarioRepositorio recebe a implementação TypeORM.
  providers: [{ provide: UsuarioRepositorio, useClass: TypeOrmUsuarioRepositorio }],
  exports: [UsuarioRepositorio],
})
export class UsuariosModule {}
