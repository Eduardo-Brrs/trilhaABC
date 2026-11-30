import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Length,
  Max,
  MaxLength,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { Aparar } from '../../compartilhado/validacao/aparar';
import { CAMPO_INCORRETO, CAMPO_OBRIGATORIO } from '../../compartilhado/validacao/mensagens';
import { FORMATOS, type Formato, type StatusAtividade, type Visibilidade } from '../tipos';

class AlternativaDto {
  @IsOptional()
  @IsInt({ message: CAMPO_INCORRETO })
  id?: number;

  @Aparar()
  @IsString({ message: CAMPO_OBRIGATORIO })
  @MaxLength(100, { message: CAMPO_INCORRETO })
  texto!: string;

  @IsBoolean({ message: CAMPO_INCORRETO })
  correta!: boolean;
}

class QuestaoDto {
  @IsOptional()
  @IsInt({ message: CAMPO_INCORRETO })
  id?: number;

  @Aparar()
  @IsString({ message: CAMPO_OBRIGATORIO })
  @MaxLength(300, { message: CAMPO_INCORRETO })
  pergunta!: string;

  @IsArray({ message: CAMPO_INCORRETO })
  @ValidateNested({ each: true })
  @Type(() => AlternativaDto)
  alternativas!: AlternativaDto[];
}

// Campos do RF07 do documento de requisitos. As regras que dependem do
// formato (texto, link e questões) ficam nas classes de formato.
export class CadastrarAtividadeDto {
  @Aparar()
  @IsNotEmpty({ message: CAMPO_OBRIGATORIO })
  @Length(3, 100, { message: CAMPO_INCORRETO })
  titulo!: string;

  @IsInt({ message: CAMPO_OBRIGATORIO })
  conteudoId!: number;

  @IsIn(FORMATOS, { message: CAMPO_OBRIGATORIO })
  formato!: Formato;

  @Aparar()
  @IsNotEmpty({ message: CAMPO_OBRIGATORIO })
  @MaxLength(300, { message: CAMPO_INCORRETO })
  enunciado!: string;

  @IsOptional()
  @Aparar()
  @IsString({ message: CAMPO_INCORRETO })
  @MaxLength(2000, { message: CAMPO_INCORRETO })
  texto?: string;

  @IsOptional()
  @Aparar()
  @IsString({ message: CAMPO_INCORRETO })
  @MaxLength(255, { message: CAMPO_INCORRETO })
  linkVideo?: string;

  @IsOptional()
  @IsArray({ message: CAMPO_INCORRETO })
  @ValidateNested({ each: true })
  @Type(() => QuestaoDto)
  questoes?: QuestaoDto[];

  @IsInt({ message: CAMPO_OBRIGATORIO })
  @Min(1, { message: CAMPO_INCORRETO })
  @Max(20, { message: CAMPO_INCORRETO })
  duracaoMinutos!: number;

  @IsOptional()
  @Aparar()
  @IsString({ message: CAMPO_INCORRETO })
  @MaxLength(1000, { message: CAMPO_INCORRETO })
  orientacoes?: string;

  @IsIn(['GERAL', 'EXCLUSIVA'], { message: CAMPO_OBRIGATORIO })
  visibilidade!: Visibilidade;

  // Obrigatório quando exclusiva; ignorado quando geral.
  @ValidateIf((dto: CadastrarAtividadeDto) => dto.visibilidade === 'EXCLUSIVA')
  @IsInt({ message: CAMPO_OBRIGATORIO })
  criancaId?: number;
}

export class AlterarAtividadeDto extends CadastrarAtividadeDto {
  @IsIn(['ATIVA', 'DESATIVADA'], { message: CAMPO_OBRIGATORIO })
  status!: StatusAtividade;
}

export class FiltroAtividadesDto {
  @IsOptional()
  @Aparar()
  titulo?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: CAMPO_INCORRETO })
  conteudoId?: number;

  @IsOptional()
  @IsIn(FORMATOS, { message: CAMPO_INCORRETO })
  formato?: Formato;

  @IsOptional()
  @IsIn(['ATIVA', 'DESATIVADA', 'TODAS'], { message: CAMPO_INCORRETO })
  status?: StatusAtividade | 'TODAS';

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: CAMPO_INCORRETO })
  @Min(1, { message: CAMPO_INCORRETO })
  pagina?: number;
}
