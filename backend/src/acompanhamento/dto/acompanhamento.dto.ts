import { Type } from 'class-transformer';
import { IsInt, IsISO8601, IsOptional } from 'class-validator';
import { CAMPO_INCORRETO } from '../../compartilhado/validacao/mensagens';

export class FiltroAcompanhamentoDto {
  @IsOptional()
  @IsISO8601({ strict: true, strictSeparator: true }, { message: CAMPO_INCORRETO })
  inicio?: string;

  @IsOptional()
  @IsISO8601({ strict: true, strictSeparator: true }, { message: CAMPO_INCORRETO })
  fim?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: CAMPO_INCORRETO })
  conteudoId?: number;
}
