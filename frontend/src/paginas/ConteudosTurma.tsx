import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { ERRO_INESPERADO, ErroDaApi } from '@/api/cliente';
import {
  alterarConteudoTurma,
  buscarConteudoTurma,
  cadastrarConteudoTurma,
  excluirConteudoTurma,
  listarConteudosTurma,
  opcoesDeConteudosTurma,
  type FiltrosDeConteudos,
} from '@/api/conteudos-turma';
import { Alerta } from '@/components/Alerta';
import { AvisoDeSucesso } from '@/components/AvisoDeSucesso';
import { Campo } from '@/components/Campo';
import { CampoSelecao } from '@/components/CampoSelecao';
import { Contador } from '@/components/Contador';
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
import { Textarea } from '@/components/ui/textarea';
import { dataParaIso, isoParaData, mascararData } from '@/lib/mascaras';
import {
  CONFIRMAR_CANCELAMENTO,
  NENHUM_REGISTRO,
  SUCESSO_ALTERACAO,
  SUCESSO_CADASTRO,
} from '@/lib/mensagens';
import { ROTULO_SITUACAO, type Situacao } from '@/lib/rotulos';
import { CAMPO_INCORRETO, CAMPO_OBRIGATORIO } from '@/lib/validacao';

// Mensagens do RF10 do documento de requisitos.
const CONFIRMAR_EXCLUSAO =
  'Deseja realmente excluir este conteúdo? As atividades associadas e ainda não realizadas continuarão disponíveis para as crianças, sem associação a conteúdo.';
const EXCLUIDO = 'Conteúdo excluído com sucesso';

const VARIANTE: Record<Situacao, 'sucesso' | 'aviso' | 'inativo'> = {
  PREVISTO: 'aviso',
  EM_ANDAMENTO: 'sucesso',
  ENCERRADO: 'inativo',
};

interface Formulario {
  turmaId: string;
  conteudoId: string;
  dataInicio: string;
  dataTermino: string;
  descricao: string;
}

const VAZIO: Formulario = {
  turmaId: '',
  conteudoId: '',
  dataInicio: '',
  dataTermino: '',
  descricao: '',
};
type CampoDoFormulario = keyof Formulario;

/** AAAA-MM-DD para DD/MM. */
const diaMes = (iso: string) => isoParaData(iso).slice(0, 5);

// Conteúdos das turmas do professor (RF-07, protótipo do RF10).
export function ConteudosTurma() {
  const queryClient = useQueryClient();
  const [filtros, setFiltros] = useState<FiltrosDeConteudos>({
    turmaId: 'TODAS',
    conteudoId: 'TODOS',
    situacao: 'TODAS',
  });
  const [pagina, setPagina] = useState(1);
  const [editando, setEditando] = useState<{ id: number; original: Formulario } | null>(null);
  const [form, setForm] = useState<Formulario>(VAZIO);
  const [invalidos, setInvalidos] = useState<CampoDoFormulario[]>([]);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);
  const [excluindo, setExcluindo] = useState<number | null>(null);
  const [confirmarCancelamento, setConfirmarCancelamento] = useState(false);

  const lista = useQuery({
    queryKey: ['conteudos-turma', filtros, pagina],
    queryFn: () => listarConteudosTurma(filtros, pagina),
    placeholderData: keepPreviousData,
  });
  const opcoes = useQuery({
    queryKey: ['conteudos-turma', 'opcoes'],
    queryFn: opcoesDeConteudosTurma,
  });

  const original = editando?.original ?? VAZIO;
  const alterado = JSON.stringify(form) !== JSON.stringify(original);

  function limpar() {
    setEditando(null);
    setForm(VAZIO);
    setInvalidos([]);
    setErro(null);
  }

  const erroDaApi = (falha: unknown) =>
    falha instanceof ErroDaApi && falha.status !== 404 ? falha.message : ERRO_INESPERADO;

  const salvar = useMutation({
    mutationFn: async (): Promise<void> => {
      const dados = {
        turmaId: Number(form.turmaId),
        conteudoId: Number(form.conteudoId),
        descricao: form.descricao || undefined,
        dataInicio: dataParaIso(form.dataInicio),
        // Vazio: o sistema considera uma semana (RF-07.3).
        dataTermino: form.dataTermino ? dataParaIso(form.dataTermino) : undefined,
      };
      if (editando) await alterarConteudoTurma(editando.id, dados);
      else await cadastrarConteudoTurma(dados);
    },
    onSuccess: async () => {
      const mensagem = editando ? SUCESSO_ALTERACAO : SUCESSO_CADASTRO;
      limpar();
      setSucesso(mensagem);
      await queryClient.invalidateQueries({ queryKey: ['conteudos-turma'] });
    },
    onError: (falha) => setErro(erroDaApi(falha)),
  });

  const excluir = useMutation({
    mutationFn: (id: number) => excluirConteudoTurma(id),
    onSuccess: async () => {
      setSucesso(EXCLUIDO);
      if (editando?.id === excluindo) limpar();
      await queryClient.invalidateQueries({ queryKey: ['conteudos-turma'] });
    },
    onError: (falha) => {
      setSucesso(null);
      setErro(erroDaApi(falha));
    },
  });

  function validar(): boolean {
    const vazios: CampoDoFormulario[] = [];
    if (!form.turmaId) vazios.push('turmaId');
    if (!form.conteudoId) vazios.push('conteudoId');
    if (!form.dataInicio) vazios.push('dataInicio');
    if (vazios.length > 0) {
      setInvalidos(vazios);
      setErro(CAMPO_OBRIGATORIO);
      return false;
    }
    const incorretos: CampoDoFormulario[] = [];
    const inicio = dataParaIso(form.dataInicio);
    const termino = form.dataTermino ? dataParaIso(form.dataTermino) : null;
    if (!inicio) incorretos.push('dataInicio');
    if (form.dataTermino && (!termino || (inicio && termino < inicio))) {
      incorretos.push('dataTermino');
    }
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
    if (validar()) salvar.mutate();
  }

  async function editar(id: number) {
    setSucesso(null);
    try {
      const c = await buscarConteudoTurma(id);
      const carregado: Formulario = {
        turmaId: String(c.turmaId),
        conteudoId: String(c.conteudoId),
        dataInicio: isoParaData(c.dataInicio),
        dataTermino: isoParaData(c.dataTermino),
        descricao: c.descricao ?? '',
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
  const filtrar = (novos: Partial<FiltrosDeConteudos>) => {
    setFiltros((atual) => ({ ...atual, ...novos }));
    setPagina(1);
  };
  const turmas = (opcoes.data?.turmas ?? []).map((t) => ({ valor: String(t.id), rotulo: t.nome }));
  const conteudos = (opcoes.data?.conteudos ?? []).map((c) => ({
    valor: String(c.id),
    rotulo: c.nome,
  }));

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-medium">Conteúdos da turma</h1>
      {sucesso && <AvisoDeSucesso>{sucesso}</AvisoDeSucesso>}

      <form
        noValidate
        onSubmit={enviar}
        aria-labelledby="titulo-cadastro"
        className="max-w-xl space-y-4 rounded-xl border bg-card p-4"
      >
        <h2 id="titulo-cadastro" className="text-lg font-medium">
          {editando ? 'Alterar conteúdo' : 'Novo conteúdo'}
        </h2>
        {erro && <Alerta>{erro}</Alerta>}
        <CampoSelecao
          id="turma"
          rotulo="Turma *"
          valor={form.turmaId}
          marcador="Turmas do professor"
          opcoes={turmas}
          aoMudar={(valor) => atualizar('turmaId', valor)}
          invalido={invalido('turmaId')}
        />
        <CampoSelecao
          id="conteudo"
          rotulo="Conteúdo *"
          valor={form.conteudoId}
          marcador="Lista da escola"
          opcoes={conteudos}
          aoMudar={(valor) => atualizar('conteudoId', valor)}
          invalido={invalido('conteudoId')}
        />
        <Campo id="data-inicio" rotulo="Data de início *">
          <Input
            id="data-inicio"
            inputMode="numeric"
            placeholder="DD/MM/AAAA"
            value={form.dataInicio}
            onChange={(e) => atualizar('dataInicio', mascararData(e.target.value))}
            aria-invalid={invalido('dataInicio')}
          />
        </Campo>
        <Campo id="data-termino" rotulo="Término previsto">
          <Input
            id="data-termino"
            inputMode="numeric"
            placeholder="DD/MM/AAAA"
            aria-describedby="dica-termino"
            value={form.dataTermino}
            onChange={(e) => atualizar('dataTermino', mascararData(e.target.value))}
            aria-invalid={invalido('dataTermino')}
          />
          <p id="dica-termino" className="text-sm text-muted-foreground">
            Vazio = 1 semana
          </p>
        </Campo>
        <Campo id="descricao" rotulo="Descrição">
          <Textarea
            id="descricao"
            maxLength={500}
            placeholder="Ex.: Soma e subtração até 10"
            aria-describedby="contador-descricao"
            value={form.descricao}
            onChange={(e) => atualizar('descricao', e.target.value)}
          />
          <Contador id="contador-descricao" valor={form.descricao} maximo={500} />
        </Campo>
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

      <section
        aria-labelledby="titulo-pesquisa"
        className="space-y-4 rounded-xl border bg-card p-4"
      >
        <h2 id="titulo-pesquisa" className="text-lg font-medium">
          Pesquisa
        </h2>
        <div className="grid grid-cols-3 gap-4">
          <CampoSelecao
            id="filtro-turma"
            rotulo="Turma"
            valor={filtros.turmaId}
            opcoes={[{ valor: 'TODAS', rotulo: 'Todas' }, ...turmas]}
            aoMudar={(valor) => filtrar({ turmaId: valor })}
          />
          <CampoSelecao
            id="filtro-conteudo"
            rotulo="Conteúdo"
            valor={filtros.conteudoId}
            opcoes={[{ valor: 'TODOS', rotulo: 'Todos' }, ...conteudos]}
            aoMudar={(valor) => filtrar({ conteudoId: valor })}
          />
          <CampoSelecao
            id="filtro-situacao"
            rotulo="Situação"
            valor={filtros.situacao}
            opcoes={[
              { valor: 'TODAS', rotulo: 'Todas' },
              ...(Object.keys(ROTULO_SITUACAO) as Situacao[]).map((s) => ({
                valor: s,
                rotulo: ROTULO_SITUACAO[s],
              })),
            ]}
            aoMudar={(valor) => filtrar({ situacao: valor as FiltrosDeConteudos['situacao'] })}
          />
        </div>
      </section>

      <div className="rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Conteúdo</TableHead>
              <TableHead>Descrição</TableHead>
              <TableHead>Período</TableHead>
              <TableHead>Situação</TableHead>
              <TableHead>Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {lista.data?.itens.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} className="text-muted-foreground">
                  {NENHUM_REGISTRO}
                </TableCell>
              </TableRow>
            )}
            {lista.data?.itens.map((c) => (
              <TableRow key={c.id}>
                <TableCell>{c.conteudo}</TableCell>
                <TableCell>{c.descricao ?? '—'}</TableCell>
                <TableCell>
                  {diaMes(c.dataInicio)} a {diaMes(c.dataTermino)}
                </TableCell>
                <TableCell>
                  <Badge variant={VARIANTE[c.situacao]}>{ROTULO_SITUACAO[c.situacao]}</Badge>
                </TableCell>
                <TableCell className="space-x-1">
                  <Button
                    variant="ghost"
                    aria-label={`Editar ${c.conteudo}`}
                    onClick={() => void editar(c.id)}
                  >
                    Editar
                  </Button>
                  <Button
                    variant="ghost"
                    aria-label={`Excluir ${c.conteudo}`}
                    onClick={() => {
                      setSucesso(null);
                      setErro(null);
                      setExcluindo(c.id);
                    }}
                  >
                    Excluir
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      {lista.data && <Paginacao pagina={pagina} total={lista.data.total} aoMudar={setPagina} />}

      <DialogoDeConfirmacao
        aberto={excluindo !== null}
        mensagem={CONFIRMAR_EXCLUSAO}
        aoConfirmar={() => {
          const id = excluindo!;
          setExcluindo(null);
          excluir.mutate(id);
        }}
        aoCancelar={() => setExcluindo(null)}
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
