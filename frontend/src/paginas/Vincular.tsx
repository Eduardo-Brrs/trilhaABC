import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ERRO_INESPERADO, ErroDaApi } from '@/api/cliente';
import {
  criancasDoCuidador,
  painelDaCrianca,
  removerVinculo,
  vincularAtividades,
} from '@/api/vinculos';
import { Alerta } from '@/components/Alerta';
import { AvisoDeSucesso } from '@/components/AvisoDeSucesso';
import { CampoSelecao } from '@/components/CampoSelecao';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { isoParaData } from '@/lib/mascaras';
import { ROTULO_FORMATO, type Formato } from '@/lib/rotulos';

// Mensagens do RF18 do documento de requisitos.
const SELECIONE = 'Selecione ao menos uma atividade';
const VINCULADAS = 'Atividades vinculadas com sucesso';
const NENHUM = 'NENHUM';

// Vinculação de atividades à criança (RF-08, protótipo do RF18).
export function Vincular() {
  const queryClient = useQueryClient();
  const [criancaId, setCriancaId] = useState('');
  const [conteudoTurma, setConteudoTurma] = useState(NENHUM);
  const [conteudoId, setConteudoId] = useState<number | undefined>();
  const [formato, setFormato] = useState<Formato | 'TODOS'>('TODOS');
  const [marcadas, setMarcadas] = useState<number[]>([]);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);

  const criancas = useQuery({ queryKey: ['vinculos', 'criancas'], queryFn: criancasDoCuidador });
  const painel = useQuery({
    queryKey: ['vinculos', criancaId, conteudoId, formato],
    queryFn: () =>
      painelDaCrianca(Number(criancaId), {
        conteudoId,
        formato: formato === 'TODOS' ? undefined : formato,
      }),
    enabled: criancaId !== '',
  });

  const mensagemDe = (falha: unknown) =>
    falha instanceof ErroDaApi && falha.status !== 404 ? falha.message : ERRO_INESPERADO;
  const atualizar = () => queryClient.invalidateQueries({ queryKey: ['vinculos', criancaId] });

  const vincular = useMutation({
    mutationFn: () =>
      vincularAtividades(
        Number(criancaId),
        marcadas,
        conteudoTurma === NENHUM ? null : Number(conteudoTurma),
      ),
    onSuccess: async () => {
      setMarcadas([]);
      setErro(null);
      setSucesso(VINCULADAS);
      await atualizar();
    },
    onError: (falha) => setErro(mensagemDe(falha)),
  });

  const remover = useMutation({
    mutationFn: removerVinculo,
    onSuccess: atualizar,
    onError: (falha) => setErro(mensagemDe(falha)),
  });

  function escolherConteudo(valor: string) {
    setConteudoTurma(valor);
    // O catálogo é filtrado pelo mesmo Conteúdo; o filtro pode ser retirado.
    const escolhido = painel.data?.conteudos.find((c) => String(c.id) === valor);
    setConteudoId(escolhido?.conteudoId);
  }

  function enviar() {
    setSucesso(null);
    if (marcadas.length === 0) return setErro(SELECIONE);
    vincular.mutate();
  }

  const nome = painel.data?.crianca.nome;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-medium">Vincular atividades</h1>
      {sucesso && <AvisoDeSucesso>{sucesso}</AvisoDeSucesso>}
      {erro && <Alerta>{erro}</Alerta>}

      <section
        aria-label="Escolha"
        className="grid grid-cols-3 gap-4 rounded-xl border bg-card p-4"
      >
        <CampoSelecao
          id="crianca"
          rotulo="Criança *"
          valor={criancaId}
          marcador="Crianças vinculadas a você"
          opcoes={(criancas.data ?? []).map((c) => ({ valor: String(c.id), rotulo: c.nome }))}
          aoMudar={(valor) => {
            setCriancaId(valor);
            setConteudoTurma(NENHUM);
            setConteudoId(undefined);
            setMarcadas([]);
            setErro(null);
            setSucesso(null);
          }}
        />
        <CampoSelecao
          id="conteudo-turma"
          rotulo="Conteúdo da turma"
          valor={conteudoTurma}
          desabilitado={!painel.data}
          opcoes={[
            { valor: NENHUM, rotulo: 'Sem conteúdo associado' },
            ...(painel.data?.conteudos ?? []).map((c) => ({
              valor: String(c.id),
              rotulo: `${c.conteudo} · ${isoParaData(c.dataInicio).slice(0, 5)} a ${isoParaData(c.dataTermino).slice(0, 5)}`,
            })),
          ]}
          aoMudar={escolherConteudo}
        />
        <CampoSelecao
          id="formato"
          rotulo="Formato"
          valor={formato}
          desabilitado={!painel.data}
          opcoes={[
            { valor: 'TODOS', rotulo: 'Todos' },
            ...(Object.keys(ROTULO_FORMATO) as Formato[]).map((f) => ({
              valor: f,
              rotulo: ROTULO_FORMATO[f],
            })),
          ]}
          aoMudar={(valor) => setFormato(valor as Formato | 'TODOS')}
        />
      </section>

      {painel.data && (
        <div className="grid grid-cols-5 gap-6">
          <section
            aria-labelledby="titulo-catalogo"
            className="col-span-2 space-y-4 rounded-xl border bg-card p-4"
          >
            <h2 id="titulo-catalogo" className="text-lg font-medium">
              Catálogo (atividades ativas)
            </h2>
            {conteudoId && (
              <Button variant="ghost" onClick={() => setConteudoId(undefined)}>
                Mostrar todos os conteúdos
              </Button>
            )}
            {painel.data.catalogo.length === 0 && (
              <p className="text-muted-foreground">Nenhum registro encontrado</p>
            )}
            {painel.data.catalogo.map((a) => (
              <div key={a.id} className="flex items-center gap-2">
                <Checkbox
                  id={`atividade-${a.id}`}
                  checked={marcadas.includes(a.id)}
                  onCheckedChange={(marcado) =>
                    setMarcadas((atual) =>
                      marcado ? [...atual, a.id] : atual.filter((id) => id !== a.id),
                    )
                  }
                />
                <Label htmlFor={`atividade-${a.id}`} className="text-base font-normal">
                  {a.titulo}
                  {a.exclusiva && ` (exclusiva de ${nome})`} · {ROTULO_FORMATO[a.formato]} ·{' '}
                  {a.duracaoMinutos} min
                </Label>
              </div>
            ))}
            <Button onClick={enviar} disabled={vincular.isPending}>
              Vincular selecionadas
            </Button>
          </section>

          <section
            aria-labelledby="titulo-vinculadas"
            className="col-span-3 space-y-4 rounded-xl border bg-card p-4"
          >
            <h2 id="titulo-vinculadas" className="text-lg font-medium">
              Já vinculadas a {nome}
            </h2>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Atividade</TableHead>
                  <TableHead>Conteúdo da turma</TableHead>
                  <TableHead>Situação</TableHead>
                  <TableHead>Ação</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {painel.data.vinculos.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={4} className="text-muted-foreground">
                      Nenhum registro encontrado
                    </TableCell>
                  </TableRow>
                )}
                {painel.data.vinculos.map((v) => (
                  <TableRow key={v.id}>
                    <TableCell>{v.atividade}</TableCell>
                    <TableCell>{v.conteudoTurma ?? '—'}</TableCell>
                    <TableCell>
                      <Badge variant={v.situacao === 'CONCLUIDA' ? 'sucesso' : 'inativo'}>
                        {v.situacao === 'CONCLUIDA' ? 'Concluída' : 'Não realizada'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {v.situacao === 'NAO_REALIZADA' ? (
                        <Button
                          variant="ghost"
                          aria-label={`Remover ${v.atividade}`}
                          onClick={() => {
                            setSucesso(null);
                            remover.mutate(v.id);
                          }}
                        >
                          Remover
                        </Button>
                      ) : (
                        '—'
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </section>
        </div>
      )}
    </div>
  );
}
