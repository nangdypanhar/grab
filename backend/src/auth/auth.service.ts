import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { verifyPassword } from '../identity/passwords.js';
import type { User } from '../identity/user.entity.js';
import { UsersService } from '../users/users.service.js';
import type { LoginDto } from './dto/login.dto.js';
import type { RegisterDto } from './dto/register.dto.js';
import type { JwtPayload } from './jwt.strategy.js';

const ROUNDS = 10;

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly jwt: JwtService,
  ) {}

  async register({ password, email, name }: RegisterDto) {
    const hash = await bcrypt.hash(password, ROUNDS);
    return toProfile(await this.users.create({ email, name }, hash));
  }

  async login({ email, password }: LoginDto) {
    const found = await this.users.findCredentials(email);
    // Compare even without an account: a faster answer would tell which emails are registered.
    const valid = await verifyPassword(password, found?.passwordHash ?? null);
    if (!found || !valid) {
      throw new UnauthorizedException('The email or password is wrong');
    }
    const payload: JwtPayload = { sub: found.userId, email };
    return { access_token: await this.jwt.signAsync(payload) };
  }

  async profile(id: string) {
    const user = await this.users.findById(id);
    if (!user) throw new UnauthorizedException('This account no longer exists');
    return toProfile(user);
  }
}

function toProfile({ id, email, name, org, phone }: User) {
  return { id, email, name, org, phone };
}
