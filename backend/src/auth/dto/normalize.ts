import { Transform } from 'class-transformer';

const change = (edit: (text: string) => string) =>
  Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? edit(value) : value,
  );

export const Trim = () => change((text) => text.trim());
export const NormalizeEmail = () => change((text) => text.trim().toLowerCase());
