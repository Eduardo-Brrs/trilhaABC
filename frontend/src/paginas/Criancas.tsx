import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  useSuspenseQuery,
} from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { ERRO_INESPERADO, ErroDaApi } from '@/api/cliente';
import {
  alterarCrianca,
  alterarNivel,
  buscarCrianca,
  cadastrarCrianca,
  listarCriancas,
  opcoesDoCadastroDeCrianca,
  type FiltrosDeCriancas,
  type StatusCrianca,
} from '@/api/criancas';
import type { Opcao } from '@/api/profissionais';
import { consultaEu } from '@/auth/autenticacao';
import { Alerta } from '@/components/Alerta';
import { AvisoDeSucesso } from '@/components/AvisoDeSucesso';
import { Campo } from '@/components/Campo';
import { CampoSelecao } from '@/components/CampoSelecao';
import { DialogoDeConfirmacao } from '@/components/DialogoDeConfirmacao';
import { Paginacao } from '@/components/Paginacao';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { dataParaIso, isoParaData, mascararData } from '@/lib/mascaras';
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
  ROTULO_MOTIVO_CRIANCA,
  ROTULO_NIVEL,
  ROTULO_SERIE,
  type MotivoCrianca,
  type Nivel,
} from '@/lib/rotulos';
import { CAMPO_INCORRETO, CAMPO_OBRIGATORIO, nomePessoaValido } from '@/lib/validacao';

interface Formulario {
  nome: string;
  dataNascimento: string;
  turmaId: string;
  nivel: Nivel | '';
  responsaveis: number[];
  cuidadores: number[];
  status: StatusCrianca;
  motivo: MotivoCrianca | '';
}

const VAZIO: Formulario = {
  nome: '',
  dataNascimento: '',
  turmaId: '',
  nivel: '',
  responsaveis: [],
  cuidadores: [],
  status: 'ATIVO',
  motivo: '',
};
type CampoDoFormulario = keyof Formulario;

interface Edicao {
  id: number;
  original: Formulario;
  turma: string;
  serie: string;
  vinculados: Opcao[];
  cuidadoresAtuais: Opcao[];
}

const opcoes = <T extends string>(rotulos: Record<T, string>) =>
  (Object.keys(rotulos) as T[]).map((valor) => ({ valor, rotulo: rotulos[valor] }));

/** Junta duas listas de opções sem repetir. */
function juntar(a: Opcao[], b: Opcao[]): Opcao[] {
  const mapa = new Map<number, Opcao>();
  for (const item of [...a, ...b]) mapa.set(item.id, item);
  return [...mapa.values()].sort((x, y) => x.nome.localeCompare(y.nome));
}

// Crianças (RF-05, protótipo do RF05). O gestor cadastra e altera; o
// cuidador/pedagogo altera só o nível das crianças vinculadas a ele; professor
// e responsável só consultam as suas (RF-05.8).
export function Criancas() {
  const { data: eu } = useSuspenseQuery(consultaEu);
  const ehGestor = eu.perfis.includes('GESTOR');
  const ehCuidador = eu.perfis.includes('CUIDADOR');
  const queryClient = useQueryClient();

  const [filtros, setFiltros] = useState<FiltrosDeCriancas>({ nome: '', status: 'ATIVO' });
  const [pagina, setPagina] = useState(1);
  const [editando, setEditando] = useState<Edicao | null>(null);
  const [form, setForm] = useState<Formulario>(VAZIO);
  const [invalidos, setInvalidos] = useState<CampoDoFormulario[]>([]);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);
  const [confirmarDesativacao, setConfirmarDesativacao] = useState(false);
  const [confirmarCancelamento, setConfirmarCancelamento] = useState(false);
  const [nivelDe, setNivelDe] = useState<{ id: number; nome: string; nivel: Nivel } | null>(null);

  const lista = useQuery({
    queryKey: ['criancas', filtros, pagina],
    queryFn: () => listarCriancas(filtros, pagina),
    placeholderData: keepPreviousData,
  });
  const opcoesDoCadastro = useQuery({
    queryKey: ['criancas', 'opcoes'],
    queryFn: opcoesDoCadastroDeCrianca,
    enabled: ehGestor,
  });

  const original = editando?.original ?? VAZIO;
  const alterado = JSON.stringify(form) !== JSON.stringify(original);
  const turmaEscolhida = opcoesDoCadastro.data?.turmas.find((t) => String(t.id) === form.turmaId);
  const serieExibida = editando
    ? editando.serie
    : turmaEscolhida
      ? ROTULO_SERIE[turmaEscolhida.serie]
      : 'Preenchida pela turma';

  function limpar() {
    setEditando(null);
    setForm(VAZIO);
    setInvalidos([]);
    setErro(null);
  }

  const salvar = useMutation({
    mutationFn: async (): Promise<void> => {
      const comum = {
        nome: form.nome,
        dataNascimento: dataParaIso(form.dataNascimento),
        nivelAlfabetizacao: form.nivel,
        cuidadores: form.cuidadores,
      };
      if (!editando) {
        await cadastrarCrianca({
          ...comum,
          turmaId: Number(form.turmaId),
          responsaveis: form.responsaveis,
        });
        return;
      }
      const vinculados = editando.vinculados.map((r) => r.id);
      await alterarCrianca(editando.id, {
        ...comum,
        novosResponsaveis: form.responsaveis.filter((r) => !vinculados.includes(r)),
        status: form.status,
        motivoDesativacao: form.status === 'DESATIVADO' ? form.motivo : undefined,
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
      await queryClient.invalidateQueries({ queryKey: ['criancas'] });
    },
    onError: (falha) =>
      setErro(falha instanceof ErroDaApi && falha.status !== 404 ? falha.message : ERRO_INESPERADO),
  });

  const salvarNivel = useMutation({
    mutationFn: () => alterarNivel(nivelDe!.id, nivelDe!.nivel),
    onSuccess: async () => {
      setNivelDe(null);
      setSucesso(SUCESSO_ALTERACAO);
      await queryClient.invalidateQueries({ queryKey: ['criancas'] });
    },
    onError: (falha) => {
      setNivelDe(null);
      setErro(falha instanceof ErroDaApi && falha.status !== 404 ? falha.message : ERRO_INESPERADO);
    },
  });

  function validar(): boolean {
    const vazios: CampoDoFormulario[] = [];
    if (!form.nome.trim()) vazios.push('nome');
    if (!form.dataNascimento) vazios.push('dataNascimento');
    if (!editando && !form.turmaId) vazios.push('turmaId');
    if (!form.nivel) vazios.push('nivel');
    if (form.responsaveis.length === 0) vazios.push('responsaveis');
    if (form.cuidadores.length === 0) vazios.push('cuidadores');
    if (form.status === 'DESATIVADO' && !form.motivo) vazios.push('motivo');
    if (vazios.length > 0) {
      setInvalidos(vazios);
      setErro(CAMPO_OBRIGATORIO);
      return false;
    }
    const incorretos: CampoDoFormulario[] = [];
    if (!nomePessoaValido(form.nome)) incorretos.push('nome');
    if (!dataParaIso(form.dataNascimento)) incorretos.push('dataNascimento');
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
    salvar.mutate();
  }

  async function editar(id: number) {
    setSucesso(null);
    try {
      const c = await buscarCrianca(id);
      const carregado: Formulario = {
        nome: c.nome,
        dataNascimento: isoParaData(c.dataNascimento),
        turmaId: String(c.turmaId),
        nivel: c.nivelAlfabetizacao,
        responsaveis: c.responsaveis.map((r) => r.id),
        cuidadores: c.cuidadores.map((r) => r.id),
        status: c.status,
        motivo: c.motivoDesativacao ?? '',
      };
      setEditando({
        id,
        original: carregado,
        turma: c.turma,
        serie: ROTULO_SERIE[c.serie],
        vinculados: c.responsaveis,
        cuidadoresAtuais: c.cuidadores,
      });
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
  const alternar = (campo: 'responsaveis' | 'cuidadores', id: number, marcado: boolean) =>
    atualizar(campo, marcado ? [...form[campo], id] : form[campo].filter((x) => x !== id));

  const responsaveisVisiveis = juntar(
    opcoesDoCadastro.data?.responsaveis ?? [],
    editando?.vinculados ?? [],
  );
  const cuidadoresVisiveis = juntar(
    opcoesDoCadastro.data?.cuidadores ?? [],
    editando?.cuidadoresAtuais ?? [],
  );
  const vinculados = editando?.vinculados.map((r) => r.id) ?? [];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-medium">Crianças</h1>
      {sucesso && <AvisoDeSucesso>{sucesso}</AvisoDeSucesso>}
      {!ehGestor && erro && <Alerta>{erro}</Alerta>}

      {ehGestor && (
        <form
          noValidate
          onSubmit={enviar}
          aria-labelledby="titulo-cadastro"
          className="max-w-xl space-y-4 rounded-xl border bg-card p-4"
        >
          <h2 id="titulo-cadastro" className="text-lg font-medium">
            {editando ? 'Alterar criança' : 'Dados da criança'}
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
          <Campo id="data-nascimento" rotulo="Data de nascimento *">
            <Input
              id="data-nascimento"
              inputMode="numeric"
              placeholder="DD/MM/AAAA"
              aria-describedby="dica-idade"
              value={form.dataNascimento}
              onChange={(e) => atualizar('dataNascimento', mascararData(e.target.value))}
              aria-invalid={invalido('dataNascimento')}
            />
            <p id="dica-idade" className="text-sm text-muted-foreground">
              Idade entre 4 e 8 anos
            </p>
          </Campo>
          {editando ? (
            <div className="space-y-2">
              <p className="text-sm font-medium">Turma</p>
              <p className="text-base">{editando.turma}</p>
              <p className="text-sm text-muted-foreground">A turma não muda depois do cadastro.</p>
            </div>
          ) : (
            <CampoSelecao
              id="turma"
              rotulo="Turma *"
              valor={form.turmaId}
              marcador="Turmas ativas do ano letivo"
              opcoes={(opcoesDoCadastro.data?.turmas ?? []).map((t) => ({
                valor: String(t.id),
                rotulo: t.nome,
              }))}
              aoMudar={(valor) => atualizar('turmaId', valor)}
              invalido={invalido('turmaId')}
            />
          )}
          <div className="space-y-2">
            <p className="text-sm font-medium">Série</p>
            <p className="text-base text-muted-foreground">{serieExibida}</p>
          </div>
          <CampoSelecao
            id="nivel"
            rotulo="Nível de alfabetização *"
            valor={form.nivel}
            marcador="Pré-silábico a Alfabético"
            opcoes={opcoes(ROTULO_NIVEL)}
            aoMudar={(valor) => atualizar('nivel', valor as Nivel)}
            invalido={invalido('nivel')}
          />

          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">Responsável(is) *</legend>
            {editando && (
              <p className="text-sm text-muted-foreground">
                Os responsáveis já vinculados não podem ser retirados.
              </p>
            )}
            {responsaveisVisiveis.map((r) => (
              <div key={r.id} className="flex items-center gap-2">
                <Checkbox
                  id={`responsavel-${r.id}`}
                  checked={form.responsaveis.includes(r.id)}
                  disabled={vinculados.includes(r.id)}
                  aria-invalid={invalido('responsaveis')}
                  onCheckedChange={(marcado) => alternar('responsaveis', r.id, marcado === true)}
                />
                <Label htmlFor={`responsavel-${r.id}`} className="text-base font-normal">
                  {r.nome}
                </Label>
              </div>
            ))}
          </fieldset>
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">Cuidador(es)/pedagogo(s) *</legend>
            {cuidadoresVisiveis.map((c) => (
              <div key={c.id} className="flex items-center gap-2">
                <Checkbox
                  id={`cuidador-${c.id}`}
                  checked={form.cuidadores.includes(c.id)}
                  aria-invalid={invalido('cuidadores')}
                  onCheckedChange={(marcado) => alternar('cuidadores', c.id, marcado === true)}
                />
                <Label htmlFor={`cuidador-${c.id}`} className="text-base font-normal">
                  {c.nome}
                </Label>
              </div>
            ))}
          </fieldset>

          <h3 className="text-base font-medium">Situação</h3>
          <CampoSelecao
            id="status"
            rotulo="Status *"
            valor={form.status}
            opcoes={[
              { valor: 'ATIVO', rotulo: 'Ativo' },
              { valor: 'DESATIVADO', rotulo: 'Desativado' },
            ]}
            aoMudar={(valor) => atualizar('status', valor as StatusCrianca)}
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
              opcoes={opcoes(ROTULO_MOTIVO_CRIANCA)}
              aoMudar={(valor) => atualizar('motivo', valor as MotivoCrianca)}
              invalido={invalido('motivo')}
            />
          )}
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => (alterado ? setConfirmarCancelamento(true) : limpar())}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={salvar.isPending}>
              Salvar
            </Button>
          </div>
        </form>
      )}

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
              onChange={(e) => {
                setFiltros((atual) => ({ ...atual, nome: e.target.value }));
                setPagina(1);
              }}
            />
          </Campo>
          <CampoSelecao
            id="filtro-status"
            rotulo="Status"
            valor={filtros.status}
            opcoes={[
              { valor: 'ATIVO', rotulo: 'Ativas' },
              { valor: 'DESATIVADO', rotulo: 'Desativadas' },
              { valor: 'TODOS', rotulo: 'Todas' },
            ]}
            aoMudar={(valor) => {
              setFiltros((atual) => ({ ...atual, status: valor as FiltrosDeCriancas['status'] }));
              setPagina(1);
            }}
          />
        </div>
      </section>

      <div className="rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nome</TableHead>
              <TableHead>Turma</TableHead>
              <TableHead>Série</TableHead>
              <TableHead>Nível de alfabetização</TableHead>
              <TableHead>Status</TableHead>
              {(ehGestor || ehCuidador) && <TableHead>Ações</TableHead>}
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
            {lista.data?.itens.map((crianca) => (
              <TableRow key={crianca.id}>
                <TableCell>{crianca.nome}</TableCell>
                <TableCell>{crianca.turma}</TableCell>
                <TableCell>{ROTULO_SERIE[crianca.serie]}</TableCell>
                <TableCell>{ROTULO_NIVEL[crianca.nivelAlfabetizacao]}</TableCell>
                <TableCell>
                  <Badge variant={crianca.status === 'ATIVO' ? 'sucesso' : 'inativo'}>
                    {crianca.status === 'ATIVO' ? 'Ativa' : 'Desativada'}
                  </Badge>
                </TableCell>
                {(ehGestor || ehCuidador) && (
                  <TableCell>
                    {ehGestor ? (
                      <Button
                        variant="ghost"
                        aria-label={`Editar ${crianca.nome}`}
                        onClick={() => void editar(crianca.id)}
                      >
                        Editar
                      </Button>
                    ) : (
                      <Button
                        variant="ghost"
                        aria-label={`Alterar nível de ${crianca.nome}`}
                        onClick={() =>
                          setNivelDe({
                            id: crianca.id,
                            nome: crianca.nome,
                            nivel: crianca.nivelAlfabetizacao,
                          })
                        }
                      >
                        Alterar nível
                      </Button>
                    )}
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      {lista.data && <Paginacao pagina={pagina} total={lista.data.total} aoMudar={setPagina} />}

      {nivelDe && (
        <Dialog open onOpenChange={(aberto) => !aberto && setNivelDe(null)}>
          <DialogContent showCloseButton={false}>
            <DialogTitle className="text-lg font-medium">Alterar nível</DialogTitle>
            <DialogDescription className="text-base text-foreground">
              {nivelDe.nome}
            </DialogDescription>
            <CampoSelecao
              id="novo-nivel"
              rotulo="Nível de alfabetização *"
              valor={nivelDe.nivel}
              opcoes={opcoes(ROTULO_NIVEL)}
              aoMudar={(valor) => setNivelDe({ ...nivelDe, nivel: valor as Nivel })}
            />
            <DialogFooter>
              <Button variant="outline" onClick={() => setNivelDe(null)}>
                Cancelar
              </Button>
              <Button onClick={() => salvarNivel.mutate()} disabled={salvarNivel.isPending}>
                Salvar
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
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
