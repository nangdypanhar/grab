import { asOwner } from './owner.js';

/*
 * Makes restricted login roles for the API and the worker, then prints nothing secret.
 * Passwords come from API_DB_PASSWORD and WORKER_DB_PASSWORD.
 */
const logins = [
  ['grab_api_login', 'grab_api', process.env.API_DB_PASSWORD],
  ['grab_worker_login', 'grab_worker', process.env.WORKER_DB_PASSWORD],
];
if (logins.some(([, , password]) => !password || password.length < 16)) {
  console.error(
    'Set API_DB_PASSWORD and WORKER_DB_PASSWORD, at least 16 characters each.',
  );
  process.exit(1);
}
const ready: string[] = [];
await asOwner(async (em) => {
  for (const [login, role, password] of logins) {
    // Rights of its own: attributes, another membership, or objects and grants in its name
    const [found] = await em.query(
      `SELECT rolsuper OR rolbypassrls OR rolcreaterole OR rolcreatedb OR rolreplication
         OR EXISTS (SELECT FROM pg_auth_members m JOIN pg_roles g ON g.oid = m.roleid
                    WHERE m.member = r.oid AND g.rolname <> $2)
         OR EXISTS (SELECT FROM pg_shdepend d
                    WHERE d.refclassid = 'pg_authid'::regclass AND d.refobjid = r.oid) AS powerful
       FROM pg_roles r WHERE r.rolname = $1`,
      [login, role],
    );
    if (found?.powerful)
      throw new Error(
        `${login} has rights of its own and would get around the policies. Remove them or the role first`,
      );
    // An existing login only gets the new password: a database user that is not a superuser,
    // as on Supabase, may not restate the SUPERUSER attribute
    const statement = found
      ? 'ALTER ROLE %I LOGIN PASSWORD %L'
      : 'CREATE ROLE %I LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS PASSWORD %L';
    // format() quotes the password; role DDL takes no parameters
    const [{ sql }] = await em.query(
      `SELECT format('${statement}', $1::text, $2::text) AS sql`,
      [login, password],
    );
    try {
      await em.query(sql);
    } catch (error) {
      // The failed statement holds the password, so only the code is passed on
      throw new Error(
        `Could not set up ${login}: database error ${(error as { code?: string }).code}`,
      );
    }
    await em.query(`GRANT ${role} TO ${login}`);
    ready.push(`${login} can act as ${role}`);
  }
});
// Said only now, when the transaction has committed
for (const line of ready) console.log(line);
