import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { getDatabaseConfig } from './config/database.config';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { RacesModule } from './races/races.module';
import { TeamsModule } from './teams/teams.module';
import { StatsModule } from './stats/stats.module';
import { NewsModule } from './news/news.module';
import { ScraperModule } from './scraper/scraper.module';
import { ImportModule } from './import/import.module';

/**
 * AppModule - Modulo raiz de la aplicacion
 *
 * Aqui se registran todos los modulos del sistema.
 *
 * SEGURIDAD - ThrottlerModule (Rate Limiting):
 * Limita la cantidad de requests que un cliente puede hacer en un periodo.
 * - ttl: 60000 (60 segundos)
 * - limit: 30 (maximo 30 requests por minuto desde la misma IP)
 *
 * Esto previene:
 * - Ataques de fuerza bruta al login (probar miles de passwords)
 * - DDoS a nivel de aplicacion (inundar el server con requests)
 * - Scraping agresivo de datos
 *
 * Si un cliente supera el limite, recibe 429 Too Many Requests.
 * En produccion se puede ajustar por ruta (ej: login mas restrictivo).
 */
@Module({
  imports: [
    // Variables de entorno (.env)
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),

    // Base de datos PostgreSQL
    TypeOrmModule.forRoot(getDatabaseConfig()),

    // Rate limiting global
    ThrottlerModule.forRoot({
      throttlers: [
        {
          ttl: 60000,  // Ventana de 60 segundos
          limit: 30,   // Max 30 requests por ventana
        },
      ],
    }),

    // Modulos de la app
    AuthModule,
    UsersModule,
    RacesModule,
    TeamsModule,
    StatsModule,
    NewsModule,
    ScraperModule,
    ImportModule,
  ],
  providers: [
    // Aplicar rate limiting a TODAS las rutas
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
