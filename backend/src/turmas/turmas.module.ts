import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsuariosModule } from '../usuarios/usuarios.module';
import { Turma } from './turma.entity';
import { TurmaController } from './turma.controller';
import { TurmaRepositorio } from './turma.repositorio';
import { TurmaService } from './turma.service';
import { TypeOrmTurmaRepositorio } from './typeorm-turma.repositorio';

@Module({
  imports: [TypeOrmModule.forFeature([Turma]), UsuariosModule],
  controllers: [TurmaController],
  providers: [TurmaService, { provide: TurmaRepositorio, useClass: TypeOrmTurmaRepositorio }],
  exports: [TurmaRepositorio],
})
export class TurmasModule {}
