import { Module } from '@nestjs/common';
import { AtividadeController } from './atividade.controller';
import { AtividadeRepositorio } from './atividade.repositorio';
import { AtividadeService } from './atividade.service';
import { FORMATOS_DE_ATIVIDADE } from './formatos';
import { FormatoDinamica } from './formatos/formato-dinamica';
import { FormatoQuestoes } from './formatos/formato-questoes';
import { FormatoTexto } from './formatos/formato-texto';
import { FormatoVideo } from './formatos/formato-video';
import { TypeOrmAtividadeRepositorio } from './typeorm-atividade.repositorio';

@Module({
  controllers: [AtividadeController],
  providers: [
    { provide: AtividadeRepositorio, useClass: TypeOrmAtividadeRepositorio },
    AtividadeService,
    // Os quatro formatos entram nos services como uma lista de FormatoDeAtividade.
    FormatoTexto,
    FormatoQuestoes,
    FormatoDinamica,
    FormatoVideo,
    {
      provide: FORMATOS_DE_ATIVIDADE,
      useFactory: (...formatos: unknown[]) => formatos,
      inject: [FormatoTexto, FormatoQuestoes, FormatoDinamica, FormatoVideo],
    },
  ],
  exports: [AtividadeRepositorio, FORMATOS_DE_ATIVIDADE],
})
export class AtividadesModule {}
