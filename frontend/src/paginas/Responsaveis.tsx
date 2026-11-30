import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { ERRO_INESPERADO, ErroDaApi } from '@/api/cliente';
import type { Acesso, StatusUsuario } from '@/api/profissionais';
import {
  alterarResponsavel,
  buscarResponsavel,
  cadastrarResponsavel,
  listarResponsaveis,
  type FiltrosDeResponsaveis,
} from '@/api/responsaveis';
import { Alerta } from '@/components/Alerta';
import { AvisoDeSucesso } from '@/components/AvisoDeSucesso';
import { Campo } from '@/components/Campo';
import { CampoSelecao } from '@/components/CampoSelecao';
import { CampoSenha } from '@/components/CampoSenha';
import { DialogoDeConfirmacao } from '@/components/DialogoDeConfirmacao';
import { Paginacao } from '@/components/Paginacao';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { mascararCpf, mascararTelefone } from '@/lib/mascaras';
import {
  CONFIRMAR_CANCELAMENTO,
  CONFIRMAR_DESATIVACAO,
  NENHUM_REGISTRO,
  SUCESSO_ALTERACAO,
  SUCESSO_CADASTRO,
  SUCESSO_DESATIVACAO,
  SUCESSO_REATIVACAO,
} from '@/lib/mensagens';
import {
  ROTULO_MOTIVO_RESPONSAVEL,
  ROTULO_PARENTESCO,
  type MotivoResponsavel,
  type Parentesco,
} from '@/lib/rotulos';
import {
  CAMPO_INCORRETO,
  CAMPO_OBRIGATORIO,
  cpfValido,
  emailValido,
  nomePessoaValido,
  senhaValida,
  telefoneValido,
} from '@/lib/validacao';

const ACESSO: Record<Acesso, { rotulo: string; variante: 'sucesso' | 'aviso' | 'inativo' }> = {
  ATIVO: { rotulo: 'Ativo', variante: 'sucesso' },
  PRIMEIRO_ACESSO_PENDENTE: { rotulo: 'Primeiro acesso pendente', variante: 'aviso' },
  DESATIVADO: { rotulo: 'Desativado', variante: 'inativo' },
};

interface Formulario {
  nome: string;
  parentesco: Parentesco | '';
  cpf: string;
  email: string;
  telefone: string;
  status: StatusUsuario;
  motivo: MotivoResponsavel | '';
  senha: string;
}

const VAZIO: Formulario = {
  nome: '',
  parentesco: '',
  cpf: '',
  email: '',
  telefone: '',
  status: 'ATIVO',
  motivo: '',
  senha: '',
};
type CampoDoFormulario = keyof Formulario;

const opcoes = <T extends string>(rotulos: Record<T, string>) =>
  (Object.keys(rotulos) as T[]).map((valor) => ({ valor, rotulo: rotulos[valor] }));

// Cadastro e consulta de responsáveis (RF-04, protótipo do RF03), no padrão
// da tela de Profissionais.
export function Responsaveis() {
  const queryClient = useQueryClient();
  const [filtros, setFiltros] = useState<FiltrosDeResponsaveis>({
    nome: '',
    cpf: '',
    email: '',
    status: 'ATIVO',
  });
  const [pagina, setPagina] = useState(1);
  const [editando, setEditando] = useState<{ id: number; original: Formulario } | null>(null);
  const [form, setForm] = useState<Formulario>(VAZIO);
  const [invalidos, setInvalidos] = useState<CampoDoFormulario[]>([]);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);
  const [confirmarDesativacao, setConfirmarDesativacao] = useState(false);
  const [confirmarCancelamento, setConfirmarCancelamento] = useState(false);
  const [guarda, setGuarda] = useState<string | null>(null);

  const lista = useQuery({
    queryKey: ['responsaveis', filtros, pagina],
    queryFn: () => listarResponsaveis(filtros, pagina),
    placeholderData: keepPreviousData,
  });

  const original = editando?.original ?? VAZIO;
  const alterado = JSON.stringify(form) !== JSON.stringify(original);

  function limpar() {
    setEditando(null);
    setForm(VAZIO);
    setInvalidos([]);
    setErro(null);
  }

  const salvar = useMutation({
    mutationFn: async (confirmarAlteracaoDeGuarda: boolean): Promise<void> => {
      const dados = {
        nome: form.nome,
        parentesco: form.parentesco as Parentesco,
        cpf: form.cpf,
        email: form.email,
        telefone: form.telefone,
      };
      if (!editando) {
        await cadastrarResponsavel({ ...dados, senhaProvisoria: form.senha });
        return;
      }
      await alterarResponsavel(editando.id, {
        ...dados,
        status: form.status,
        motivoDesativacao:
          form.status === 'DESATIVADO' ? (form.motivo as MotivoResponsavel) : undefined,
        confirmarAlteracaoDeGuarda: confirmarAlteracaoDeGuarda || undefined,
        novaSenhaProvisoria: form.senha || undefined,
      });
    },
    onSuccess: async () => {
      let mensagem = editando ? SUCESSO_ALTERACAO : SUCESSO_CADASTRO;
      if (editando && original.status === 'ATIVO' && form.status === 'DESATIVADO') {
        mensagem = SUCESSO_DESATIVACAO;
      }
      if (editando && original.status === 'DESATIVADO' && form.status === 'ATIVO') {
        mensagem = SUCESSO_REATIVACAO;
      }
      limpar();
      setSucesso(mensagem);
      await queryClient.invalidateQueries({ queryKey: ['responsaveis'] });
    },
    onError: (falha) => {
      if (!(falha instanceof ErroDaApi)) return setErro(ERRO_INESPERADO);
      // RF-04.6: a alteração de guarda pede o Sim ou o Não.
      const corpo = falha.corpo as { criancas?: unknown[] } | null;
      if (falha.status === 409 && corpo?.criancas) return setGuarda(falha.message);
      setErro(falha.status === 404 ? ERRO_INESPERADO : falha.message);
    },
  });

  function validar(): boolean {
    const vazios: CampoDoFormulario[] = [];
    if (!form.nome.trim()) vazios.push('nome');
    if (!form.parentesco) vazios.push('parentesco');
    if (!form.cpf) vazios.push('cpf');
    if (!form.email.trim()) vazios.push('email');
    if (!form.telefone) vazios.push('telefone');
    if (!editando && !form.senha) vazios.push('senha');
    // RF-04.4: o motivo é obrigatório ao desativar.
    if (form.status === 'DESATIVADO' && !form.motivo) vazios.push('motivo');
    if (vazios.length > 0) {
      setInvalidos(vazios);
      setErro(CAMPO_OBRIGATORIO);
      return false;
    }
    const incorretos: CampoDoFormulario[] = [];
    if (!nomePessoaValido(form.nome)) incorretos.push('nome');
    if (!cpfValido(form.cpf)) incorretos.push('cpf');
    if (!emailValido(form.email.trim())) incorretos.push('email');
    if (!telefoneValido(form.telefone)) incorretos.push('telefone');
    if (form.senha && !senhaValida(form.senha)) incorretos.push('senha');
    if (incorretos.length > 0) {
      setInvalidos(incorretos);
      setErro(CAMPO_INCORRETO);
      return false;
    }
    setInvalidos([]);
    setErro(null);
    return true;
  }

  function enviar(evento: FormEvent) {
    evento.preventDefault();
    setSucesso(null);
    if (!validar()) return;
    if (editando && original.status === 'ATIVO' && form.status === 'DESATIVADO') {
      setConfirmarDesativacao(true);
      return;
    }
    salvar.mutate(false);
  }

  function cancelar() {
    if (alterado) setConfirmarCancelamento(true);
    else limpar();
  }

  async function editar(id: number) {
    setSucesso(null);
    try {
      const dados = await buscarResponsavel(id);
      const carregado: Formulario = {
        nome: dados.nome,
        parentesco: dados.parentesco,
        cpf: mascararCpf(dados.cpf),
        email: dados.email,
        telefone: dados.telefone,
        status: dados.status,
        motivo: dados.motivoDesativacao ?? '',
        senha: '',
      };
      setEditando({ id, original: carregado });
      setForm(carregado);
      setInvalidos([]);
      setErro(null);
    } catch {
      setErro(ERRO_INESPERADO);
    }
  }

  const atualizar = <K extends CampoDoFormulario>(campo: K, valor: Formulario[K]) =>
    setForm((atual) => ({ ...atual, [campo]: valor }));
  const invalido = (campo: CampoDoFormulario) => invalidos.includes(campo);
  const filtrar = (novos: Partial<FiltrosDeResponsaveis>) => {
    setFiltros((atual) => ({ ...atual, ...novos }));
    setPagina(1);
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-medium">Responsáveis</h1>
      {sucesso && <AvisoDeSucesso>{sucesso}</AvisoDeSucesso>}

      <form
        noValidate
        onSubmit={enviar}
        aria-labelledby="titulo-cadastro"
        className="max-w-xl space-y-4 rounded-xl border bg-card p-4"
      >
        <h2 id="titulo-cadastro" className="text-lg font-medium">
          {editando ? 'Alterar responsável' : 'Dados do responsável'}
        </h2>
        {erro && <Alerta>{erro}</Alerta>}
        <Campo id="nome" rotulo="Nome *">
          <Input
            id="nome"
            maxLength={120}
            placeholder="Nome e sobrenome"
            value={form.nome}
            onChange={(e) => atualizar('nome', e.target.value)}
            aria-invalid={invalido('nome')}
          />
        </Campo>
        <CampoSelecao
          id="parentesco"
          rotulo="Parentesco *"
          valor={form.parentesco}
          marcador="Pai / Mãe / Tutor"
          opcoes={opcoes(ROTULO_PARENTESCO)}
          aoMudar={(valor) => atualizar('parentesco', valor as Parentesco)}
          invalido={invalido('parentesco')}
        />
        <Campo id="cpf" rotulo="CPF *">
          <Input
            id="cpf"
            inputMode="numeric"
            placeholder="XXX.XXX.XXX-XX"
            value={form.cpf}
            onChange={(e) => atualizar('cpf', mascararCpf(e.target.value))}
            aria-invalid={invalido('cpf')}
          />
        </Campo>
        <Campo id="email" rotulo="E-mail *">
          <Input
            id="email"
            type="email"
            maxLength={120}
            placeholder="texto@texto.texto"
            value={form.email}
            onChange={(e) => atualizar('email', e.target.value)}
            aria-invalid={invalido('email')}
          />
        </Campo>
        <Campo id="telefone" rotulo="Telefone de contato *">
          <Input
            id="telefone"
            inputMode="tel"
            placeholder="(XX) XXXX-XXXX ou (XX) 9XXXX-XXXX"
            value={form.telefone}
            onChange={(e) => atualizar('telefone', mascararTelefone(e.target.value))}
            aria-invalid={invalido('telefone')}
          />
        </Campo>
        <Campo id="senha" rotulo={editando ? 'Nova senha provisória' : 'Senha provisória *'}>
          <CampoSenha
            id="senha"
            autoComplete="new-password"
            maxLength={72}
            placeholder="8 a 72 caracteres, com letra e número"
            value={form.senha}
            onChange={(e) => atualizar('senha', e.target.value)}
            aria-invalid={invalido('senha')}
          />
        </Campo>

        <h3 className="text-base font-medium">Situação</h3>
        <CampoSelecao
          id="status"
          rotulo="Status *"
          valor={form.status}
          opcoes={[
            { valor: 'ATIVO', rotulo: 'Ativo' },
            { valor: 'DESATIVADO', rotulo: 'Desativado' },
          ]}
          aoMudar={(valor) => atualizar('status', valor as StatusUsuario)}
          desabilitado={!editando}
        />
        {!editando && (
          <p className="text-sm text-muted-foreground">Todo cadastro começa como Ativo.</p>
        )}
        {form.status === 'DESATIVADO' && (
          <CampoSelecao
            id="motivo"
            rotulo="Motivo da desativação *"
            valor={form.motivo}
            marcador="Obrigatório ao desativar"
            opcoes={opcoes(ROTULO_MOTIVO_RESPONSAVEL)}
            aoMudar={(valor) => atualizar('motivo', valor as MotivoResponsavel)}
            invalido={invalido('motivo')}
          />
        )}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={cancelar}>
            Cancelar
          </Button>
          <Button type="submit" disabled={salvar.isPending}>
            Salvar
          </Button>
        </div>
      </form>

      <section
        aria-labelledby="titulo-pesquisa"
        className="space-y-4 rounded-xl border bg-card p-4"
      >
        <h2 id="titulo-pesquisa" className="text-lg font-medium">
          Pesquisa
        </h2>
        <div className="grid grid-cols-4 gap-4">
          <Campo id="filtro-nome" rotulo="Nome">
            <Input
              id="filtro-nome"
              value={filtros.nome}
              onChange={(e) => filtrar({ nome: e.target.value })}
            />
          </Campo>
          <Campo id="filtro-cpf" rotulo="CPF">
            <Input
              id="filtro-cpf"
              inputMode="numeric"
              value={filtros.cpf}
              onChange={(e) => filtrar({ cpf: mascararCpf(e.target.value) })}
            />
          </Campo>
          <Campo id="filtro-email" rotulo="E-mail">
            <Input
              id="filtro-email"
              value={filtros.email}
              onChange={(e) => filtrar({ email: e.target.value })}
            />
          </Campo>
          <CampoSelecao
            id="filtro-status"
            rotulo="Status"
            valor={filtros.status}
            opcoes={[
              { valor: 'ATIVO', rotulo: 'Ativos' },
              { valor: 'DESATIVADO', rotulo: 'Desativados' },
              { valor: 'TODOS', rotulo: 'Todos' },
            ]}
            aoMudar={(valor) => filtrar({ status: valor as FiltrosDeResponsaveis['status'] })}
          />
        </div>
      </section>

      <div className="rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nome</TableHead>
              <TableHead>CPF</TableHead>
              <TableHead>Parentesco</TableHead>
              <TableHead>E-mail</TableHead>
              <TableHead>Crianças vinculadas</TableHead>
              <TableHead>Acesso</TableHead>
              <TableHead>Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {lista.data?.itens.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} className="text-muted-foreground">
                  {NENHUM_REGISTRO}
                </TableCell>
              </TableRow>
            )}
            {lista.data?.itens.map((responsavel) => (
              <TableRow key={responsavel.id}>
                <TableCell>{responsavel.nome}</TableCell>
                <TableCell>{responsavel.cpf}</TableCell>
                <TableCell>{ROTULO_PARENTESCO[responsavel.parentesco]}</TableCell>
                <TableCell>{responsavel.email}</TableCell>
                <TableCell>{responsavel.criancas.join(', ') || '—'}</TableCell>
                <TableCell>
                  <Badge variant={ACESSO[responsavel.acesso].variante}>
                    {ACESSO[responsavel.acesso].rotulo}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Button
                    variant="ghost"
                    aria-label={`Editar ${responsavel.nome}`}
                    onClick={() => void editar(responsavel.id)}
                  >
                    Editar
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      {lista.data && <Paginacao pagina={pagina} total={lista.data.total} aoMudar={setPagina} />}

      <DialogoDeConfirmacao
        aberto={confirmarDesativacao}
        mensagem={CONFIRMAR_DESATIVACAO}
        aoConfirmar={() => {
          setConfirmarDesativacao(false);
          salvar.mutate(false);
        }}
        aoCancelar={() => setConfirmarDesativacao(false)}
      />
      <DialogoDeConfirmacao
        aberto={guarda !== null}
        mensagem={guarda ?? ''}
        aoConfirmar={() => {
          setGuarda(null);
          salvar.mutate(true);
        }}
        aoCancelar={() => setGuarda(null)}
      />
      <DialogoDeConfirmacao
        aberto={confirmarCancelamento}
        mensagem={CONFIRMAR_CANCELAMENTO}
        aoConfirmar={() => {
          setConfirmarCancelamento(false);
          limpar();
        }}
        aoCancelar={() => setConfirmarCancelamento(false)}
      />
    </div>
  );
}
