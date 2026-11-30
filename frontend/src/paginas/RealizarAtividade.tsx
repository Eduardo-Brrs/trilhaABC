import { useMutation, useQuery, useSuspenseQuery } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { useNavigate, useParams } from 'react-router';
import { ERRO_INESPERADO, ErroDaApi } from '@/api/cliente';
import {
  abrirAtividade,
  conferirAcertos,
  estadosDaCrianca,
  registrarRealizacao,
  type Resposta,
} from '@/api/realizacoes';
import { consultaEu } from '@/auth/autenticacao';
import { Alerta } from '@/components/Alerta';
import { CampoSelecao } from '@/components/CampoSelecao';
import { Contador } from '@/components/Contador';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { CAMPO_OBRIGATORIO } from '@/lib/validacao';

// Mensagens do RF09 do documento de requisitos.
const PREPARACAO = 'Confirme que a criança está preparada para iniciar a atividade';
const REGISTRADA = 'Atividade registrada com sucesso';

type Etapa = 'preparacao' | 'atividade' | 'feedback';
type Escala = 'atencao' | 'engajamento' | 'interesse';
const ESCALAS: [Escala, string][] = [
  ['atencao', 'Nível de atenção'],
  ['engajamento', 'Engajamento'],
  ['interesse', 'Interesse em continuar'],
];

/** Segundos em HH:MM:SS. */
function hhmmss(segundos: number): string {
  const partes = [Math.floor(segundos / 3600), Math.floor((segundos % 3600) / 60), segundos % 60];
  return partes.map((n) => String(n).padStart(2, '0')).join(':');
}

// Realização da atividade (RF-09, protótipos do RF09): tela cheia, sem menu
// (design.md, seção 6.2). Sem cronômetro e sem feedback de certo ou errado
// por questão (design.md, seção 12).
export function RealizarAtividade() {
  const { criancaId, atividadeId } = useParams();
  const crianca = Number(criancaId);
  const id = Number(atividadeId);
  const navegar = useNavigate();
  const { data: eu } = useSuspenseQuery(consultaEu);
  const atividade = useQuery({
    queryKey: ['realizacoes', 'abrir', crianca, id],
    queryFn: () => abrirAtividade(crianca, id),
  });
  const estados = useQuery({ queryKey: ['realizacoes', 'estados'], queryFn: estadosDaCrianca });

  const [etapa, setEtapa] = useState<Etapa>('preparacao');
  const [preparada, setPreparada] = useState(false);
  const [inicio, setInicio] = useState<Date | null>(null);
  const [fim, setFim] = useState<Date | null>(null);
  const [questao, setQuestao] = useState(0);
  const [respostas, setRespostas] = useState(new Map<number, number>());
  const [acertos, setAcertos] = useState<{ acertos: number; total: number } | null>(null);
  const [notas, setNotas] = useState<Partial<Record<Escala, number>>>({});
  const [estadoAntes, setEstadoAntes] = useState('');
  const [estadoDepois, setEstadoDepois] = useState('');
  const [observacoes, setObservacoes] = useState('');
  const [erro, setErro] = useState<string | null>(null);

  const listaDeRespostas = (): Resposta[] =>
    [...respostas].map(([questaoId, alternativaId]) => ({ questaoId, alternativaId }));
  const mensagemDe = (falha: unknown) =>
    falha instanceof ErroDaApi && falha.status !== 404 ? falha.message : ERRO_INESPERADO;

  const concluir = useMutation({
    mutationFn: () => conferirAcertos(crianca, id, listaDeRespostas()),
    onSuccess: (resultado) => {
      setAcertos(resultado ?? null);
      setFim(new Date());
      setEtapa('feedback');
    },
    onError: (falha) => setErro(mensagemDe(falha)),
  });

  const registrar = useMutation({
    mutationFn: () =>
      registrarRealizacao(crianca, id, {
        preparacaoConfirmada: preparada,
        iniciadaEm: inicio!.toISOString(),
        respostas: listaDeRespostas(),
        atencao: notas.atencao,
        engajamento: notas.engajamento,
        interesse: notas.interesse,
        estadoAntesId: Number(estadoAntes),
        estadoDepoisId: Number(estadoDepois),
        observacoes: observacoes || undefined,
      }),
    onSuccess: () => navegar('/realizar', { state: { sucesso: REGISTRADA } }),
    onError: (falha) => setErro(mensagemDe(falha)),
  });

  function iniciar() {
    if (!preparada) return setErro(PREPARACAO);
    setErro(null);
    setInicio(new Date());
    setEtapa('atividade');
  }

  function enviarFeedback() {
    const completo =
      ESCALAS.every(([chave]) => notas[chave] !== undefined) && estadoAntes && estadoDepois;
    if (!completo) return setErro(CAMPO_OBRIGATORIO);
    setErro(null);
    registrar.mutate();
  }

  if (!atividade.data) {
    return (
      <Moldura titulo="" aoSair={() => navegar('/realizar')}>
        {atividade.isError ? (
          <Alerta>{ERRO_INESPERADO}</Alerta>
        ) : (
          <p className="text-xl">Carregando…</p>
        )}
      </Moldura>
    );
  }
  const a = atividade.data;
  const atual = a.questoes[questao];

  return (
    <Moldura
      titulo={a.titulo}
      progresso={
        etapa === 'atividade' && a.formato === 'QUESTOES'
          ? `Questão ${questao + 1} de ${a.questoes.length}`
          : undefined
      }
      aoSair={() => navegar('/realizar')}
    >
      {erro && <Alerta>{erro}</Alerta>}

      {etapa === 'preparacao' && (
        <section aria-label="Preparação" className="max-w-xl space-y-6">
          <p className="text-xl">{a.enunciado}</p>
          {a.orientacoes && (
            <div className="space-y-2 rounded-xl border bg-card p-4">
              <h2 className="text-lg font-medium">Orientações ao responsável</h2>
              <p className="text-base">{a.orientacoes}</p>
            </div>
          )}
          <div className="flex items-center gap-3">
            <Checkbox
              id="preparada"
              checked={preparada}
              onCheckedChange={(marcado) => setPreparada(marcado === true)}
            />
            <Label htmlFor="preparada" className="text-xl font-normal">
              A criança está sentada, sem distrações e pronta para começar
            </Label>
          </div>
          <Button className="h-14 px-6 text-xl" onClick={iniciar}>
            Iniciar atividade
          </Button>
        </section>
      )}

      {etapa === 'atividade' && (
        <section aria-label="Atividade" className="space-y-8 font-atividade">
          <p className="text-xl">{a.enunciado}</p>
          {a.formato === 'QUESTOES' && atual && (
            <>
              <h2 className="text-3xl leading-snug">{atual.pergunta}</h2>
              <div role="radiogroup" aria-label={atual.pergunta} className="grid grid-cols-2 gap-4">
                {atual.alternativas.map((alt) => {
                  const marcada = respostas.get(atual.id) === alt.id;
                  return (
                    <button
                      key={alt.id}
                      type="button"
                      role="radio"
                      aria-checked={marcada}
                      onClick={() => setRespostas((r) => new Map(r).set(atual.id, alt.id))}
                      className={`min-h-24 rounded-xl bg-card p-4 text-3xl focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none ${
                        marcada ? 'border-[3px] border-primary' : 'border-2'
                      }`}
                    >
                      {alt.texto}
                    </button>
                  );
                })}
              </div>
            </>
          )}
          {(a.formato === 'TEXTO' || a.formato === 'DINAMICA') && (
            <p className="text-2xl leading-relaxed whitespace-pre-line">{a.texto}</p>
          )}
          {a.formato === 'VIDEO' && a.linkVideo && (
            <Button asChild variant="outline" className="h-14 px-6 text-xl">
              <a href={a.linkVideo} target="_blank" rel="noopener noreferrer">
                Abrir vídeo
              </a>
            </Button>
          )}
          <div className="flex justify-end gap-3">
            {a.formato === 'QUESTOES' && (
              <>
                <Button
                  variant="outline"
                  className="h-14 px-6 text-xl"
                  disabled={questao === 0}
                  onClick={() => setQuestao((q) => q - 1)}
                >
                  Questão anterior
                </Button>
                <Button
                  variant="outline"
                  className="h-14 px-6 text-xl"
                  disabled={questao === a.questoes.length - 1}
                  onClick={() => setQuestao((q) => q + 1)}
                >
                  Próxima questão
                </Button>
              </>
            )}
            <Button
              className="h-14 px-6 text-xl"
              disabled={concluir.isPending}
              onClick={() => concluir.mutate()}
            >
              Concluir atividade
            </Button>
          </div>
        </section>
      )}

      {etapa === 'feedback' && inicio && fim && (
        <section aria-labelledby="titulo-feedback" className="max-w-3xl space-y-6">
          <h2 id="titulo-feedback" className="text-2xl font-medium">
            Como foi a atividade?
          </h2>
          <div className="grid grid-cols-3 gap-4">
            <Resumo
              rotulo="Tempo"
              valor={hhmmss(Math.round((fim.getTime() - inicio.getTime()) / 1000))}
            />
            {acertos && (
              <Resumo rotulo="Acertos" valor={`${acertos.acertos} de ${acertos.total}`} />
            )}
            <Resumo rotulo="Registrado por" valor={eu.nome} />
          </div>
          {ESCALAS.map(([chave, rotulo]) => (
            <fieldset key={chave} className="space-y-2">
              <legend className="text-sm font-medium">{rotulo} *</legend>
              <div role="radiogroup" aria-label={rotulo} className="flex gap-2">
                {[1, 2, 3, 4, 5].map((n) => (
                  <Button
                    key={n}
                    type="button"
                    role="radio"
                    aria-checked={notas[chave] === n}
                    aria-label={`${rotulo}: ${n}`}
                    variant={notas[chave] === n ? 'default' : 'outline'}
                    className="size-10 text-base"
                    onClick={() => setNotas((atual) => ({ ...atual, [chave]: n }))}
                  >
                    {n}
                  </Button>
                ))}
              </div>
              <p className="text-sm text-muted-foreground">1 = muito baixo · 5 = muito alto</p>
            </fieldset>
          ))}
          <div className="grid grid-cols-2 gap-4">
            <CampoSelecao
              id="estado-antes"
              rotulo="Estado antes da atividade *"
              valor={estadoAntes}
              opcoes={(estados.data ?? []).map((e) => ({ valor: String(e.id), rotulo: e.nome }))}
              aoMudar={setEstadoAntes}
            />
            <CampoSelecao
              id="estado-depois"
              rotulo="Estado depois da atividade *"
              valor={estadoDepois}
              opcoes={(estados.data ?? []).map((e) => ({ valor: String(e.id), rotulo: e.nome }))}
              aoMudar={setEstadoDepois}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="observacoes">Observações</Label>
            <Textarea
              id="observacoes"
              maxLength={500}
              aria-describedby="contador-observacoes"
              value={observacoes}
              onChange={(e) => setObservacoes(e.target.value)}
            />
            <Contador id="contador-observacoes" valor={observacoes} maximo={500} />
          </div>
          <div className="flex justify-end">
            <Button onClick={enviarFeedback} disabled={registrar.isPending}>
              Registrar
            </Button>
          </div>
        </section>
      )}
    </Moldura>
  );
}

/** Topo mínimo da tela da criança: título, progresso e um "Sair" discreto. */
function Moldura({
  titulo,
  progresso,
  aoSair,
  children,
}: {
  titulo: string;
  progresso?: string;
  aoSair: () => void;
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen">
      <header className="flex items-center justify-between border-b bg-card px-6 py-4">
        <div>
          <h1 className="text-2xl font-medium">{titulo}</h1>
          {progresso && <p className="text-lg text-muted-foreground">{progresso}</p>}
        </div>
        <Button variant="ghost" onClick={aoSair}>
          Sair
        </Button>
      </header>
      <main className="mx-auto max-w-5xl space-y-6 p-6">{children}</main>
    </div>
  );
}

function Resumo({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <div className="rounded-xl border bg-card p-4">
      <p className="text-sm text-muted-foreground">{rotulo}</p>
      <p className="text-2xl font-medium">{valor}</p>
    </div>
  );
}
