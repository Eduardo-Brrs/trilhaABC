import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import * as ts from 'typescript';

// Teste de arquitetura (Spec 0001). Percorre os arquivos do backend e falha se:
// 1. um *.controller.ts importar um repositório, o typeorm ou o @nestjs/typeorm;
// 2. um *.service.ts importar objetos de requisição ou resposta HTTP ou
//    exceções HTTP do NestJS (ADR 0015);
// 3. uma classe de um *.entity.ts declarar construtor, getter, setter ou
//    método (ADR 0014).

type Regra = (nomeArquivo: string, texto: string) => string[];

function analisar(nomeArquivo: string, texto: string): ts.SourceFile {
  return ts.createSourceFile(nomeArquivo, texto, ts.ScriptTarget.Latest, true);
}

function importacoes(arquivo: ts.SourceFile): { modulo: string; nomes: string[] }[] {
  return arquivo.statements.filter(ts.isImportDeclaration).map((decl) => {
    const modulo = (decl.moduleSpecifier as ts.StringLiteral).text;
    const ligacoes = decl.importClause?.namedBindings;
    const nomes =
      ligacoes && ts.isNamedImports(ligacoes)
        ? ligacoes.elements.map((e) => (e.propertyName ?? e.name).text)
        : [];
    return { modulo, nomes };
  });
}

export const regraController: Regra = (nomeArquivo, texto) => {
  if (!nomeArquivo.endsWith('.controller.ts')) return [];
  return importacoes(analisar(nomeArquivo, texto))
    .filter(
      ({ modulo }) =>
        modulo === 'typeorm' ||
        modulo === '@nestjs/typeorm' ||
        /repositorio/i.test(modulo.split('/').pop() ?? ''),
    )
    .map(({ modulo }) => `${nomeArquivo}: controller importa "${modulo}"`);
};

const OBJETOS_HTTP = new Set(['Req', 'Res', 'Request', 'Response']);

export const regraService: Regra = (nomeArquivo, texto) => {
  if (!nomeArquivo.endsWith('.service.ts')) return [];
  const violacoes: string[] = [];
  for (const { modulo, nomes } of importacoes(analisar(nomeArquivo, texto))) {
    if (modulo === 'express') {
      violacoes.push(`${nomeArquivo}: service importa "express"`);
    }
    if (modulo === '@nestjs/common') {
      for (const nome of nomes) {
        if (OBJETOS_HTTP.has(nome) || nome.endsWith('Exception')) {
          violacoes.push(`${nomeArquivo}: service importa ${nome} de @nestjs/common`);
        }
      }
    }
  }
  return violacoes;
};

export const regraEntidade: Regra = (nomeArquivo, texto) => {
  if (!nomeArquivo.endsWith('.entity.ts')) return [];
  const violacoes: string[] = [];
  const visitar = (no: ts.Node): void => {
    if (ts.isClassDeclaration(no)) {
      for (const membro of no.members) {
        if (
          ts.isConstructorDeclaration(membro) ||
          ts.isGetAccessorDeclaration(membro) ||
          ts.isSetAccessorDeclaration(membro) ||
          ts.isMethodDeclaration(membro)
        ) {
          violacoes.push(
            `${nomeArquivo}: a entidade ${no.name?.text ?? ''} declara ${ts.SyntaxKind[membro.kind]}`,
          );
        }
      }
    }
    ts.forEachChild(no, visitar);
  };
  visitar(analisar(nomeArquivo, texto));
  return violacoes;
};

const REGRAS = [regraController, regraService, regraEntidade];

function arquivosTs(pasta: string): string[] {
  return readdirSync(pasta).flatMap((nome) => {
    const caminho = join(pasta, nome);
    if (statSync(caminho).isDirectory()) return nome === 'node_modules' ? [] : arquivosTs(caminho);
    return caminho.endsWith('.ts') ? [caminho] : [];
  });
}

describe('Arquitetura do backend', () => {
  it('nenhum arquivo do backend viola as regras de camadas', () => {
    const violacoes = arquivosTs(__dirname).flatMap((caminho) => {
      const nome = relative(__dirname, caminho).replace(/\\/g, '/');
      const texto = readFileSync(caminho, 'utf8');
      return REGRAS.flatMap((regra) => regra(nome, texto));
    });
    expect(violacoes).toEqual([]);
  });

  describe('cada regra detecta a sua violação', () => {
    it('regra 1: controller que importa repositório ou TypeORM', () => {
      const texto = [
        "import { Repository } from 'typeorm';",
        "import { InjectRepository } from '@nestjs/typeorm';",
        "import { CriancaRepositorio } from './crianca.repositorio';",
      ].join('\n');
      expect(regraController('criancas/crianca.controller.ts', texto)).toHaveLength(3);
    });

    it('regra 2: service que importa objetos ou exceções HTTP', () => {
      const texto = [
        "import { Injectable, Req, NotFoundException, HttpException } from '@nestjs/common';",
        "import { Response } from 'express';",
      ].join('\n');
      expect(regraService('criancas/crianca.service.ts', texto)).toHaveLength(4);
    });

    it('regra 3: entidade com construtor, getter, setter ou método', () => {
      const texto = `
        export class Crianca {
          nome!: string;
          constructor() {}
          get idade(): number { return 0; }
          set idade(v: number) {}
          ativar(): void {}
        }`;
      expect(regraEntidade('criancas/crianca.entity.ts', texto)).toHaveLength(4);
    });

    it('arquivos sem violação passam', () => {
      expect(
        regraController('a.controller.ts', "import { Controller } from '@nestjs/common';"),
      ).toEqual([]);
      expect(regraService('a.service.ts', "import { Injectable } from '@nestjs/common';")).toEqual(
        [],
      );
      expect(regraEntidade('a.entity.ts', 'export class A { id!: number; }')).toEqual([]);
    });
  });
});
