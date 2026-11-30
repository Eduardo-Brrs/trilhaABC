import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from '@/components/ui/dialog';

interface Props {
  aberto: boolean;
  mensagem: string;
  aoConfirmar: () => void;
  aoCancelar: () => void;
}

// Confirmação com os botões Sim e Não (RG11 e RG12).
export function DialogoDeConfirmacao({ aberto, mensagem, aoConfirmar, aoCancelar }: Props) {
  return (
    <Dialog open={aberto} onOpenChange={(aberto) => !aberto && aoCancelar()}>
      <DialogContent showCloseButton={false}>
        <DialogTitle className="text-lg font-medium">Confirmação</DialogTitle>
        <DialogDescription className="text-base text-foreground">{mensagem}</DialogDescription>
        <DialogFooter>
          <Button variant="outline" onClick={aoCancelar}>
            Não
          </Button>
          <Button onClick={aoConfirmar}>Sim</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
