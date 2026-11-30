import type { Formato } from '@/lib/rotulos';
import { api } from './cliente';
import type { Opcao } from './profissionais';
import type { CriancaDaLista } from './vinculos';

export interface AtividadePendente {
  atividadeId: number;
  titulo: string;
  formato: Formato;
  duracaoMinutos: number;
  conteudoTurma: string | null;
}

export interface AtividadeParaRealizar {
  id: number;
  titulo: string;
  formato: Formato;
  enunciado: string;
  texto: string | null;
  linkVideo: string | null;
  orientacoes: string | null;
  duracaoMinutos: number;
  questoes: { id: number; pergunta: string; alternativas: { id: number; texto: string }[] }[];
}

export interface Resposta {
  questaoId: number;
  alternativaId: number;
}

const base = (criancaId: number, atividadeId: number) =>
  `/realizacoes/criancas/${criancaId}/atividades/${atividadeId}`;

export function criancasDoResponsavel(): Promise<CriancaDaLista[]> {
  return api('/realizacoes/criancas');
}

export function atividadesPendentes(criancaId: number): Promise<AtividadePendente[]> {
  return api(`/realizacoes/criancas/${criancaId}/atividades`);
}

export function estadosDaCrianca(): Promise<Opcao[]> {
  return api('/realizacoes/estados');
}

export function abrirAtividade(
  criancaId: number,
  atividadeId: number,
): Promise<AtividadeParaRealizar> {
  return api(base(criancaId, atividadeId));
}

export function conferirAcertos(
  criancaId: number,
  atividadeId: number,
  respostas: Resposta[],
): Promise<{ acertos: number; total: number } | undefined> {
  return api(`${base(criancaId, atividadeId)}/acertos`, {
    method: 'POST',
    body: JSON.stringify({ respostas }),
  });
}

export function registrarRealizacao(
  criancaId: number,
  atividadeId: number,
  dados: unknown,
): Promise<{ id: number }> {
  return api(base(criancaId, atividadeId), { method: 'POST', body: JSON.stringify(dados) });
}
