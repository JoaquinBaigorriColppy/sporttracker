import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { JwtStrategy } from './strategies/jwt.strategy';
import { UsersModule } from '../users/users.module';

/**
 * AuthModule - Modulo de autenticacion
 *
 * Importa:
 * - UsersModule: para acceder a UsersService (buscar/crear usuarios)
 * - PassportModule: framework de estrategias de auth (JWT, Local, etc.)
 * - JwtModule: para firmar y verificar tokens JWT
 *
 * JwtModule.register():
 * - secret: clave para firmar tokens. DEBE ser larga y aleatoria en produccion.
 * - signOptions.expiresIn: "15m" -> el token expira en 15 minutos.
 *   Esto limita la ventana de ataque si un token es robado.
 *   El refresh token (7d) se usa para obtener nuevos access tokens sin re-login.
 */
@Module({
  imports: [
    UsersModule,
    PassportModule,
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'dev-secret-cambiar-en-prod',
      signOptions: {
        expiresIn: process.env.JWT_EXPIRATION || '15m',
      },
    }),
  ],
  providers: [AuthService, JwtStrategy],
  controllers: [AuthController],
  exports: [AuthService],
})
export class AuthModule {}
