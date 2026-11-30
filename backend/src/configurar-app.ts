import { ValidationPipe, type INestApplication } from '@nestjs/common';
import cookieParser from 'cookie-parser';

// Configuração da API usada pelo main.ts e pelos testes, para que os testes
// montem a API igual à de produção.
export function configurarApp(app: INestApplication): void {
  app.setGlobalPrefix('api');
  // Lê o cookie da sessão (ADR 0007).
  app.use(cookieParser());
  // Valida a entrada pelos DTOs com class-validator (ADR 0016).
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );
}
