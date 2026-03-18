import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import helmet from 'helmet';
import { AppModule } from './app.module';

/**
 * Bootstrap del servidor NestJS
 *
 * CAPAS DE SEGURIDAD aplicadas aca:
 *
 * 1. HELMET: Agrega headers HTTP de seguridad automaticamente.
 *    - X-Content-Type-Options: nosniff (evita que el browser interprete archivos como otro tipo)
 *    - X-Frame-Options: DENY (evita que la pagina se cargue dentro de un iframe - anti clickjacking)
 *    - Strict-Transport-Security (fuerza HTTPS en produccion)
 *
 * 2. CORS (Cross-Origin Resource Sharing):
 *    - Solo permite requests desde nuestro dominio frontend (localhost:3000 en dev)
 *    - Sin esto, cualquier sitio web podria hacer requests a nuestra API
 *    - credentials: true permite que las cookies se envien cross-origin
 *
 * 3. ValidationPipe GLOBAL:
 *    - whitelist: true -> ELIMINA automaticamente cualquier campo que no este definido
 *      en el DTO. Si alguien manda { email, password, isAdmin: true }, el campo isAdmin
 *      se descarta silenciosamente. Esto previene ataques de mass assignment.
 *    - forbidNonWhitelisted: true -> Ademas de eliminarlo, devuelve un error 400.
 *      Asi el atacante sabe que detectamos el campo extra.
 *    - transform: true -> Convierte automaticamente los tipos. Si el DTO espera un number
 *      y el body trae "5" (string), lo convierte a 5. Tambien instancia las clases DTO
 *      para que los decoradores de class-validator funcionen.
 */
async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // 1. Headers de seguridad
  app.use(helmet());

  // 2. CORS - solo nuestro frontend
  app.enableCors({
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  // 3. Validacion global de DTOs
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  // Prefijo global para todas las rutas -> /api/...
  app.setGlobalPrefix('api');

  const port = process.env.BACKEND_PORT || 3001;
  await app.listen(port);
  console.log(`Backend corriendo en http://localhost:${port}/api`);
}
bootstrap();
