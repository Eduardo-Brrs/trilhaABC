import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useLocation } from 'react-router';
import { atividadesPendentes, criancasDoResponsavel } from '@/api/realizacoes';
import { AvisoDeSucesso } from '@/components/AvisoDeSucesso';
import { CampoSelecao } from '@/components/CampoSelecao';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { NENHUM_REGISTRO } from '@/lib/mensagens';
import { ROTULO_FORMATO } from '@/lib/rotulos';

// Escolha da criança e das atividades pendentes (RF-09.1). A realização
// em si acontece em tela cheia (RealizarAtividade).
export function Realizar() {
  const local = useLocation();
  const sucesso = (local.state as { sucesso?: string } | null)?.sucesso;
  const criancas = useQuery({
    queryKey: ['realizacoes', 'criancas'],
    queryFn: criancasDoResponsavel,
  });
  const [escolhida, setEscolhida] = useState('');
  // Com uma criança só, ela já vem escolhida.
  const criancaId = escolhida || (criancas.data?.length === 1 ? String(criancas.data[0].id) : '');
  const atividades = useQuery({
    queryKey: ['realizacoes', 'atividades', criancaId],
    queryFn: () => atividadesPendentes(Number(criancaId)),
    enabled: criancaId !== '',
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-medium">Realizar atividades</h1>
      {sucesso && <AvisoDeSucesso>{sucesso}</AvisoDeSucesso>}
      {(criancas.data?.length ?? 0) > 1 && (
        <div className="max-w-xl">
          <CampoSelecao
            id="crianca"
            rotulo="Criança"
            valor={criancaId}
            marcador="Escolha a criança"
            opcoes={(criancas.data ?? []).map((c) => ({ valor: String(c.id), rotulo: c.nome }))}
            aoMudar={setEscolhida}
          />
        </div>
      )}
      {criancaId && (
        <div className="rounded-xl border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Atividade</TableHead>
                <TableHead>Formato</TableHead>
                <TableHead>Duração</TableHead>
                <TableHead>Conteúdo da turma</TableHead>
                <TableHead>Ação</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {atividades.data?.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-muted-foreground">
                    {NENHUM_REGISTRO}
                  </TableCell>
                </TableRow>
              )}
              {atividades.data?.map((a) => (
                <TableRow key={a.atividadeId}>
                  <TableCell>{a.titulo}</TableCell>
                  <TableCell>{ROTULO_FORMATO[a.formato]}</TableCell>
                  <TableCell>{a.duracaoMinutos} min</TableCell>
                  <TableCell>{a.conteudoTurma ?? '—'}</TableCell>
                  <TableCell>
                    <Button asChild variant="ghost">
                      <Link
                        to={`/realizar/${criancaId}/${a.atividadeId}`}
                        aria-label={`Realizar ${a.titulo}`}
                      >
                        Realizar
                      </Link>
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
