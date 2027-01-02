import { z } from 'zod';
import { registerSchema, signInSchema } from '../identity/schemas.js';
import { refused } from './validation.js';

const messageOf = (schema: z.ZodType, value: unknown) =>
  refused(schema.safeParse(value).error!.issues).message;

describe('What people read when a form is refused', () => {
  const email = 'a@example.com';

  it('names the field and says what to do', () => {
    expect(messageOf(signInSchema, { email, password: 'x'.repeat(201) })).toBe(
      'Password: Use at most 200 characters',
    );
    expect(messageOf(signInSchema, { email, password: '' })).toBe(
      'Password: Fill this in',
    );
    expect(messageOf(signInSchema, { email })).toBe('Password: Fill this in');
    expect(messageOf(signInSchema, { email: 'a', password: 'x' })).toBe(
      'Email: Write an email address, such as name@example.com',
    );
    expect(
      messageOf(registerSchema, { email, password: 'x', name: 'A', org: 'B' }),
    ).toBe('Password: Use at least 8 characters');
  });

  it('counts the entries of a list', () => {
    const questions = z.object({ questions: z.array(z.string().max(5)) });
    expect(messageOf(questions, { questions: ['ok', 'too long'] })).toBe(
      'Question 2: Use at most 5 characters',
    );
  });
});
