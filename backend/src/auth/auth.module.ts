import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { JwtStrategy } from './strategies/jwt.strategy';
import { UsersModule } from '../users/users.module';

/**
 * AuthModule - Modulo de autenticacion
 *
 * IMPORTANTE: Usamos JwtModule.registerAsync() en vez de .register()
 * Esto garantiza que ConfigModule haya cargado las variables de entorno
 * ANTES de que JwtModule se configure. Con .register() los process.env
 * podrian estar vacios si ConfigModule no termino de cargar.
 */
@Module({
  imports: [
    UsersModule,
    PassportModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.get<string>('JWT_SECRET', 'dev-secret-cambiar-en-prod'),
        signOptions: {
          expiresIn: 900, // 15 minutos en segundos
        },
      }),
    }),
  ],
  providers: [AuthService, JwtStrategy],
  controllers: [AuthController],
  exports: [AuthService],
})
export class AuthModule {}
