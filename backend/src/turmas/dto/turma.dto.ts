import { Type } from 'class-transformer';
import { IsIn, IsInt, IsNotEmpty, IsOptional, Max, MaxLength, Min } from 'class-validator';
import { Aparar } from '../../compartilhado/validacao/aparar';
import { CAMPO_INCORRETO, CAMPO_OBRIGATORIO } from '../../compartilhado/validacao/mensagens';
import { SERIES, type Serie, type StatusTurma } from '../tipos';

// Campos do RF17 do documento de requisitos.
export class CadastrarTurmaDto {
  @Aparar()
  @IsNotEmpty({ message: CAMPO_OBRIGATORIO })
  @MaxLength(60, { message: CAMPO_INCORRETO })
  nome!: string;

  @IsIn(SERIES, { message: CAMPO_OBRIGATORIO })
  serie!: Serie;

  @IsInt({ message: CAMPO_OBRIGATORIO })
  @Min(1000, { message: CAMPO_INCORRETO })
  @Max(9999, { message: CAMPO_INCORRETO })
  anoLetivo!: number;

  @IsInt({ message: CAMPO_OBRIGATORIO })
  professorId!: number;
}

export class AlterarTurmaDto extends CadastrarTurmaDto {
  @IsIn(['ATIVA', 'DESATIVADA'], { message: CAMPO_OBRIGATORIO })
  status!: StatusTurma;
}

export class FiltroTurmasDto {
  @IsOptional()
  @Aparar()
  nome?: string;

  @IsOptional()
  @Aparar()
  professor?: string;

  @IsOptional()
  @IsIn(SERIES, { message: CAMPO_INCORRETO })
  serie?: Serie;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: CAMPO_INCORRETO })
  anoLetivo?: number;

  @IsOptional()
  @IsIn(['ATIVA', 'DESATIVADA', 'TODAS'], { message: CAMPO_INCORRETO })
  status?: StatusTurma | 'TODAS';

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: CAMPO_INCORRETO })
  @Min(1, { message: CAMPO_INCORRETO })
  pagina?: number;
}
