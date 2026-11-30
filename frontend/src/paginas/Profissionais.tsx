import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { ERRO_INESPERADO, ErroDaApi } from '@/api/cliente';
import {
  alterarProfissional,
  buscarProfissional,
  cadastrarProfissional,
  listarProfissionais,
  opcoesDeProfissionais,
  type Acesso,
  type DadosDoProfissional,
  type FiltrosDeProfissionais,
  type Opcao,
  type PerfilProfissional,
  type StatusUsuario,
  type Substituicoes,
} from '@/api/profissionais';
import { Alerta } from '@/components/Alerta';
import { AvisoDeSucesso } from '@/components/AvisoDeSucesso';
import { Campo } from '@/components/Campo';
import { CampoSenha } from '@/components/CampoSenha';
import { DialogoDeConfirmacao } from '@/components/DialogoDeConfirmacao';
import { DialogoDeSubstituicao } from '@/components/DialogoDeSubstituicao';
import { Paginacao } from '@/components/Paginacao';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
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
import { ROTULO_PERFIL } from '@/lib/rotulos';
import {
  CAMPO_INCORRETO,
  CAMPO_OBRIGATORIO,
  cpfValido,
  emailValido,
  nomePessoaValido,
  senhaValida,
  telefoneValido,
} from '@/lib/validacao';

const PERFIS: PerfilProfissional[] = ['GESTOR', 'PROFESSOR', 'CUIDADOR'];

const ACESSO: Record<Acesso, { rotulo: string; variante: 'sucesso' | 'aviso' | 'inativo' }> = {
  ATIVO: { rotulo: 'Ativo', variante: 'sucesso' },
  PRIMEIRO_ACESSO_PENDENTE: { rotulo: 'Primeiro acesso pendente', variante: 'aviso' },
  DESATIVADO: { rotulo: 'Desativado', variante: 'inativo' },
};

interface Formulario {
  nome: string;
  cpf: string;
  email: string;
  telefone: string;
  perfis: PerfilProfissional[];
  status: StatusUsuario;
  senha: string;
}

const VAZIO: Formulario = {
  nome: '',
  cpf: '',
  email: '',
  telefone: '',
  perfis: [],
  status: 'ATIVO',
  senha: '',
};

type CampoDoFormulario = keyof Formulario;

interface Pendencia {
  tipo: 'turmas' | 'criancas';
  mensagem: string;
  itens: Opcao[];
  opcoes: Opcao[];
}

// Cadastro e consulta de profissionais (RF-02, protótipo do RF16). É a tela
// de referência do painel (frontend/design.md, seção 12).
export function Profissionais() {
  const queryClient = useQueryClient();
  const [filtros, setFiltros] = useState<FiltrosDeProfissionais>({
    nome: '',
    cpf: '',
    perfil: 'TODOS',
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
  const [pendencia, setPendencia] = useState<Pendencia | null>(null);
  const [substituicoes, setSubstituicoes] = useState<Substituicoes>({ turmas: [], criancas: [] });

  const lista = useQuery({
    queryKey: ['profissionais', filtros, pagina],
    queryFn: () => listarProfissionais(filtros, pagina),
    placeholderData: keepPreviousData,
  });

  const original = editando?.original ?? VAZIO;
  const alterado = JSON.stringify(form) !== JSON.stringify(original);

  function limpar() {
    setEditando(null);
    setForm(VAZIO);
    setInvalidos([]);
    setErro(null);
    setSubstituicoes({ turmas: [], criancas: [] });
  }

  const salvar = useMutation({
    mutationFn: async (subs: Substituicoes): Promise<void> => {
      const dados: DadosDoProfissional = {
        nome: form.nome,
        cpf: form.cpf,
        email: form.email,
        telefone: form.telefone,
        perfis: form.perfis,
      };
      if (!editando) {
        await cadastrarProfissional({ ...dados, senhaProvisoria: form.senha });
        return;
      }
      return alterarProfissional(editando.id, {
        ...dados,
        status: form.status,
        novaSenhaProvisoria: form.senha || undefined,
        substituicoes: subs,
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
      await queryClient.invalidateQueries({ queryKey: ['profissionais'] });
    },
    onError: async (falha) => {
      if (!(falha instanceof ErroDaApi)) return setErro(ERRO_INESPERADO);
      const corpo = falha.corpo as { turmas?: Opcao[]; criancas?: Opcao[] } | null;
      // RF-02.7 e RF-02.8: a API pede os substitutos.
      if (falha.status === 409 && (corpo?.turmas || corpo?.criancas) && editando) {
        const tipo = corpo.turmas ? 'turmas' : 'criancas';
        const opcoes = await opcoesDeProfissionais(tipo === 'turmas' ? 'PROFESSOR' : 'CUIDADOR');
        setPendencia({
          tipo,
          mensagem: falha.message,
          itens: corpo.turmas ?? corpo.criancas ?? [],
          opcoes: opcoes.filter((opcao) => opcao.id !== editando.id),
        });
        return;
      }
      setErro(falha.status === 404 ? ERRO_INESPERADO : falha.message);
    },
  });

  function validar(): boolean {
    const vazios: CampoDoFormulario[] = [];
    if (!form.nome.trim()) vazios.push('nome');
    if (!form.cpf) vazios.push('cpf');
    if (!form.email.trim()) vazios.push('email');
    if (!form.telefone) vazios.push('telefone');
    if (form.perfis.length === 0) vazios.push('perfis');
    if (!editando && !form.senha) vazios.push('senha');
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
    // RG11: desativar pede confirmação.
    if (editando && original.status === 'ATIVO' && form.status === 'DESATIVADO') {
      setConfirmarDesativacao(true);
      return;
    }
    salvar.mutate(substituicoes);
  }

  function cancelar() {
    // RG12: cancelar com dados alterados pede confirmação.
    if (alterado) setConfirmarCancelamento(true);
    else limpar();
  }

  async function editar(id: number) {
    setSucesso(null);
    try {
      const dados = await buscarProfissional(id);
      const carregado: Formulario = {
        nome: dados.nome,
        cpf: mascararCpf(dados.cpf),
        email: dados.email,
        telefone: dados.telefone,
        perfis: dados.perfis,
        status: dados.status,
        senha: '',
      };
      setEditando({ id, original: carregado });
      setForm(carregado);
      setInvalidos([]);
      setErro(null);
      setSubstituicoes({ turmas: [], criancas: [] });
    } catch {
      setErro(ERRO_INESPERADO);
    }
  }

  function substituir(escolhas: Map<number, number>) {
    if (!pendencia) return;
    const novas: Substituicoes = {
      turmas: [...substituicoes.turmas],
      criancas: [...substituicoes.criancas],
    };
    for (const [itemId, substitutoId] of escolhas) {
      if (pendencia.tipo === 'turmas')
        novas.turmas.push({ turmaId: itemId, professorId: substitutoId });
      else novas.criancas.push({ criancaId: itemId, cuidadorId: substitutoId });
    }
    setSubstituicoes(novas);
    setPendencia(null);
    salvar.mutate(novas);
  }

  const atualizar = <K extends CampoDoFormulario>(campo: K, valor: Formulario[K]) =>
    setForm((atual) => ({ ...atual, [campo]: valor }));
  const invalido = (campo: CampoDoFormulario) => invalidos.includes(campo);
  const filtrar = (novos: Partial<FiltrosDeProfissionais>) => {
    setFiltros((atual) => ({ ...atual, ...novos }));
    setPagina(1);
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-medium">Profissionais</h1>
      {sucesso && <AvisoDeSucesso>{sucesso}</AvisoDeSucesso>}

      <form
        noValidate
        onSubmit={enviar}
        aria-labelledby="titulo-cadastro"
        className="max-w-xl space-y-4 rounded-xl border bg-card p-4"
      >
        <h2 id="titulo-cadastro" className="text-lg font-medium">
          {editando ? 'Alterar profissional' : 'Cadastro'}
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
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">Perfil(is) *</legend>
          <div className="flex flex-wrap gap-6">
            {PERFIS.map((perfil) => (
              <div key={perfil} className="flex items-center gap-2">
                <Checkbox
                  id={`perfil-${perfil}`}
                  checked={form.perfis.includes(perfil)}
                  aria-invalid={invalido('perfis')}
                  onCheckedChange={(marcado) =>
                    atualizar(
                      'perfis',
                      marcado
                        ? PERFIS.filter((p) => p === perfil || form.perfis.includes(p))
                        : form.perfis.filter((p) => p !== perfil),
                    )
                  }
                />
                <Label htmlFor={`perfil-${perfil}`} className="text-base font-normal">
                  {ROTULO_PERFIL[perfil]}
                </Label>
              </div>
            ))}
          </div>
        </fieldset>
        <div className="space-y-2">
          <Label id="rotulo-status">Status *</Label>
          <Select
            value={form.status}
            disabled={!editando}
            onValueChange={(valor) => atualizar('status', valor as StatusUsuario)}
          >
            <SelectTrigger className="w-full" aria-labelledby="rotulo-status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ATIVO">Ativo</SelectItem>
              <SelectItem value="DESATIVADO">Desativado</SelectItem>
            </SelectContent>
          </Select>
          {!editando && (
            <p className="text-sm text-muted-foreground">Todo cadastro começa como Ativo.</p>
          )}
        </div>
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
          <div className="space-y-2">
            <Label id="rotulo-filtro-perfil">Perfil</Label>
            <Select
              value={filtros.perfil}
              onValueChange={(valor) =>
                filtrar({ perfil: valor as FiltrosDeProfissionais['perfil'] })
              }
            >
              <SelectTrigger className="w-full" aria-labelledby="rotulo-filtro-perfil">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="TODOS">Todos</SelectItem>
                {PERFIS.map((perfil) => (
                  <SelectItem key={perfil} value={perfil}>
                    {ROTULO_PERFIL[perfil]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label id="rotulo-filtro-status">Status</Label>
            <Select
              value={filtros.status}
              onValueChange={(valor) =>
                filtrar({ status: valor as FiltrosDeProfissionais['status'] })
              }
            >
              <SelectTrigger className="w-full" aria-labelledby="rotulo-filtro-status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ATIVO">Ativos</SelectItem>
                <SelectItem value="DESATIVADO">Desativados</SelectItem>
                <SelectItem value="TODOS">Todos</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </section>

      <div className="rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nome</TableHead>
              <TableHead>CPF</TableHead>
              <TableHead>E-mail</TableHead>
              <TableHead>Perfil(is)</TableHead>
              <TableHead>Acesso</TableHead>
              <TableHead>Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {lista.data?.itens.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="text-muted-foreground">
                  {NENHUM_REGISTRO}
                </TableCell>
              </TableRow>
            )}
            {lista.data?.itens.map((profissional) => (
              <TableRow key={profissional.id}>
                <TableCell>{profissional.nome}</TableCell>
                <TableCell>{profissional.cpf}</TableCell>
                <TableCell>{profissional.email}</TableCell>
                <TableCell>{profissional.perfis.map((p) => ROTULO_PERFIL[p]).join(', ')}</TableCell>
                <TableCell>
                  <Badge variant={ACESSO[profissional.acesso].variante}>
                    {ACESSO[profissional.acesso].rotulo}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Button
                    variant="ghost"
                    aria-label={`Editar ${profissional.nome}`}
                    onClick={() => void editar(profissional.id)}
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
          salvar.mutate(substituicoes);
        }}
        aoCancelar={() => setConfirmarDesativacao(false)}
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
      {pendencia && (
        <DialogoDeSubstituicao
          key={pendencia.tipo}
          aberto
          titulo={
            pendencia.tipo === 'turmas' ? 'Novo professor das turmas' : 'Novo cuidador/pedagogo'
          }
          mensagem={pendencia.mensagem}
          itens={pendencia.itens}
          opcoes={pendencia.opcoes}
          aoConfirmar={substituir}
          aoCancelar={() => setPendencia(null)}
        />
      )}
    </div>
  );
}
