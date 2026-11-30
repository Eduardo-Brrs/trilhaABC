import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface Props {
  id: string;
  rotulo: string;
  valor: string;
  opcoes: { valor: string; rotulo: string }[];
  aoMudar: (valor: string) => void;
  marcador?: string;
  invalido?: boolean;
  desabilitado?: boolean;
}

// Campo de seleção com label sempre visível acima (design.md, seção 6.1).
export function CampoSelecao({
  id,
  rotulo,
  valor,
  opcoes,
  aoMudar,
  marcador,
  invalido,
  desabilitado,
}: Props) {
  return (
    <div className="space-y-2">
      <Label id={`rotulo-${id}`}>{rotulo}</Label>
      <Select value={valor} onValueChange={aoMudar} disabled={desabilitado}>
        <SelectTrigger className="w-full" aria-labelledby={`rotulo-${id}`} aria-invalid={invalido}>
          <SelectValue placeholder={marcador} />
        </SelectTrigger>
        <SelectContent>
          {opcoes.map((opcao) => (
            <SelectItem key={opcao.valor} value={opcao.valor}>
              {opcao.rotulo}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
