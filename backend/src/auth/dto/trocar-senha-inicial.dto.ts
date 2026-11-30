import { IsNotEmpty, IsString } from 'class-validator';
import { CAMPO_INCORRETO, CAMPO_OBRIGATORIO } from '../../compartilhado/validacao/mensagens';
import { Senha } from '../../compartilhado/validacao/validador-senha';

// Troca da senha provisória (RF-01.9). A igualdade entre as duas senhas é
// regra do service (SenhasNaoConferem).
export class TrocarSenhaInicialDto {
  @IsNotEmpty({ message: CAMPO_OBRIGATORIO })
  @Senha()
  novaSenha!: string;

  @IsString({ message: CAMPO_INCORRETO })
  @IsNotEmpty({ message: CAMPO_OBRIGATORIO })
  confirmacao!: string;
}
