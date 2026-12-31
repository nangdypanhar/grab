import { BadRequestException } from '@nestjs/common';
import { z } from 'zod';

const counted = (origin: string, n: unknown) =>
  origin === 'string' ? `${n} characters` : `${n} items`;

/* People read these. A schema that gives its own message wins over them */
z.config({
  customError: (issue) => {
    if (issue.code === 'too_big')
      return ['string', 'array'].includes(issue.origin)
        ? `Use at most ${counted(issue.origin, issue.maximum)}`
        : `Use ${issue.maximum} or less`;
    if (issue.code === 'too_small') {
      if (['string', 'array'].includes(issue.origin))
        return issue.minimum === 1
          ? 'Fill this in'
          : `Use at least ${counted(issue.origin, issue.minimum)}`;
      return issue.inclusive
        ? `Use ${issue.minimum} or more`
        : `Use more than ${issue.minimum}`;
    }
    if (issue.code === 'invalid_type' && issue.input === undefined)
      return 'Fill this in';
    return undefined;
  },
});

const LABELS: Record<string, string> = {
  email: 'Email',
  password: 'Password',
  name: 'Name',
  org: 'Organization',
  phone: 'Phone',
  text: 'Text',
  terms: 'Terms',
  questions: 'Question',
  answers: 'Answer',
};

interface Issue {
  message: string;
  path?: readonly (PropertyKey | { key: PropertyKey })[];
}

/** The first problem of a request, as "Password: Use at least 8 characters". */
export function refused([first]: readonly Issue[]) {
  const path = (first?.path ?? []).map((part) =>
    String(typeof part === 'object' ? part.key : part),
  );
  // questions.0 is the first question
  const index = Number(path.at(-1));
  const label = LABELS[path.at(Number.isInteger(index) ? -2 : -1) ?? ''];
  if (!label)
    return new BadRequestException(
      `Check the ${path.join('.') || 'form'} and try again: ${first?.message}`,
    );
  const number = Number.isInteger(index) ? ` ${index + 1}` : '';
  return new BadRequestException(`${label}${number}: ${first.message}`);
}
