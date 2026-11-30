import { Module } from '@nestjs/common';
import { CriancasModule } from '../criancas/criancas.module';
import { AcompanhamentoController } from './acompanhamento.controller';
import { AcompanhamentoRepositorio } from './acompanhamento.repositorio';
import { AcompanhamentoService } from './acompanhamento.service';
import { TypeOrmAcompanhamentoRepositorio } from './typeorm-acompanhamento.repositorio';

@Module({
  imports: [CriancasModule],
  controllers: [AcompanhamentoController],
  providers: [
    AcompanhamentoService,
    { provide: AcompanhamentoRepositorio, useClass: TypeOrmAcompanhamentoRepositorio },
  ],
})
export class AcompanhamentoModule {}
