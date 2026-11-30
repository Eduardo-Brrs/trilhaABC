import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { Alerta } from '@/components/Alerta';
import { CampoSenha } from '@/components/CampoSenha';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { ERRO_INESPERADO, ErroDaApi } from '@/api/cliente';
import { consultaEu, trocarSenhaInicial } from '@/auth/autenticacao';
import { CAMPO_INCORRETO, CAMPO_OBRIGATORIO, senhaValida } from '@/auth/validacao';

type Campo = 'novaSenha' | 'confirmacao';

// Bloco "Definir nova senha" da Tela 2 do RF15: troca da senha provisória no
// primeiro login (RF-01.9).
export function TrocarSenha() {
  const navegar = useNavigate();
  const queryClient = useQueryClient();
  const [novaSenha, setNovaSenha] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [invalidos, setInvalidos] = useState<Campo[]>([]);
  const [mensagem, setMensagem] = useState<string | null>(null);

  const troca = useMutation({
    mutationFn: () => trocarSenhaInicial(novaSenha, confirmacao),
    onSuccess: () => {
      // Remove o usuário do cache para o loader buscar o novo, já sem a senha
      // provisória.
      queryClient.removeQueries({ queryKey: consultaEu.queryKey });
      void navegar('/');
    },
    onError: (erro) => setMensagem(erro instanceof ErroDaApi ? erro.message : ERRO_INESPERADO),
  });

  function enviar(evento: FormEvent) {
    evento.preventDefault();
    const vazios: Campo[] = [];
    if (!novaSenha) vazios.push('novaSenha');
    if (!confirmacao) vazios.push('confirmacao');
    if (vazios.length > 0) {
      setInvalidos(vazios);
      setMensagem(CAMPO_OBRIGATORIO);
      return;
    }
    if (!senhaValida(novaSenha)) {
      setInvalidos(['novaSenha']);
      setMensagem(CAMPO_INCORRETO);
      return;
    }
    if (novaSenha !== confirmacao) {
      setInvalidos(['confirmacao']);
      setMensagem(CAMPO_INCORRETO);
      return;
    }
    setInvalidos([]);
    setMensagem(null);
    troca.mutate();
  }

  return (
    <div className="min-h-screen">
      <header className="border-b bg-card px-6 py-4">
        <p className="text-lg font-medium">Trilha ABC</p>
      </header>
      <main className="mx-auto max-w-xl space-y-6 p-6">
        <h1 className="text-2xl font-medium">Definir nova senha</h1>
        <form noValidate onSubmit={enviar} className="space-y-4 rounded-xl border bg-card p-4">
          {mensagem && <Alerta>{mensagem}</Alerta>}
          <div className="space-y-2">
            <Label htmlFor="nova-senha">Nova senha *</Label>
            <CampoSenha
              id="nova-senha"
              autoComplete="new-password"
              maxLength={72}
              placeholder="8 a 72 caracteres, com letra e número"
              value={novaSenha}
              onChange={(e) => setNovaSenha(e.target.value)}
              aria-invalid={invalidos.includes('novaSenha')}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="confirmacao">Confirmar nova senha *</Label>
            <CampoSenha
              id="confirmacao"
              autoComplete="new-password"
              maxLength={72}
              value={confirmacao}
              onChange={(e) => setConfirmacao(e.target.value)}
              aria-invalid={invalidos.includes('confirmacao')}
            />
          </div>
          <Button type="submit" disabled={troca.isPending}>
            Salvar senha
          </Button>
        </form>
      </main>
    </div>
  );
}
