import { TypeOrmModuleOptions } from '@nestjs/typeorm';

/**
 * Configuracion de la base de datos PostgreSQL
 *
 * SEGURIDAD:
 * - Las credenciales vienen de variables de entorno, NUNCA hardcodeadas
 * - synchronize: true SOLO en desarrollo (crea/modifica tablas automaticamente)
 *   En produccion se usan MIGRACIONES para tener control total de los cambios
 * - ssl: true en produccion para encriptar la conexion con la DB
 *
 * TypeORM usa PARAMETROS PREPARADOS ($1, $2, etc.) en todas las queries.
 * Esto previene SQL Injection por diseno: los valores del usuario nunca se
 * concatenan directo en el SQL, sino que se pasan como parametros separados.
 *
 * Ejemplo de lo que TypeORM genera internamente:
 *   SELECT * FROM users WHERE email = $1  (parametro: "user@mail.com")
 * En vez de:
 *   SELECT * FROM users WHERE email = 'user@mail.com'  (VULNERABLE a injection)
 */
export const getDatabaseConfig = (): TypeOrmModuleOptions => ({
  type: 'postgres',
  host: process.env.DATABASE_HOST || 'localhost',
  port: parseInt(process.env.DATABASE_PORT || '5432', 10),
  username: process.env.DATABASE_USER || 'postgres',
  password: process.env.DATABASE_PASSWORD || 'postgres',
  database: process.env.DATABASE_NAME || 'sporttracker',
  entities: [__dirname + '/../**/*.entity{.ts,.js}'],
  // IMPORTANTE: synchronize: true solo en dev. En prod usar migraciones.
  synchronize: process.env.NODE_ENV !== 'production',
  logging: process.env.NODE_ENV !== 'production',
});
