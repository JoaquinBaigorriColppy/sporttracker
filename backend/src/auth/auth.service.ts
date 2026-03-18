import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UsersService } from '../users/users.service';
import { RegisterDto } from './dto/register.dto';

/**
 * AuthService - Logica de autenticacion
 *
 * FLUJO DE LOGIN:
 * 1. Recibe email + password
 * 2. UsersService.validateCredentials() busca el usuario y compara el hash
 * 3. Si es valido, genera un JWT con el ID y email del usuario
 * 4. Retorna el token al controller
 *
 * ESTRUCTURA DEL JWT:
 * {
 *   "sub": "uuid-del-usuario",    // sub = subject (estandar JWT)
 *   "email": "user@mail.com",
 *   "iat": 1710000000,            // issued at (cuando se creo)
 *   "exp": 1710000900             // expira en 15 minutos
 * }
 *
 * El token se firma con JWT_SECRET. Solo nuestro servidor puede generar
 * tokens validos. Si alguien modifica el payload, la firma no coincide.
 */
@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
  ) {}

  async login(email: string, password: string) {
    const user = await this.usersService.validateCredentials(email, password);

    if (!user) {
      // Mensaje generico: no revelar si fallo el email o el password
      throw new UnauthorizedException('Credenciales incorrectas');
    }

    const payload = { sub: user.id, email: user.email };

    return {
      accessToken: this.jwtService.sign(payload),
      refreshToken: this.jwtService.sign(payload, {
        secret: process.env.JWT_REFRESH_SECRET || 'dev-refresh-secret',
        expiresIn: process.env.JWT_REFRESH_EXPIRATION || '7d',
      }),
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
      },
    };
  }

  async register(dto: RegisterDto) {
    const user = await this.usersService.create({
      email: dto.email,
      password: dto.password,
      firstName: dto.firstName,
      lastName: dto.lastName,
    });

    return {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
    };
  }

  async refreshToken(refreshToken: string) {
    try {
      const payload = this.jwtService.verify(refreshToken, {
        secret: process.env.JWT_REFRESH_SECRET || 'dev-refresh-secret',
      });

      const user = await this.usersService.findById(payload.sub);
      if (!user) throw new UnauthorizedException();

      const newPayload = { sub: user.id, email: user.email };

      return {
        accessToken: this.jwtService.sign(newPayload),
      };
    } catch {
      throw new UnauthorizedException('Token de refresh invalido');
    }
  }
}
