import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import {
  alterarAtividade,
  buscarAtividade,
  cadastrarAtividade,
  listarAtividades,
  opcoesDeAtividades,
  type FiltrosDeAtividades,
  type Questao,
  type StatusAtividade,
  type Visibilidade,
} from '@/api/atividades';
import { ERRO_INESPERADO, ErroDaApi } from '@/api/cliente';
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
import {
  CONFIRMAR_CANCELAMENTO,
  CONFIRMAR_DESATIVACAO,
  NENHUM_REGISTRO,
  SUCESSO_ALTERACAO,
  SUCESSO_CADASTRO,
  SUCESSO_DESATIVACAO,
  SUCESSO_REATIVACAO,
} from '@/lib/mensagens';
import { ROTULO_FORMATO, type Formato } from '@/lib/rotulos';
import { CAMPO_INCORRETO, CAMPO_OBRIGATORIO } from '@/lib/validacao';

// Mensagens do RF07 do documento de requisitos.
const LINK_INVALIDO = 'Informe um link válido, iniciando com https://';
const SEM_CORRETA = 'Selecione a resposta correta de cada questão';
const REPETIDAS = 'As alternativas de uma questão não podem ser iguais';

interface Formulario {
  titulo: string;
  conteudoId: string;
  formato: Formato | '';
  enunciado: string;
  texto: string;
  linkVideo: string;
  questoes: Questao[];
  duracao: string;
  orientacoes: string;
  visibilidade: Visibilidade | '';
  criancaId: string;
  status: StatusAtividade;
}

const novaQuestao = (): Questao => ({
  pergunta: '',
  alternativas: [
    { texto: '', correta: false },
    { texto: '', correta: false },
  ],
});

const VAZIO: Formulario = {
  titulo: '',
  conteudoId: '',
  formato: '',
  enunciado: '',
  texto: '',
  linkVideo: '',
  questoes: [novaQuestao()],
  duracao: '',
  orientacoes: '',
  visibilidade: '',
  criancaId: '',
  status: 'ATIVA',
};
type CampoDoFormulario = keyof Formulario;

const comparavel = (texto: string) =>
  texto
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .trim()
    .toLowerCase();

// Catálogo de atividades (RF-06, protótipo do RF07). Só o autor altera.
export function Atividades() {
  const queryClient = useQueryClient();
  const [filtros, setFiltros] = useState<FiltrosDeAtividades>({
    titulo: '',
    conteudoId: 'TODOS',
    formato: 'TODOS',
    status: 'ATIVA',
  });
  const [pagina, setPagina] = useState(1);
  const [editando, setEditando] = useState<{
    id: number;
    original: Formulario;
    realizada: boolean;
  } | null>(null);
  const [form, setForm] = useState<Formulario>(VAZIO);
  const [invalidos, setInvalidos] = useState<CampoDoFormulario[]>([]);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);
  const [confirmarDesativacao, setConfirmarDesativacao] = useState(false);
  const [confirmarCancelamento, setConfirmarCancelamento] = useState(false);

  const lista = useQuery({
    queryKey: ['atividades', filtros, pagina],
    queryFn: () => listarAtividades(filtros, pagina),
    placeholderData: keepPreviousData,
  });
  const opcoes = useQuery({ queryKey: ['atividades', 'opcoes'], queryFn: opcoesDeAtividades });

  const original = editando?.original ?? VAZIO;
  const alterado = JSON.stringify(form) !== JSON.stringify(original);
  // RF-06.11: depois da primeira realização, formato e questões ficam travados.
  const travado = editando?.realizada === true;

  function limpar() {
    setEditando(null);
    setForm(VAZIO);
    setInvalidos([]);
    setErro(null);
  }

  const salvar = useMutation({
    mutationFn: async (): Promise<void> => {
      const dados = {
        titulo: form.titulo,
        conteudoId: Number(form.conteudoId),
        formato: form.formato,
        enunciado: form.enunciado,
        texto: form.texto || undefined,
        linkVideo: form.linkVideo || undefined,
        questoes: form.formato === 'QUESTOES' ? form.questoes : [],
        duracaoMinutos: Number(form.duracao),
        orientacoes: form.orientacoes || undefined,
        visibilidade: form.visibilidade,
        criancaId: form.visibilidade === 'EXCLUSIVA' ? Number(form.criancaId) : undefined,
      };
      if (editando) await alterarAtividade(editando.id, { ...dados, status: form.status });
      else await cadastrarAtividade(dados);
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
      await queryClient.invalidateQueries({ queryKey: ['atividades'] });
    },
    onError: (falha) =>
      setErro(falha instanceof ErroDaApi && falha.status !== 404 ? falha.message : ERRO_INESPERADO),
  });

  function falhar(campos: CampoDoFormulario[], mensagem: string): false {
    setInvalidos(campos);
    setErro(mensagem);
    return false;
  }

  function validar(): boolean {
    const vazios: CampoDoFormulario[] = [];
    if (!form.titulo.trim()) vazios.push('titulo');
    if (!form.conteudoId) vazios.push('conteudoId');
    if (!form.formato) vazios.push('formato');
    if (!form.enunciado.trim()) vazios.push('enunciado');
    if (!form.duracao) vazios.push('duracao');
    if (!form.visibilidade) vazios.push('visibilidade');
    if (form.visibilidade === 'EXCLUSIVA' && !form.criancaId) vazios.push('criancaId');
    if ((form.formato === 'TEXTO' || form.formato === 'DINAMICA') && !form.texto.trim()) {
      vazios.push('texto');
    }
    if (form.formato === 'VIDEO' && !form.linkVideo.trim()) vazios.push('linkVideo');
    if (
      form.formato === 'QUESTOES' &&
      form.questoes.some((q) => !q.pergunta.trim() || q.alternativas.some((a) => !a.texto.trim()))
    ) {
      vazios.push('questoes');
    }
    if (vazios.length > 0) return falhar(vazios, CAMPO_OBRIGATORIO);

    const duracao = Number(form.duracao);
    if (
      form.titulo.trim().length < 3 ||
      !Number.isInteger(duracao) ||
      duracao < 1 ||
      duracao > 20
    ) {
      return falhar(form.titulo.trim().length < 3 ? ['titulo'] : ['duracao'], CAMPO_INCORRETO);
    }
    if (form.formato === 'VIDEO' && !form.linkVideo.trim().startsWith('https://')) {
      return falhar(['linkVideo'], LINK_INVALIDO);
    }
    if (form.formato === 'QUESTOES') {
      for (const questao of form.questoes) {
        const textos = questao.alternativas.map((a) => comparavel(a.texto));
        if (new Set(textos).size !== textos.length) return falhar(['questoes'], REPETIDAS);
        if (questao.alternativas.filter((a) => a.correta).length !== 1) {
          return falhar(['questoes'], SEM_CORRETA);
        }
      }
    }
    setInvalidos([]);
    setErro(null);
    return true;
  }

  function enviar(evento: FormEvent) {
    evento.preventDefault();
    setSucesso(null);
    if (!validar()) return;
    if (editando && original.status === 'ATIVA' && form.status === 'DESATIVADA') {
      setConfirmarDesativacao(true);
      return;
    }
    salvar.mutate();
  }

  async function editar(id: number) {
    setSucesso(null);
    try {
      const a = await buscarAtividade(id);
      const carregado: Formulario = {
        titulo: a.titulo,
        conteudoId: String(a.conteudoId),
        formato: a.formato,
        enunciado: a.enunciado,
        texto: a.texto ?? '',
        linkVideo: a.linkVideo ?? '',
        questoes:
          a.questoes.length > 0
            ? a.questoes.map((q) => ({
                id: q.id,
                pergunta: q.pergunta,
                alternativas: q.alternativas.map(({ id: altId, texto, correta }) => ({
                  id: altId,
                  texto,
                  correta,
                })),
              }))
            : [novaQuestao()],
        duracao: String(a.duracaoMinutos),
        orientacoes: a.orientacoes ?? '',
        visibilidade: a.visibilidade,
        criancaId: a.criancaId ? String(a.criancaId) : '',
        status: a.status,
      };
      setEditando({ id, original: carregado, realizada: a.realizada });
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
  const mudarQuestoes = (mudar: (questoes: Questao[]) => Questao[]) =>
    setForm((atual) => ({ ...atual, questoes: mudar(structuredClone(atual.questoes)) }));
  const filtrar = (novos: Partial<FiltrosDeAtividades>) => {
    setFiltros((atual) => ({ ...atual, ...novos }));
    setPagina(1);
  };
  const conteudos = (opcoes.data?.conteudos ?? []).map((c) => ({
    valor: String(c.id),
    rotulo: c.nome,
  }));

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-medium">Atividades</h1>
      {sucesso && <AvisoDeSucesso>{sucesso}</AvisoDeSucesso>}

      <form
        noValidate
        onSubmit={enviar}
        aria-labelledby="titulo-cadastro"
        className="max-w-xl space-y-4 rounded-xl border bg-card p-4"
      >
        <h2 id="titulo-cadastro" className="text-lg font-medium">
          {editando ? 'Alterar atividade' : 'Nova atividade'}
        </h2>
        {erro && <Alerta>{erro}</Alerta>}
        <Campo id="titulo" rotulo="Título *">
          <Input
            id="titulo"
            maxLength={100}
            placeholder="3 a 100 caracteres"
            value={form.titulo}
            onChange={(e) => atualizar('titulo', e.target.value)}
            aria-invalid={invalido('titulo')}
          />
        </Campo>
        <CampoSelecao
          id="conteudo"
          rotulo="Conteúdo *"
          valor={form.conteudoId}
          marcador="Lista da escola"
          opcoes={conteudos}
          aoMudar={(valor) => atualizar('conteudoId', valor)}
          invalido={invalido('conteudoId')}
        />
        <CampoSelecao
          id="formato"
          rotulo="Formato *"
          valor={form.formato}
          marcador="Texto, Questões, Dinâmica ou Vídeo"
          opcoes={(Object.keys(ROTULO_FORMATO) as Formato[]).map((f) => ({
            valor: f,
            rotulo: ROTULO_FORMATO[f],
          }))}
          aoMudar={(valor) => atualizar('formato', valor as Formato)}
          invalido={invalido('formato')}
          desabilitado={travado}
        />
        {travado && (
          <p className="text-sm text-muted-foreground">
            Esta atividade já foi realizada: o formato e as questões não podem ser alterados.
          </p>
        )}
        <Campo id="enunciado" rotulo="Enunciado *">
          <Textarea
            id="enunciado"
            maxLength={300}
            placeholder="Instrução para a criança"
            aria-describedby="contador-enunciado"
            value={form.enunciado}
            onChange={(e) => atualizar('enunciado', e.target.value)}
            aria-invalid={invalido('enunciado')}
          />
          <Contador id="contador-enunciado" valor={form.enunciado} maximo={300} />
        </Campo>

        {(form.formato === 'TEXTO' || form.formato === 'DINAMICA') && (
          <Campo id="texto" rotulo="Texto da atividade *">
            <Textarea
              id="texto"
              maxLength={2000}
              aria-describedby="contador-texto"
              value={form.texto}
              onChange={(e) => atualizar('texto', e.target.value)}
              aria-invalid={invalido('texto')}
            />
            <Contador id="contador-texto" valor={form.texto} maximo={2000} />
          </Campo>
        )}
        {form.formato === 'VIDEO' && (
          <Campo id="link" rotulo="Link do vídeo *">
            <Input
              id="link"
              maxLength={255}
              placeholder="https://..."
              value={form.linkVideo}
              onChange={(e) => atualizar('linkVideo', e.target.value)}
              aria-invalid={invalido('linkVideo')}
            />
          </Campo>
        )}
        {form.formato === 'QUESTOES' && (
          <fieldset className="space-y-4" disabled={travado}>
            <legend className="text-base font-medium">Questões (1 a 5)</legend>
            {form.questoes.map((questao, q) => (
              <div key={q} className="space-y-3 border-t pt-3">
                <Campo id={`pergunta-${q}`} rotulo={`Pergunta ${q + 1} *`}>
                  <Input
                    id={`pergunta-${q}`}
                    maxLength={300}
                    value={questao.pergunta}
                    aria-invalid={invalido('questoes') && !questao.pergunta.trim()}
                    onChange={(e) =>
                      mudarQuestoes((lista) => {
                        lista[q].pergunta = e.target.value;
                        return lista;
                      })
                    }
                  />
                </Campo>
                <div
                  role="radiogroup"
                  aria-label={`Resposta correta da pergunta ${q + 1}`}
                  className="space-y-2"
                >
                  {questao.alternativas.map((alternativa, a) => (
                    <div key={a} className="flex items-center gap-2">
                      <input
                        type="radio"
                        name={`correta-${q}`}
                        aria-label={`Alternativa ${a + 1} é a correta`}
                        className="size-4 accent-primary"
                        checked={alternativa.correta}
                        onChange={() =>
                          mudarQuestoes((lista) => {
                            lista[q].alternativas.forEach((alt, i) => (alt.correta = i === a));
                            return lista;
                          })
                        }
                      />
                      <Input
                        aria-label={`Alternativa ${a + 1} da pergunta ${q + 1}`}
                        maxLength={100}
                        value={alternativa.texto}
                        aria-invalid={invalido('questoes') && !alternativa.texto.trim()}
                        onChange={(e) =>
                          mudarQuestoes((lista) => {
                            lista[q].alternativas[a].texto = e.target.value;
                            return lista;
                          })
                        }
                      />
                    </div>
                  ))}
                </div>
                <div className="flex gap-2">
                  {questao.alternativas.length < 4 && (
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() =>
                        mudarQuestoes((lista) => {
                          lista[q].alternativas.push({ texto: '', correta: false });
                          return lista;
                        })
                      }
                    >
                      + adicionar alternativa (2 a 4)
                    </Button>
                  )}
                </div>
              </div>
            ))}
            {form.questoes.length < 5 && (
              <Button
                type="button"
                variant="ghost"
                onClick={() => mudarQuestoes((lista) => [...lista, novaQuestao()])}
              >
                + adicionar questão
              </Button>
            )}
          </fieldset>
        )}

        <Campo id="duracao" rotulo="Duração estimada (min) *">
          <Input
            id="duracao"
            inputMode="numeric"
            maxLength={2}
            placeholder="1 a 20"
            value={form.duracao}
            onChange={(e) => atualizar('duracao', e.target.value.replace(/\D/g, ''))}
            aria-invalid={invalido('duracao')}
          />
        </Campo>
        <CampoSelecao
          id="visibilidade"
          rotulo="Visibilidade *"
          valor={form.visibilidade}
          marcador="Geral / Exclusiva de uma criança"
          opcoes={[
            { valor: 'GERAL', rotulo: 'Geral' },
            { valor: 'EXCLUSIVA', rotulo: 'Exclusiva de uma criança' },
          ]}
          aoMudar={(valor) => atualizar('visibilidade', valor as Visibilidade)}
          invalido={invalido('visibilidade')}
        />
        {form.visibilidade === 'EXCLUSIVA' && (
          <CampoSelecao
            id="crianca"
            rotulo="Criança *"
            valor={form.criancaId}
            marcador="Crianças vinculadas a você"
            opcoes={(opcoes.data?.criancas ?? []).map((c) => ({
              valor: String(c.id),
              rotulo: c.nome,
            }))}
            aoMudar={(valor) => atualizar('criancaId', valor)}
            invalido={invalido('criancaId')}
          />
        )}

        <h3 className="text-base font-medium">Apoio</h3>
        <Campo id="orientacoes" rotulo="Orientações ao responsável">
          <Textarea
            id="orientacoes"
            maxLength={1000}
            aria-describedby="contador-orientacoes"
            value={form.orientacoes}
            onChange={(e) => atualizar('orientacoes', e.target.value)}
          />
          <Contador id="contador-orientacoes" valor={form.orientacoes} maximo={1000} />
        </Campo>
        <CampoSelecao
          id="status"
          rotulo="Status *"
          valor={form.status}
          opcoes={[
            { valor: 'ATIVA', rotulo: 'Ativa' },
            { valor: 'DESATIVADA', rotulo: 'Desativada' },
          ]}
          aoMudar={(valor) => atualizar('status', valor as StatusAtividade)}
          desabilitado={!editando}
        />
        {!editando && (
          <p className="text-sm text-muted-foreground">Toda atividade começa como Ativa.</p>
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

      <section
        aria-labelledby="titulo-pesquisa"
        className="space-y-4 rounded-xl border bg-card p-4"
      >
        <h2 id="titulo-pesquisa" className="text-lg font-medium">
          Pesquisa
        </h2>
        <div className="grid grid-cols-4 gap-4">
          <Campo id="filtro-titulo" rotulo="Título">
            <Input
              id="filtro-titulo"
              value={filtros.titulo}
              onChange={(e) => filtrar({ titulo: e.target.value })}
            />
          </Campo>
          <CampoSelecao
            id="filtro-conteudo"
            rotulo="Conteúdo"
            valor={filtros.conteudoId}
            opcoes={[{ valor: 'TODOS', rotulo: 'Todos' }, ...conteudos]}
            aoMudar={(valor) => filtrar({ conteudoId: valor })}
          />
          <CampoSelecao
            id="filtro-formato"
            rotulo="Formato"
            valor={filtros.formato}
            opcoes={[
              { valor: 'TODOS', rotulo: 'Todos' },
              ...(Object.keys(ROTULO_FORMATO) as Formato[]).map((f) => ({
                valor: f,
                rotulo: ROTULO_FORMATO[f],
              })),
            ]}
            aoMudar={(valor) => filtrar({ formato: valor as FiltrosDeAtividades['formato'] })}
          />
          <CampoSelecao
            id="filtro-status"
            rotulo="Status"
            valor={filtros.status}
            opcoes={[
              { valor: 'ATIVA', rotulo: 'Ativas' },
              { valor: 'DESATIVADA', rotulo: 'Desativadas' },
              { valor: 'TODAS', rotulo: 'Todas' },
            ]}
            aoMudar={(valor) => filtrar({ status: valor as FiltrosDeAtividades['status'] })}
          />
        </div>
      </section>

      <div className="rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Título</TableHead>
              <TableHead>Conteúdo</TableHead>
              <TableHead>Formato</TableHead>
              <TableHead>Duração</TableHead>
              <TableHead>Visibilidade</TableHead>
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
            {lista.data?.itens.map((atividade) => (
              <TableRow key={atividade.id}>
                <TableCell>{atividade.titulo}</TableCell>
                <TableCell>{atividade.conteudo}</TableCell>
                <TableCell>{ROTULO_FORMATO[atividade.formato]}</TableCell>
                <TableCell>{atividade.duracaoMinutos} min</TableCell>
                <TableCell>
                  {atividade.visibilidade === 'GERAL'
                    ? 'Geral'
                    : `Exclusiva de ${atividade.crianca}`}
                </TableCell>
                <TableCell>
                  <Badge variant={atividade.status === 'ATIVA' ? 'sucesso' : 'inativo'}>
                    {atividade.status === 'ATIVA' ? 'Ativa' : 'Desativada'}
                  </Badge>
                </TableCell>
                <TableCell>
                  {atividade.podeEditar ? (
                    <Button
                      variant="ghost"
                      aria-label={`Editar ${atividade.titulo}`}
                      onClick={() => void editar(atividade.id)}
                    >
                      Editar
                    </Button>
                  ) : null}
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
