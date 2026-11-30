import { Module } from '@nestjs/common';
import { TurmasModule } from '../turmas/turmas.module';
import { UsuariosModule } from '../usuarios/usuarios.module';
import { CriancaController } from './crianca.controller';
import { CriancaRepositorio } from './crianca.repositorio';
import { CriancaService } from './crianca.service';
import { TypeOrmCriancaRepositorio } from './typeorm-crianca.repositorio';
import { VISIBILIDADES_DE_CRIANCAS } from './visibilidade';
import { VisibilidadeCuidador } from './visibilidade/visibilidade-cuidador';
import { VisibilidadeGestor } from './visibilidade/visibilidade-gestor';
import { VisibilidadeProfessor } from './visibilidade/visibilidade-professor';
import { VisibilidadeResponsavel } from './visibilidade/visibilidade-responsavel';

@Module({
  imports: [UsuariosModule, TurmasModule],
  controllers: [CriancaController],
  providers: [
    { provide: CriancaRepositorio, useClass: TypeOrmCriancaRepositorio },
    CriancaService,
    // As quatro regras de visibilidade entram nos services como uma lista.
    VisibilidadeGestor,
    VisibilidadeProfessor,
    VisibilidadeCuidador,
    VisibilidadeResponsavel,
    {
      provide: VISIBILIDADES_DE_CRIANCAS,
      useFactory: (...visibilidades: unknown[]) => visibilidades,
      inject: [
        VisibilidadeGestor,
        VisibilidadeProfessor,
        VisibilidadeCuidador,
        VisibilidadeResponsavel,
      ],
    },
  ],
  exports: [CriancaRepositorio, VISIBILIDADES_DE_CRIANCAS],
})
export class CriancasModule {}
