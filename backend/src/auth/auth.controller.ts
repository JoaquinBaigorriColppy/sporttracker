import {
  Controller,
  Post,
  Body,
  Get,
  UseGuards,
  Request,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';

/**
 * AuthController - Endpoints de autenticacion
 *
 * POST /api/auth/register -> Crear cuenta nueva
 * POST /api/auth/login    -> Iniciar sesion (devuelve JWT)
 * POST /api/auth/refresh  -> Renovar token de acceso
 * GET  /api/auth/me       -> Obtener usuario actual (requiere JWT)
 *
 * SEGURIDAD:
 * - Todos los DTOs se validan automaticamente por el ValidationPipe global
 * - /me requiere JwtAuthGuard (token valido)
 * - Login devuelve HttpCode 200 (no 201) porque no crea un recurso
 */
@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('register')
  async register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK) // Login no crea recurso, no es 201
  async login(@Body() dto: LoginDto) {
    return this.authService.login(dto.email, dto.password);
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refresh(@Body() body: { refreshToken: string }) {
    return this.authService.refreshToken(body.refreshToken);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  async me(@Request() req: { user: { id: string } }) {
    return req.user;
  }
}
