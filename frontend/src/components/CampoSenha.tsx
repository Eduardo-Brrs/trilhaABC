import { Eye, EyeOff } from 'lucide-react';
import { useState, type ComponentProps } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

// Senha mascarada, com a opção de mostrar (RF15 do documento de requisitos).
export function CampoSenha(props: Omit<ComponentProps<typeof Input>, 'type'>) {
  const [visivel, setVisivel] = useState(false);
  return (
    <div className="relative">
      <Input {...props} type={visivel ? 'text' : 'password'} className="pr-10" />
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        className="absolute top-0.5 right-1"
        aria-label={visivel ? 'Ocultar senha' : 'Mostrar senha'}
        aria-pressed={visivel}
        onClick={() => setVisivel((atual) => !atual)}
      >
        {visivel ? <EyeOff /> : <Eye />}
      </Button>
    </div>
  );
}
