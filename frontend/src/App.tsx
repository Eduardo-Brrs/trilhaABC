import { QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import { createBrowserRouter, redirect, RouterProvider, type RouteObject } from 'react-router';
import { ErroNaoAutenticado } from '@/api/cliente';
import { consultaEu, type Perfil, type UsuarioLogado } from '@/auth/autenticacao';
import { LayoutPainel } from '@/layout/LayoutPainel';
import { Acompanhamento } from '@/paginas/Acompanhamento';
import { Atividades } from '@/paginas/Atividades';
import { ConteudosTurma } from '@/paginas/ConteudosTurma';
import { Criancas } from '@/paginas/Criancas';
import { Inicio } from '@/paginas/Inicio';
import { Login } from '@/paginas/Login';
import { Profissionais } from '@/paginas/Profissionais';
import { Realizar } from '@/paginas/Realizar';
import { RealizarAtividade } from '@/paginas/RealizarAtividade';
import { Responsaveis } from '@/paginas/Responsaveis';
import { TrocarSenha } from '@/paginas/TrocarSenha';
import { Turmas } from '@/paginas/Turmas';
import { Vincular } from '@/paginas/Vincular';

// Um 401 em qualquer consulta leva ao login (Spec 0003).
export const queryClient = new QueryClient({
  queryCache: new QueryCache({
    onError: (erro) => {
      if (erro instanceof ErroNaoAutenticado) {
        queryClient.clear();
        void roteador?.navigate('/login');
      }
    },
  }),
});

async function usuarioDaSessao(): Promise<UsuarioLogado | null> {
  try {
    return await queryClient.ensureQueryData(consultaEu);
  } catch (erro) {
    if (erro instanceof ErroNaoAutenticado) return null;
    throw erro;
  }
}

// Loaders só conferem a sessão e redirecionam (ADR 0018). Os dados das
// telas vêm do TanStack Query (ADR 0012).
async function exigirSessao() {
  const usuario = await usuarioDaSessao();
  if (!usuario) return redirect('/login');
  if (usuario.deveTrocarSenha) return redirect('/trocar-senha');
  return null;
}

async function exigirTrocaDeSenha() {
  const usuario = await usuarioDaSessao();
  if (!usuario) return redirect('/login');
  if (!usuario.deveTrocarSenha) return redirect('/');
  return null;
}

/** Rota exclusiva de alguns perfis: sem o perfil, volta ao início (ADR 0018). */
function exigirPerfil(...perfis: Perfil[]) {
  return async () => {
    const usuario = await usuarioDaSessao();
    if (!usuario) return redirect('/login');
    if (usuario.deveTrocarSenha) return redirect('/trocar-senha');
    if (!usuario.perfis.some((perfil) => perfis.includes(perfil))) return redirect('/');
    return null;
  };
}

export const rotas: RouteObject[] = [
  { path: '/login', element: <Login /> },
  { path: '/trocar-senha', element: <TrocarSenha />, loader: exigirTrocaDeSenha },
  // Tela cheia da atividade, sem o menu do painel (design.md, seção 6.2).
  {
    path: '/realizar/:criancaId/:atividadeId',
    element: <RealizarAtividade />,
    loader: exigirPerfil('RESPONSAVEL'),
  },
  {
    element: <LayoutPainel />,
    loader: exigirSessao,
    children: [
      { index: true, element: <Inicio /> },
      { path: 'profissionais', element: <Profissionais />, loader: exigirPerfil('GESTOR') },
      { path: 'turmas', element: <Turmas />, loader: exigirPerfil('GESTOR') },
      { path: 'responsaveis', element: <Responsaveis />, loader: exigirPerfil('GESTOR') },
      { path: 'atividades', element: <Atividades />, loader: exigirPerfil('CUIDADOR') },
      { path: 'conteudos-turma', element: <ConteudosTurma />, loader: exigirPerfil('PROFESSOR') },
      { path: 'vincular', element: <Vincular />, loader: exigirPerfil('CUIDADOR') },
      { path: 'realizar', element: <Realizar />, loader: exigirPerfil('RESPONSAVEL') },
      {
        path: 'acompanhamento',
        element: <Acompanhamento />,
        loader: exigirPerfil('GESTOR', 'PROFESSOR', 'CUIDADOR'),
      },
      {
        path: 'criancas',
        element: <Criancas />,
        loader: exigirPerfil('GESTOR', 'PROFESSOR', 'CUIDADOR', 'RESPONSAVEL'),
      },
    ],
  },
];

// Criado quando o App monta (e não ao importar o módulo), para os testes
// poderem importar as rotas sem iniciar a navegação do navegador.
let roteador: ReturnType<typeof createBrowserRouter> | null = null;

export function App() {
  const [router] = useState(() => (roteador = createBrowserRouter(rotas)));
  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  );
}
