import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { UsersService } from '../../users/users.service';

/**
 * JWT Strategy - Valida el token en cada request protegida
 *
 * COMO FUNCIONA:
 * 1. El request llega con el header: Authorization: Bearer <token>
 * 2. PassportStrategy extrae el token del header (ExtractJwt.fromAuthHeaderAsBearerToken)
 * 3. Verifica la firma del token con el secreto (JWT_SECRET)
 *    - Si la firma no coincide -> el token fue manipulado -> 401 Unauthorized
 *    - Si el token expiro -> 401 Unauthorized
 * 4. Si la firma es valida, llama a validate() con el payload decodificado
 * 5. validate() busca el usuario en la DB para confirmar que todavia existe
 *    (podria haber sido eliminado despues de que se emitio el token)
 * 6. Si todo OK, el usuario se adjunta a req.user para que los controllers lo usen
 *
 * POR QUE verificar en la DB?
 * Un JWT es "stateless" (no consulta la DB por defecto). Esto es eficiente pero
 * significa que si borras un usuario, su token sigue siendo valido hasta que expire.
 * Consultando la DB en cada request, garantizamos que el usuario existe.
 * El trade-off es un query extra por request, pero la seguridad lo justifica.
 */
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private usersService: UsersService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: process.env.JWT_SECRET || 'dev-secret-cambiar-en-prod',
    });
  }

  async validate(payload: { sub: string; email: string }) {
    const user = await this.usersService.findById(payload.sub);
    if (!user) {
      throw new UnauthorizedException('Usuario no encontrado');
    }
    return { id: user.id, email: user.email };
  }
}
