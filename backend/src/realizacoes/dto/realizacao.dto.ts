import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsDate,
  IsInt,
  IsOptional,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { Aparar } from '../../compartilhado/validacao/aparar';
import { CAMPO_INCORRETO, CAMPO_OBRIGATORIO } from '../../compartilhado/validacao/mensagens';

class RespostaDto {
  @IsInt({ message: CAMPO_INCORRETO })
  questaoId!: number;

  @IsInt({ message: CAMPO_INCORRETO })
  alternativaId!: number;
}

export class ConferirAcertosDto {
  @IsArray({ message: CAMPO_INCORRETO })
  @ValidateNested({ each: true })
  @Type(() => RespostaDto)
  respostas!: RespostaDto[];
}

// Feedback do RF09 do documento de requisitos.
export class RegistrarRealizacaoDto extends ConferirAcertosDto {
  @IsBoolean({ message: CAMPO_OBRIGATORIO })
  preparacaoConfirmada!: boolean;

  @Type(() => Date)
  @IsDate({ message: CAMPO_INCORRETO })
  iniciadaEm!: Date;

  @IsInt({ message: CAMPO_OBRIGATORIO })
  @Min(1, { message: CAMPO_INCORRETO })
  @Max(5, { message: CAMPO_INCORRETO })
  atencao!: number;

  @IsInt({ message: CAMPO_OBRIGATORIO })
  @Min(1, { message: CAMPO_INCORRETO })
  @Max(5, { message: CAMPO_INCORRETO })
  engajamento!: number;

  @IsInt({ message: CAMPO_OBRIGATORIO })
  @Min(1, { message: CAMPO_INCORRETO })
  @Max(5, { message: CAMPO_INCORRETO })
  interesse!: number;

  @IsInt({ message: CAMPO_OBRIGATORIO })
  estadoAntesId!: number;

  @IsInt({ message: CAMPO_OBRIGATORIO })
  estadoDepoisId!: number;

  @IsOptional()
  @Aparar()
  @MaxLength(500, { message: CAMPO_INCORRETO })
  observacoes?: string;
}
