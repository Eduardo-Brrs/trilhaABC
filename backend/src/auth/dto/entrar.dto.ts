import { Transform } from 'class-transformer';
import { IsEmail, IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { CAMPO_INCORRETO, CAMPO_OBRIGATORIO } from '../../compartilhado/validacao/mensagens';

// Entrada do login (RG01 e RG02 do documento de requisitos). O formato
// completo da senha só é exigido na troca: aqui, senha fora do formato é
// apenas uma senha errada.
export class EntrarDto {
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsNotEmpty({ message: CAMPO_OBRIGATORIO })
  @IsEmail({}, { message: CAMPO_INCORRETO })
  @MaxLength(120, { message: CAMPO_INCORRETO })
  email!: string;

  @IsString({ message: CAMPO_INCORRETO })
  @IsNotEmpty({ message: CAMPO_OBRIGATORIO })
  @MaxLength(72, { message: CAMPO_INCORRETO })
  senha!: string;
}
