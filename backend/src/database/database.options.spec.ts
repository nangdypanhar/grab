import { databaseOptions } from './database.options.js';

describe('DB_TARGET', () => {
  const local = 'postgresql://u:p@localhost:5433/grab-db';
  const remote = 'postgresql://u:p@x.pooler.supabase.com:5432/postgres';
  const use = (target?: string, supabase: string | undefined = remote) => {
    vi.stubEnv('DB_TARGET', target);
    vi.stubEnv('DATABASE_URL', local);
    vi.stubEnv('SUPABASE_DATABASE_URL', supabase);
    return databaseOptions();
  };
  afterEach(() => vi.unstubAllEnvs());

  it('keeps DATABASE_URL unless Supabase is asked for', () => {
    expect(use()).toMatchObject({ url: local, ssl: false });
    expect(use('local')).toMatchObject({ url: local });
    expect(use('supabase')).toMatchObject({ url: remote });
  });

  it('refuses a typo and a missing address instead of guessing', () => {
    expect(() => use('supabse')).toThrow('DB_TARGET');
    expect(() => use('supabase', '')).toThrow('SUPABASE_DATABASE_URL');
  });

  it('leaves a restricted login as given', () => {
    vi.stubEnv('DB_TARGET', 'supabase');
    expect(databaseOptions(local)).toMatchObject({ url: local });
  });
});
