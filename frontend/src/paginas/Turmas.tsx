import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { ERRO_INESPERADO, ErroDaApi } from '@/api/cliente';
import { opcoesDeProfissionais } from '@/api/profissionais';
import {
  alterarTurma,
  buscarTurma,
  cadastrarTurma,
  listarTurmas,
  type FiltrosDeTurmas,
  type StatusTurma,
} from '@/api/turmas';
import { Alerta } from '@/components/Alerta';
import { AvisoDeSucesso } from '@/components/AvisoDeSucesso';
import { Campo } from '@/components/Campo';
import { DialogoDeConfirmacao } from '@/components/DialogoDeConfirmacao';
import { Paginacao } from '@/components/Paginacao';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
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
import {
  CONFIRMAR_CANCELAMENTO,
  CONFIRMAR_DESATIVACAO,
  NENHUM_REGISTRO,
  SUCESSO_ALTERACAO,
  SUCESSO_CADASTRO,
  SUCESSO_DESATIVACAO,
  SUCESSO_REATIVACAO,
} from '@/lib/mensagens';
import { anoAtual, ROTULO_SERIE, type Serie } from '@/lib/rotulos';
import { CAMPO_INCORRETO, CAMPO_OBRIGATORIO } from '@/lib/validacao';

const SERIES = Object.keys(ROTULO_SERIE) as Serie[];

interface Formulario {
  nome: string;
  serie: Serie | '';
  anoLetivo: string;
  professorId: string;
  status: StatusTurma;
}

const VAZIO: Formulario = { nome: '', serie: '', anoLetivo: '', professorId: '', status: 'ATIVA' };
type CampoDoFormulario = keyof Formulario;

// Cadastro e consulta de turmas (RF-03, protótipo do RF17), no padrão da tela
// de Profissionais.
export function Turmas() {
  const queryClient = useQueryClient();
  const [filtros, setFiltros] = useState<FiltrosDeTurmas>({
    nome: '',
    serie: 'TODAS',
    anoLetivo: String(anoAtual()),
    professor: '',
    status: 'ATIVA',
  });
  const [pagina, setPagina] = useState(1);
  const [editando, setEditando] = useState<{ id: number; original: Formulario } | null>(null);
  const [form, setForm] = useState<Formulario>(VAZIO);
  const [invalidos, setInvalidos] = useState<CampoDoFormulario[]>([]);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);
  const [confirmarDesativacao, setConfirmarDesativacao] = useState(false);
  const [confirmarCancelamento, setConfirmarCancelamento] = useState(false);

  const lista = useQuery({
    queryKey: ['turmas', filtros, pagina],
    queryFn: () => listarTurmas(filtros, pagina),
    placeholderData: keepPreviousData,
  });
  // RF-03.4: profissionais ativos com o perfil Professor.
  const professores = useQuery({
    queryKey: ['profissionais', 'opcoes', 'PROFESSOR'],
    queryFn: () => opcoesDeProfissionais('PROFESSOR'),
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
    mutationFn: async (): Promise<void> => {
      const dados = {
        nome: form.nome,
        serie: form.serie as Serie,
        anoLetivo: Number(form.anoLetivo),
        professorId: Number(form.professorId),
      };
      if (editando) await alterarTurma(editando.id, { ...dados, status: form.status });
      else await cadastrarTurma(dados);
    },
    onSuccess: async () => {
      let mensagem = editando ? SUCESSO_ALTERACAO : SUCESSO_CADASTRO;
      if (editando && original.status === 'ATIVA' && form.status === 'DESATIVADA') {
        mensagem = SUCESSO_DESATIVACAO;
      }
      if (editando && original.status === 'DESATIVADA' && form.status === 'ATIVA') {
        mensagem = SUCESSO_REATIVACAO;
      }
      limpar();
      setSucesso(mensagem);
      await queryClient.invalidateQueries({ queryKey: ['turmas'] });
    },
    onError: (falha) =>
      setErro(falha instanceof ErroDaApi && falha.status !== 404 ? falha.message : ERRO_INESPERADO),
  });

  function validar(): boolean {
    const vazios: CampoDoFormulario[] = [];
    if (!form.nome.trim()) vazios.push('nome');
    if (!form.serie) vazios.push('serie');
    if (!form.anoLetivo) vazios.push('anoLetivo');
    if (!form.professorId) vazios.push('professorId');
    if (vazios.length > 0) {
      setInvalidos(vazios);
      setErro(CAMPO_OBRIGATORIO);
      return false;
    }
    if (!/^\d{4}$/.test(form.anoLetivo)) {
      setInvalidos(['anoLetivo']);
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
    if (editando && original.status === 'ATIVA' && form.status === 'DESATIVADA') {
      setConfirmarDesativacao(true);
      return;
    }
    salvar.mutate();
  }

  function cancelar() {
    // RG12: cancelar com dados alterados pede confirmação.
    if (alterado) setConfirmarCancelamento(true);
    else limpar();
  }

  async function editar(id: number) {
    setSucesso(null);
    try {
      const turma = await buscarTurma(id);
      const carregado: Formulario = {
        nome: turma.nome,
        serie: turma.serie,
        anoLetivo: String(turma.anoLetivo),
        professorId: String(turma.professorId),
        status: turma.status,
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
  const filtrar = (novos: Partial<FiltrosDeTurmas>) => {
    setFiltros((atual) => ({ ...atual, ...novos }));
    setPagina(1);
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-medium">Turmas</h1>
      {sucesso && <AvisoDeSucesso>{sucesso}</AvisoDeSucesso>}

      <form
        noValidate
        onSubmit={enviar}
        aria-labelledby="titulo-cadastro"
        className="max-w-xl space-y-4 rounded-xl border bg-card p-4"
      >
        <h2 id="titulo-cadastro" className="text-lg font-medium">
          {editando ? 'Alterar turma' : 'Cadastro'}
        </h2>
        {erro && <Alerta>{erro}</Alerta>}
        <Campo id="nome-turma" rotulo="Nome da turma *">
          <Input
            id="nome-turma"
            maxLength={60}
            placeholder="Ex.: 1º ano B"
            value={form.nome}
            onChange={(e) => atualizar('nome', e.target.value)}
            aria-invalid={invalido('nome')}
          />
        </Campo>
        <div className="space-y-2">
          <Label id="rotulo-serie">Série *</Label>
          <Select value={form.serie} onValueChange={(valor) => atualizar('serie', valor as Serie)}>
            <SelectTrigger
              className="w-full"
              aria-labelledby="rotulo-serie"
              aria-invalid={invalido('serie')}
            >
              <SelectValue placeholder="Pré-escola I a 3º ano" />
            </SelectTrigger>
            <SelectContent>
              {SERIES.map((serie) => (
                <SelectItem key={serie} value={serie}>
                  {ROTULO_SERIE[serie]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Campo id="ano-letivo" rotulo="Ano letivo *">
          <Input
            id="ano-letivo"
            inputMode="numeric"
            maxLength={4}
            placeholder="AAAA"
            value={form.anoLetivo}
            onChange={(e) => atualizar('anoLetivo', e.target.value.replace(/\D/g, ''))}
            aria-invalid={invalido('anoLetivo')}
          />
        </Campo>
        <div className="space-y-2">
          <Label id="rotulo-professor">Professor responsável *</Label>
          <Select
            value={form.professorId}
            onValueChange={(valor) => atualizar('professorId', valor)}
          >
            <SelectTrigger
              className="w-full"
              aria-labelledby="rotulo-professor"
              aria-invalid={invalido('professorId')}
            >
              <SelectValue placeholder="Profissionais com perfil Professor" />
            </SelectTrigger>
            <SelectContent>
              {professores.data?.map((professor) => (
                <SelectItem key={professor.id} value={String(professor.id)}>
                  {professor.nome}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label id="rotulo-status-turma">Status *</Label>
          <Select
            value={form.status}
            disabled={!editando}
            onValueChange={(valor) => atualizar('status', valor as StatusTurma)}
          >
            <SelectTrigger className="w-full" aria-labelledby="rotulo-status-turma">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ATIVA">Ativa</SelectItem>
              <SelectItem value="DESATIVADA">Desativada</SelectItem>
            </SelectContent>
          </Select>
          {!editando && (
            <p className="text-sm text-muted-foreground">Toda turma começa como Ativa.</p>
          )}
        </div>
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
        <div className="grid grid-cols-5 gap-4">
          <Campo id="filtro-nome" rotulo="Nome">
            <Input
              id="filtro-nome"
              value={filtros.nome}
              onChange={(e) => filtrar({ nome: e.target.value })}
            />
          </Campo>
          <div className="space-y-2">
            <Label id="rotulo-filtro-serie">Série</Label>
            <Select
              value={filtros.serie}
              onValueChange={(valor) => filtrar({ serie: valor as FiltrosDeTurmas['serie'] })}
            >
              <SelectTrigger className="w-full" aria-labelledby="rotulo-filtro-serie">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="TODAS">Todas</SelectItem>
                {SERIES.map((serie) => (
                  <SelectItem key={serie} value={serie}>
                    {ROTULO_SERIE[serie]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Campo id="filtro-ano" rotulo="Ano letivo">
            <Input
              id="filtro-ano"
              inputMode="numeric"
              maxLength={4}
              value={filtros.anoLetivo}
              onChange={(e) => filtrar({ anoLetivo: e.target.value.replace(/\D/g, '') })}
            />
          </Campo>
          <Campo id="filtro-professor" rotulo="Professor">
            <Input
              id="filtro-professor"
              value={filtros.professor}
              onChange={(e) => filtrar({ professor: e.target.value })}
            />
          </Campo>
          <div className="space-y-2">
            <Label id="rotulo-filtro-status">Status</Label>
            <Select
              value={filtros.status}
              onValueChange={(valor) => filtrar({ status: valor as FiltrosDeTurmas['status'] })}
            >
              <SelectTrigger className="w-full" aria-labelledby="rotulo-filtro-status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ATIVA">Ativas</SelectItem>
                <SelectItem value="DESATIVADA">Desativadas</SelectItem>
                <SelectItem value="TODAS">Todas</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </section>

      <div className="rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Turma</TableHead>
              <TableHead>Série</TableHead>
              <TableHead>Ano letivo</TableHead>
              <TableHead>Professor</TableHead>
              <TableHead>Crianças</TableHead>
              <TableHead>Status</TableHead>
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
            {lista.data?.itens.map((turma) => (
              <TableRow key={turma.id}>
                <TableCell>{turma.nome}</TableCell>
                <TableCell>{ROTULO_SERIE[turma.serie]}</TableCell>
                <TableCell>{turma.anoLetivo}</TableCell>
                <TableCell>{turma.professor}</TableCell>
                <TableCell>{turma.criancas}</TableCell>
                <TableCell>
                  <Badge variant={turma.status === 'ATIVA' ? 'sucesso' : 'inativo'}>
                    {turma.status === 'ATIVA' ? 'Ativa' : 'Desativada'}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Button
                    variant="ghost"
                    aria-label={`Editar ${turma.nome}`}
                    onClick={() => void editar(turma.id)}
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
          salvar.mutate();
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
    </div>
  );
}
