import { Injectable, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { User } from './entities/user.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
  ) {}

  /**
   * Busca un usuario por email.
   * Si withPassword=true, incluye el hash del password (solo para login).
   */
  async findByEmail(
    email: string,
    withPassword = false,
  ): Promise<User | null> {
    const qb = this.usersRepository
      .createQueryBuilder('user')
      .where('user.email = :email', { email });

    if (withPassword) {
      qb.addSelect('user.passwordHash');
    }

    return qb.getOne();
  }

  async findById(id: string): Promise<User | null> {
    return this.usersRepository.findOne({ where: { id } });
  }

  /**
   * Crea un nuevo usuario.
   *
   * SEGURIDAD - bcrypt:
   * - Usamos 10 rounds de salt. Cada round duplica el tiempo de computo.
   * - 10 rounds ≈ 65ms por hash en hardware moderno.
   * - Un atacante que roba la DB necesitaria ~65ms POR INTENTO de fuerza bruta.
   *   Para un password de 8 chars alfanumerico, serian billones de anos.
   * - El salt es unico por usuario (bcrypt lo genera automaticamente).
   *   Esto significa que dos usuarios con el mismo password tendran hashes diferentes.
   */
  async create(data: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
  }): Promise<User> {
    // Verificar si el email ya existe
    const existing = await this.findByEmail(data.email);
    if (existing) {
      // Mensaje generico: no revelar que el email ya esta registrado
      // (previene enumeracion de usuarios)
      throw new ConflictException('No se pudo crear la cuenta');
    }

    const passwordHash = await bcrypt.hash(data.password, 10);

    const user = this.usersRepository.create({
      email: data.email,
      passwordHash,
      firstName: data.firstName,
      lastName: data.lastName,
    });

    return this.usersRepository.save(user);
  }

  /**
   * Valida las credenciales de login.
   *
   * SEGURIDAD - bcrypt.compare():
   * - Compara el password ingresado contra el hash almacenado.
   * - Es "timing-safe": tarda lo mismo si falla en el primer caracter
   *   o en el ultimo (previene timing attacks).
   * - Retorna null si las credenciales son invalidas, sin especificar
   *   si fue el email o el password (previene enumeracion).
   */
  async validateCredentials(
    email: string,
    password: string,
  ): Promise<User | null> {
    const user = await this.findByEmail(email, true);

    if (!user) {
      // Ejecutamos un hash dummy para que el tiempo de respuesta sea
      // el mismo que si el usuario existiera (timing attack prevention)
      await bcrypt.hash('dummy', 10);
      return null;
    }

    const isValid = await bcrypt.compare(password, user.passwordHash);
    if (!isValid) return null;

    // No devolver el hash al caller
    const { passwordHash: _, ...userWithoutPassword } = user;
    return userWithoutPassword as User;
  }

  async update(id: string, data: Partial<User>): Promise<User> {
    await this.usersRepository.update(id, data);
    return this.findById(id) as Promise<User>;
  }
}
