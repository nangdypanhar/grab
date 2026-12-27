import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import type { UsersService } from '../users/users.service.js';
import { AuthService } from './auth.service.js';

describe('AuthService', () => {
  const user = {
    id: '3f0e8a52-6f0c-4a53-9d0b-0f6f3f3b5a11',
    email: 'sari@example.com',
    name: 'Sari Vong',
    org: '',
    phone: '',
  };
  const users = {
    create: vi.fn(),
    findCredentials: vi.fn(),
    findById: vi.fn(),
  };
  const jwt = new JwtService({ secret: 'only-for-this-test' });
  const auth = new AuthService(users as unknown as UsersService, jwt);

  beforeEach(() => vi.resetAllMocks());

  it('stores a hash of the password and never returns it', async () => {
    users.create.mockResolvedValue({ ...user, authSubject: user.id });

    const { email, name } = user;
    const result = await auth.register({
      email,
      name,
      password: 'password123',
    });

    const [details, hash] = users.create.mock.calls[0] as [object, string];
    expect(details).toEqual({ email, name });
    expect(await bcrypt.compare('password123', hash)).toBe(true);
    expect(result).toEqual(user);
  });

  it('gives a token that names the user', async () => {
    users.findCredentials.mockResolvedValue({
      userId: user.id,
      passwordHash: await bcrypt.hash('password123', 4),
    });

    const { access_token } = await auth.login({
      email: user.email,
      password: 'password123',
    });

    expect(await jwt.verifyAsync(access_token)).toMatchObject({
      sub: user.id,
      email: user.email,
    });
  });

  it('answers a wrong password and an unknown email the same way', async () => {
    const attempt = () =>
      auth.login({ email: user.email, password: 'wrong' }).catch((e) => e);

    users.findCredentials.mockResolvedValueOnce({
      userId: user.id,
      passwordHash: await bcrypt.hash('password123', 4),
    });
    const wrongPassword = await attempt();
    users.findCredentials.mockResolvedValueOnce(null);
    const unknownEmail = await attempt();

    expect(wrongPassword).toBeInstanceOf(UnauthorizedException);
    expect(unknownEmail).toEqual(wrongPassword);
  });
});
