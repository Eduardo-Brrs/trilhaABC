import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import {
  acompanhamentoDaCrianca,
  criancasAcompanhadas,
  type AtividadeAcompanhada,
} from '@/api/acompanhamento';
import { Alerta } from '@/components/Alerta';
import { Campo } from '@/components/Campo';
import { CampoSelecao } from '@/components/CampoSelecao';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { dataParaIso, mascararData } from '@/lib/mascaras';
import { CAMPO_INCORRETO } from '@/lib/validacao';

// Mensagens do RF11 e do RF14 do documento de requisitos.
const NENHUMA_REALIZADA = 'Nenhuma atividade realizada';
const EM_DIA = 'Nenhum assunto pendente. Tudo em dia!';
const TODOS = 'TODOS';

/** Data e hora no horário de Brasília (RNF-06). */
const diaMes = (iso: string) =>
  new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    day: '2-digit',
    month: '2-digit',
  }).format(new Date(iso));

/** Segundos em MM:SS. */
const mmss = (s: number) =>
  `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

// Acompanhamento das atividades feitas em casa (RF-10, protótipo do RF11).
export function Acompanhamento() {
  const [criancaId, setCriancaId] = useState('');
  const [inicio, setInicio] = useState('');
  const [fim, setFim] = useState('');
  const [conteudo, setConteudo] = useState(TODOS);
  const [aberta, setAberta] = useState<AtividadeAcompanhada | null>(null);

  const criancas = useQuery({
    queryKey: ['acompanhamento', 'criancas'],
    queryFn: criancasAcompanhadas,
  });
  // O período só vale com as datas completas e existentes.
  const inicioIso = inicio ? dataParaIso(inicio) : null;
  const fimIso = fim ? dataParaIso(fim) : null;
  const periodoInvalido =
    (inicio !== '' && !inicioIso) ||
    (fim !== '' && !fimIso) ||
    (!!inicioIso && !!fimIso && fimIso < inicioIso);
  const dados = useQuery({
    queryKey: ['acompanhamento', criancaId, inicioIso, fimIso, conteudo],
    queryFn: () =>
      acompanhamentoDaCrianca(Number(criancaId), {
        inicio: inicioIso ?? undefined,
        fim: fimIso ?? undefined,
        conteudoId: conteudo === TODOS ? undefined : Number(conteudo),
      }),
    enabled: criancaId !== '' && !periodoInvalido,
  });

  const atividades = dados.data?.atividades ?? [];
  const pendentes = dados.data?.assuntosPendentes ?? [];
  const algumaConcluida = atividades.some((a) => a.situacao === 'CONCLUIDA');

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-medium">Acompanhamento</h1>

      <section
        aria-label="Filtros"
        className="grid grid-cols-4 gap-4 rounded-xl border bg-card p-4"
      >
        <CampoSelecao
          id="crianca"
          rotulo="Criança"
          valor={criancaId}
          marcador="Escolha a criança"
          opcoes={(criancas.data ?? []).map((c) => ({
            valor: String(c.id),
            rotulo: `${c.nome} – ${c.turma}`,
          }))}
          aoMudar={(valor) => {
            setCriancaId(valor);
            setConteudo(TODOS);
          }}
        />
        <Campo id="inicio" rotulo="Período: de">
          <Input
            id="inicio"
            inputMode="numeric"
            placeholder="DD/MM/AAAA"
            value={inicio}
            onChange={(e) => setInicio(mascararData(e.target.value))}
            aria-invalid={inicio !== '' && !inicioIso}
          />
        </Campo>
        <Campo id="fim" rotulo="Período: até">
          <Input
            id="fim"
            inputMode="numeric"
            placeholder="DD/MM/AAAA"
            value={fim}
            onChange={(e) => setFim(mascararData(e.target.value))}
            aria-invalid={fim !== '' && !fimIso}
          />
        </Campo>
        <CampoSelecao
          id="conteudo"
          rotulo="Conteúdo"
          valor={conteudo}
          desabilitado={!dados.data}
          opcoes={[
            { valor: TODOS, rotulo: 'Todos' },
            ...(dados.data?.conteudos ?? []).map((c) => ({ valor: String(c.id), rotulo: c.nome })),
          ]}
          aoMudar={setConteudo}
        />
      </section>
      {periodoInvalido && <Alerta>{CAMPO_INCORRETO}</Alerta>}

      {dados.data && (
        <>
          <div className="rounded-lg border bg-card p-3 text-base">
            <span className="mr-2">Situação dos conteúdos:</span>
            {pendentes.length === 0 ? (
              EM_DIA
            ) : (
              <>
                <Badge variant="aviso">
                  {pendentes.length}{' '}
                  {pendentes.length === 1 ? 'assunto pendente' : 'assuntos pendentes'}
                </Badge>{' '}
                {pendentes.join(', ')}
              </>
            )}
          </div>
          {!algumaConcluida && (
            <p className="text-base text-muted-foreground">{NENHUMA_REALIZADA}</p>
          )}
          <div className="rounded-xl border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Atividade</TableHead>
                  <TableHead>Situação</TableHead>
                  <TableHead>Data</TableHead>
                  <TableHead>Tempo</TableHead>
                  <TableHead>Acertos</TableHead>
                  <TableHead>Atenção</TableHead>
                  <TableHead>Engaj.</TableHead>
                  <TableHead>Interesse</TableHead>
                  <TableHead>Antes / depois</TableHead>
                  <TableHead>Registrado por</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {atividades.map((a) => {
                  const feita = a.situacao === 'CONCLUIDA';
                  return (
                    <TableRow key={a.atividadeId}>
                      <TableCell>
                        {feita ? (
                          <Button
                            variant="ghost"
                            className="h-auto px-0 text-base"
                            onClick={() => setAberta(a)}
                          >
                            {a.titulo}
                          </Button>
                        ) : (
                          a.titulo
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant={feita ? 'sucesso' : 'inativo'}>
                          {feita ? 'Concluída' : 'Não concluída'}
                        </Badge>
                      </TableCell>
                      <TableCell>{a.concluidaEm ? diaMes(a.concluidaEm) : '—'}</TableCell>
                      <TableCell>{a.tempo !== null ? mmss(a.tempo) : '—'}</TableCell>
                      <TableCell>
                        {feita && a.totalQuestoes !== null
                          ? `${a.acertos}/${a.totalQuestoes}`
                          : '—'}
                      </TableCell>
                      <TableCell>{a.atencao ?? '—'}</TableCell>
                      <TableCell>{a.engajamento ?? '—'}</TableCell>
                      <TableCell>{a.interesse ?? '—'}</TableCell>
                      <TableCell>{feita ? `${a.estadoAntes} / ${a.estadoDepois}` : '—'}</TableCell>
                      <TableCell>{a.registradoPor ?? '—'}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </>
      )}

      {aberta && (
        <Dialog open onOpenChange={(estaAberta) => !estaAberta && setAberta(null)}>
          <DialogContent showCloseButton={false}>
            <DialogTitle className="text-lg font-medium">{aberta.titulo}</DialogTitle>
            <DialogDescription className="text-base text-foreground">
              Observações: {aberta.observacoes ?? '—'}
            </DialogDescription>
            <DialogFooter>
              <Button variant="outline" onClick={() => setAberta(null)}>
                Fechar
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
