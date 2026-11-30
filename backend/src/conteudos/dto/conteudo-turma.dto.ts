import { Type } from 'class-transformer';
import { IsIn, IsInt, IsISO8601, IsNotEmpty, IsOptional, MaxLength, Min } from 'class-validator';
import { Aparar } from '../../compartilhado/validacao/aparar';
import { CAMPO_INCORRETO, CAMPO_OBRIGATORIO } from '../../compartilhado/validacao/mensagens';
import { SITUACOES, type Situacao } from '../tipos';

// Campos do RF10 do documento de requisitos. Datas em AAAA-MM-DD, só as que
// existem (RG07).
export class SalvarConteudoTurmaDto {
  @IsInt({ message: CAMPO_OBRIGATORIO })
  turmaId!: number;

  @IsInt({ message: CAMPO_OBRIGATORIO })
  conteudoId!: number;

  @IsOptional()
  @Aparar()
  @MaxLength(500, { message: CAMPO_INCORRETO })
  descricao?: string;

  @IsNotEmpty({ message: CAMPO_OBRIGATORIO })
  @IsISO8601({ strict: true, strictSeparator: true }, { message: CAMPO_INCORRETO })
  dataInicio!: string;

  @IsOptional()
  @IsISO8601({ strict: true, strictSeparator: true }, { message: CAMPO_INCORRETO })
  dataTermino?: string;
}

export class FiltroConteudosTurmaDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: CAMPO_INCORRETO })
  turmaId?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: CAMPO_INCORRETO })
  conteudoId?: number;

  @IsOptional()
  @IsIn(SITUACOES, { message: CAMPO_INCORRETO })
  situacao?: Situacao;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: CAMPO_INCORRETO })
  @Min(1, { message: CAMPO_INCORRETO })
  pagina?: number;
}
