import { Type } from 'class-transformer';
import { ArrayMinSize, ArrayUnique, IsArray, IsIn, IsInt, IsOptional } from 'class-validator';
import { CAMPO_INCORRETO } from '../../compartilhado/validacao/mensagens';
import { FORMATOS, type Formato } from '../../atividades/tipos';

// Mensagem do RF18 do documento de requisitos.
const SELECIONE = 'Selecione ao menos uma atividade';

export class VincularAtividadesDto {
  @IsArray({ message: SELECIONE })
  @ArrayMinSize(1, { message: SELECIONE })
  @ArrayUnique({ message: CAMPO_INCORRETO })
  @IsInt({ each: true, message: CAMPO_INCORRETO })
  atividades!: number[];

  @IsOptional()
  @IsInt({ message: CAMPO_INCORRETO })
  conteudoTurmaId?: number;
}

export class FiltroCatalogoDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: CAMPO_INCORRETO })
  conteudoId?: number;

  @IsOptional()
  @IsIn(FORMATOS, { message: CAMPO_INCORRETO })
  formato?: Formato;
}
