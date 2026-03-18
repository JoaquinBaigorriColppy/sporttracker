import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

/**
 * Guard de autenticacion JWT
 *
 * Se usa con @UseGuards(JwtAuthGuard) en controllers o rutas individuales.
 * Ejecuta la JwtStrategy automaticamente:
 * - Si el token es valido -> permite el acceso, adjunta req.user
 * - Si no hay token o es invalido -> responde 401 Unauthorized
 *
 * Ejemplo de uso:
 *   @UseGuards(JwtAuthGuard)
 *   @Get('profile')
 *   getProfile(@Request() req) { return req.user; }
 */
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {}
