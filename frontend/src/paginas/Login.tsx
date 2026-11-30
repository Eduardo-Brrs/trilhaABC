import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { Alerta } from '@/components/Alerta';
import { CampoSenha } from '@/components/CampoSenha';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ERRO_INESPERADO, ErroDaApi } from '@/api/cliente';
import { consultaEu, entrar } from '@/auth/autenticacao';
import { CAMPO_INCORRETO, CAMPO_OBRIGATORIO, emailValido } from '@/auth/validacao';

type Campo = 'email' | 'senha';

// Tela 1 – Login do RF15, sem "Esqueci minha senha" e sem "Sou escola", que
// estão fora do escopo (Spec 0003).
export function Login() {
  const navegar = useNavigate();
  const queryClient = useQueryClient();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [invalidos, setInvalidos] = useState<Campo[]>([]);
  const [mensagem, setMensagem] = useState<string | null>(null);

  const login = useMutation({
    mutationFn: () => entrar(email.trim(), senha),
    onSuccess: (usuario) => {
      queryClient.setQueryData(consultaEu.queryKey, usuario);
      void navegar(usuario.deveTrocarSenha ? '/trocar-senha' : '/');
    },
    onError: (erro) => setMensagem(erro instanceof ErroDaApi ? erro.message : ERRO_INESPERADO),
  });

  function enviar(evento: FormEvent) {
    evento.preventDefault();
    const vazios: Campo[] = [];
    if (!email.trim()) vazios.push('email');
    if (!senha) vazios.push('senha');
    if (vazios.length > 0) {
      setInvalidos(vazios);
      setMensagem(CAMPO_OBRIGATORIO);
      return;
    }
    if (!emailValido(email.trim())) {
      setInvalidos(['email']);
      setMensagem(CAMPO_INCORRETO);
      return;
    }
    setInvalidos([]);
    setMensagem(null);
    login.mutate();
  }

  return (
    <div className="min-h-screen">
      <header className="border-b bg-card px-6 py-4">
        <p className="text-lg font-medium">Trilha ABC</p>
      </header>
      <main className="mx-auto max-w-xl space-y-6 p-6">
        <h1 className="text-2xl font-medium">Entrar</h1>
        <form noValidate onSubmit={enviar} className="space-y-4 rounded-xl border bg-card p-4">
          {mensagem && <Alerta>{mensagem}</Alerta>}
          <div className="space-y-2">
            <Label htmlFor="email">E-mail *</Label>
            <Input
              id="email"
              type="email"
              autoComplete="username"
              maxLength={120}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={invalidos.includes('email')}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="senha">Senha *</Label>
            <CampoSenha
              id="senha"
              autoComplete="current-password"
              maxLength={72}
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              aria-invalid={invalidos.includes('senha')}
            />
          </div>
          <Button type="submit" disabled={login.isPending}>
            Entrar
          </Button>
        </form>
        <p className="text-sm text-muted-foreground">
          Após 5 tentativas erradas, o acesso é bloqueado por 15 minutos. A sessão expira após 30
          minutos sem uso.
        </p>
      </main>
    </div>
  );
}
