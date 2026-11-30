import { ErroDeDominio } from '../../compartilhado/erros/erro-de-dominio';
import { AcessoBloqueado } from './acesso-bloqueado';
import { CredenciaisInvalidas } from './credenciais-invalidas';
import { EscolaDesativada } from './escola-desativada';
import { SenhasNaoConferem } from './senhas-nao-conferem';
import { SessaoInvalida } from './sessao-invalida';
import { TrocaDeSenhaNaoPermitida } from './troca-de-senha-nao-permitida';
import { TrocaDeSenhaObrigatoria } from './troca-de-senha-obrigatoria';
import { UsuarioDesativado } from './usuario-desativado';

describe('Exceções de auth/excecoes', () => {
  const classes = [
    CredenciaisInvalidas,
    AcessoBloqueado,
    UsuarioDesativado,
    EscolaDesativada,
    SessaoInvalida,
    TrocaDeSenhaObrigatoria,
    TrocaDeSenhaNaoPermitida,
    SenhasNaoConferem,
  ];

  it.each(classes)('%p herda de ErroDeDominio', (Classe) => {
    const erro = new Classe();
    expect(erro).toBeInstanceOf(ErroDeDominio);
    expect(erro.name).toBe(Classe.name);
  });

  it('as mensagens de tela são as do documento de requisitos', () => {
    expect(new CredenciaisInvalidas().message).toBe('E-mail ou senha incorretos');
    expect(new SenhasNaoConferem().message).toBe('Campo preenchido incorretamente');
  });
});
