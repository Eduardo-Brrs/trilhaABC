import { useState } from 'react';
import type { Opcao } from '@/api/profissionais';
import { Alerta } from '@/components/Alerta';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { CAMPO_OBRIGATORIO } from '@/lib/validacao';

interface Props {
  aberto: boolean;
  titulo: string;
  mensagem: string;
  itens: Opcao[];
  opcoes: Opcao[];
  aoConfirmar: (escolhas: Map<number, number>) => void;
  aoCancelar: () => void;
}

// Janela de substituição (RF-02.7 e RF-02.8): um campo de escolha para cada
// turma ou criança que ficaria sem professor ou cuidador.
export function DialogoDeSubstituicao({
  aberto,
  titulo,
  mensagem,
  itens,
  opcoes,
  aoConfirmar,
  aoCancelar,
}: Props) {
  const [escolhas, setEscolhas] = useState(new Map<number, number>());
  const [faltando, setFaltando] = useState(false);

  function confirmar() {
    if (itens.some((item) => !escolhas.has(item.id))) {
      setFaltando(true);
      return;
    }
    aoConfirmar(escolhas);
  }

  return (
    <Dialog open={aberto} onOpenChange={(aberto) => !aberto && aoCancelar()}>
      <DialogContent showCloseButton={false}>
        <DialogTitle className="text-lg font-medium">{titulo}</DialogTitle>
        <DialogDescription className="text-base text-foreground">{mensagem}</DialogDescription>
        {faltando && <Alerta>{CAMPO_OBRIGATORIO}</Alerta>}
        <div className="space-y-4">
          {itens.map((item) => (
            <div key={item.id} className="space-y-2">
              <Label id={`substituto-${item.id}`}>{item.nome} *</Label>
              <Select
                value={escolhas.get(item.id)?.toString() ?? ''}
                onValueChange={(valor) =>
                  setEscolhas((atual) => new Map(atual).set(item.id, Number(valor)))
                }
              >
                <SelectTrigger
                  className="w-full"
                  aria-labelledby={`substituto-${item.id}`}
                  aria-invalid={faltando && !escolhas.has(item.id)}
                >
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  {opcoes.map((opcao) => (
                    <SelectItem key={opcao.id} value={String(opcao.id)}>
                      {opcao.nome}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ))}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={aoCancelar}>
            Cancelar
          </Button>
          <Button onClick={confirmar}>Confirmar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
