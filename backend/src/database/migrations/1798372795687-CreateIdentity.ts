import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateIdentity1798372795687 implements MigrationInterface {
  name = 'CreateIdentity1798372795687';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "companies" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "slug" text NOT NULL, "name" text NOT NULL, "status" text NOT NULL DEFAULT 'active', "reference_prefix" text NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_b28b07d25e4324eee577de5496d" UNIQUE ("slug"), CONSTRAINT "CHK_302619ecff6f9eae54a71ed626" CHECK ("status" IN ('active', 'disabled')), CONSTRAINT "PK_d4bc3e82a314fa9e29f652c2c22" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "users" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "auth_subject" text NOT NULL, "email" text NOT NULL, "name" text NOT NULL, "org" text NOT NULL DEFAULT '', "phone" text NOT NULL DEFAULT '', "last_active_at" TIMESTAMP WITH TIME ZONE, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_97672ac88f789774dd47f7c8be3" UNIQUE ("email"), CONSTRAINT "UQ_e83f7dd44dba1fcd1e20a94b734" UNIQUE ("auth_subject"), CONSTRAINT "CHK_90033ffeb5b67effb487588d20" CHECK ("email" = lower("email")), CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "local_credentials" ("user_id" uuid NOT NULL, "password_hash" text NOT NULL, CONSTRAINT "PK_7a6f4b10ccd0fc0135ffbca7dfb" PRIMARY KEY ("user_id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "sessions" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "company_id" uuid NOT NULL, "user_id" uuid NOT NULL, "kind" text NOT NULL, "token_digest" text NOT NULL, "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL, "revoked_at" TIMESTAMP WITH TIME ZONE, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_bcbdce9ff3c3365206b1022c000" UNIQUE ("token_digest"), CONSTRAINT "CHK_f263ece0c92d519c25316b9e81" CHECK ("kind" IN ('staff', 'organizer')), CONSTRAINT "PK_3238ef96f18b355b671619111bc" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_3770497f99d78aca8c45c03f92" ON "sessions"  ("user_id", "company_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "company_memberships" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "company_id" uuid NOT NULL, "user_id" uuid NOT NULL, "role" text NOT NULL, "status" text NOT NULL DEFAULT 'active', "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_3e3b576111cb4e515fe08209398" UNIQUE ("company_id", "user_id"), CONSTRAINT "CHK_687b991611132809028041f4b9" CHECK ("status" IN ('active', 'disabled')), CONSTRAINT "CHK_3155a0a7656fedbf6d7c3839b2" CHECK ("role" IN ('admin', 'reviewer')), CONSTRAINT "PK_be83f1da23cb0c28ab4adfedf73" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_e7a4d43c675e7d8691e8ea0b65" ON "company_memberships"  ("user_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_3b599a0ba5d21016cd6670116b" ON "company_memberships"  ("company_id", "status") `,
    );
    await queryRunner.query(
      `ALTER TABLE "local_credentials" ADD CONSTRAINT "FK_7a6f4b10ccd0fc0135ffbca7dfb" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "sessions" ADD CONSTRAINT "FK_e6767e621b489943fdc7efbc481" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "sessions" ADD CONSTRAINT "FK_085d540d9f418cfbdc7bd55bb19" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "company_memberships" ADD CONSTRAINT "FK_cac5f26a37bd186d65b85b722ef" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "company_memberships" ADD CONSTRAINT "FK_e7a4d43c675e7d8691e8ea0b657" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );

    // Hand-written: access rules TypeORM does not track
    await queryRunner.query(`DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'grab_api') THEN
    CREATE ROLE grab_api NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
  END IF;
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'grab_worker') THEN
    CREATE ROLE grab_worker NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
  END IF;
  -- lets the connection that migrates switch to the runtime roles
  EXECUTE format('GRANT grab_api TO %I', current_user);
  EXECUTE format('GRANT grab_worker TO %I', current_user);
END $$`);
    await queryRunner.query(`CREATE SCHEMA IF NOT EXISTS app_private`);
    await queryRunner.query(`REVOKE ALL ON SCHEMA app_private FROM PUBLIC`);
    await queryRunner.query(`GRANT USAGE ON SCHEMA app_private TO grab_api`);
    await queryRunner.query(
      `GRANT USAGE ON SCHEMA public TO grab_api, grab_worker`,
    );
    await queryRunner.query(
      `ALTER TABLE "migrations" ENABLE ROW LEVEL SECURITY`,
    );
    await queryRunner.query(
      `ALTER TABLE "companies" ENABLE ROW LEVEL SECURITY`,
    );
    await queryRunner.query(`ALTER TABLE "users" ENABLE ROW LEVEL SECURITY`);
    await queryRunner.query(
      `ALTER TABLE "local_credentials" ENABLE ROW LEVEL SECURITY`,
    );
    await queryRunner.query(`ALTER TABLE "sessions" ENABLE ROW LEVEL SECURITY`);
    await queryRunner.query(
      `ALTER TABLE "company_memberships" ENABLE ROW LEVEL SECURITY`,
    );
    await queryRunner.query(`-- Supabase grants its public API roles access to new tables. They get nothing here.
DO $$
DECLARE api_role text;
BEGIN
  FOREACH api_role IN ARRAY ARRAY['anon', 'authenticated'] LOOP
    IF EXISTS (SELECT FROM pg_roles WHERE rolname = api_role) THEN
      EXECUTE format('REVOKE ALL ON companies, users, local_credentials, sessions, company_memberships, migrations FROM %I', api_role);
    END IF;
  END LOOP;
END $$`);
    await queryRunner.query(
      `GRANT SELECT ON "companies", "company_memberships" TO grab_api`,
    );
    await queryRunner.query(
      `GRANT UPDATE ("name", "updated_at") ON "companies" TO grab_api`,
    );
    await queryRunner.query(
      `GRANT UPDATE ("role", "status", "updated_at") ON "company_memberships" TO grab_api`,
    );
    await queryRunner.query(`GRANT SELECT ON "users" TO grab_api`);
    await queryRunner.query(
      `GRANT UPDATE ("name", "org", "phone", "updated_at") ON "users" TO grab_api`,
    );
    await queryRunner.query(`CREATE POLICY companies_read ON "companies" FOR SELECT TO grab_api, grab_worker
  USING ("id" = NULLIF(current_setting('app.company_id', true), '')::uuid)`);
    await queryRunner.query(`CREATE POLICY companies_admin ON "companies" FOR UPDATE TO grab_api
  USING ("id" = NULLIF(current_setting('app.company_id', true), '')::uuid AND current_setting('app.role', true) = 'admin')`);
    await queryRunner.query(`CREATE POLICY memberships_read ON "company_memberships" FOR SELECT TO grab_api
  USING ("company_id" = NULLIF(current_setting('app.company_id', true), '')::uuid
    AND (current_setting('app.role', true) IN ('admin', 'reviewer')
      OR "user_id" = NULLIF(current_setting('app.user_id', true), '')::uuid))`);
    await queryRunner.query(`CREATE POLICY memberships_admin ON "company_memberships" FOR UPDATE TO grab_api
  USING ("company_id" = NULLIF(current_setting('app.company_id', true), '')::uuid AND current_setting('app.role', true) = 'admin')`);
    await queryRunner.query(`-- Your own profile, and for staff the profiles of the people who work in this workspace
CREATE POLICY users_read ON "users" FOR SELECT TO grab_api
  USING ("id" = NULLIF(current_setting('app.user_id', true), '')::uuid
    OR (current_setting('app.role', true) IN ('admin', 'reviewer') AND EXISTS (
      SELECT 1 FROM company_memberships m
      WHERE m.user_id = users.id AND m.company_id = NULLIF(current_setting('app.company_id', true), '')::uuid)))`);
    await queryRunner.query(`CREATE POLICY users_own ON "users" FOR UPDATE TO grab_api
  USING ("id" = NULLIF(current_setting('app.user_id', true), '')::uuid)`);
    await queryRunner.query(`-- Sign-in happens before there is a tenant context. These narrow routines are the only way in.
CREATE FUNCTION app_private.portal(p_slug text)
RETURNS TABLE (id uuid, name text, reference_prefix text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT c.id, c.name, c.reference_prefix FROM companies c WHERE c.slug = p_slug AND c.status = 'active'
$$`);
    await queryRunner.query(`CREATE FUNCTION app_private.login_lookup(p_email text)
RETURNS TABLE (user_id uuid, password_hash text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT u.id, l.password_hash FROM users u JOIN local_credentials l ON l.user_id = u.id WHERE u.email = lower(p_email)
$$`);
    await queryRunner.query(`CREATE FUNCTION app_private.membership_of(p_company uuid, p_user uuid)
RETURNS TABLE (role text, status text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT m.role, m.status FROM company_memberships m WHERE m.company_id = p_company AND m.user_id = p_user
$$`);
    await queryRunner.query(`CREATE FUNCTION app_private.register(p_email text, p_name text, p_org text, p_hash text)
RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE new_id uuid := gen_random_uuid();
BEGIN
  INSERT INTO users (id, auth_subject, email, name, org) VALUES (new_id, new_id::text, lower(p_email), p_name, p_org)
  ON CONFLICT (email) DO NOTHING;
  IF NOT FOUND THEN RETURN NULL; END IF;
  INSERT INTO local_credentials (user_id, password_hash) VALUES (new_id, p_hash);
  RETURN new_id;
END $$`);
    await queryRunner.query(`CREATE FUNCTION app_private.session_create(p_company uuid, p_user uuid, p_kind text, p_digest text, p_expires timestamptz)
RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path = public, pg_temp AS $$
  INSERT INTO sessions (company_id, user_id, kind, token_digest, expires_at) VALUES (p_company, p_user, p_kind, p_digest, p_expires);
  UPDATE users SET last_active_at = now() WHERE id = p_user;
$$`);
    await queryRunner.query(`CREATE FUNCTION app_private.session_resolve(p_digest text)
RETURNS TABLE (company_id uuid, user_id uuid, kind text, name text, org text, email text, phone text,
  membership_role text, membership_status text, company_name text)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
#variable_conflict use_column
BEGIN
  UPDATE users u SET last_active_at = now() FROM sessions s
    WHERE s.token_digest = p_digest AND s.user_id = u.id AND s.revoked_at IS NULL AND s.expires_at > now()
      AND (u.last_active_at IS NULL OR u.last_active_at < now() - interval '5 minutes');
  RETURN QUERY
    SELECT s.company_id, s.user_id, s.kind, u.name, u.org, u.email, u.phone, m.role, m.status, c.name
    FROM sessions s
    JOIN users u ON u.id = s.user_id
    JOIN companies c ON c.id = s.company_id AND c.status = 'active'
    LEFT JOIN company_memberships m ON m.company_id = s.company_id AND m.user_id = s.user_id
    WHERE s.token_digest = p_digest AND s.revoked_at IS NULL AND s.expires_at > now();
END $$`);
    await queryRunner.query(`CREATE FUNCTION app_private.session_revoke(p_digest text)
RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path = public, pg_temp AS $$
  UPDATE sessions SET revoked_at = now() WHERE token_digest = p_digest AND revoked_at IS NULL
$$`);
    await queryRunner.query(`-- Ends the staff sessions of one person in the workspace of the current transaction only
CREATE FUNCTION app_private.session_revoke_staff(p_user uuid)
RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path = public, pg_temp AS $$
  UPDATE sessions SET revoked_at = now()
  WHERE user_id = p_user AND kind = 'staff' AND revoked_at IS NULL
    AND company_id = NULLIF(current_setting('app.company_id', true), '')::uuid
$$`);
    await queryRunner.query(
      `REVOKE ALL ON ALL FUNCTIONS IN SCHEMA app_private FROM PUBLIC`,
    );
    await queryRunner.query(
      `GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA app_private TO grab_api`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP SCHEMA IF EXISTS app_private CASCADE`);
    await queryRunner.query(`DROP POLICY IF EXISTS users_read ON "users"`);
    await queryRunner.query(
      `ALTER TABLE "company_memberships" DROP CONSTRAINT "FK_e7a4d43c675e7d8691e8ea0b657"`,
    );
    await queryRunner.query(
      `ALTER TABLE "company_memberships" DROP CONSTRAINT "FK_cac5f26a37bd186d65b85b722ef"`,
    );
    await queryRunner.query(
      `ALTER TABLE "sessions" DROP CONSTRAINT "FK_085d540d9f418cfbdc7bd55bb19"`,
    );
    await queryRunner.query(
      `ALTER TABLE "sessions" DROP CONSTRAINT "FK_e6767e621b489943fdc7efbc481"`,
    );
    await queryRunner.query(
      `ALTER TABLE "local_credentials" DROP CONSTRAINT "FK_7a6f4b10ccd0fc0135ffbca7dfb"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_3b599a0ba5d21016cd6670116b"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_e7a4d43c675e7d8691e8ea0b65"`,
    );
    await queryRunner.query(`DROP TABLE "company_memberships"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_3770497f99d78aca8c45c03f92"`,
    );
    await queryRunner.query(`DROP TABLE "sessions"`);
    await queryRunner.query(`DROP TABLE "local_credentials"`);
    await queryRunner.query(`DROP TABLE "users"`);
    await queryRunner.query(`DROP TABLE "companies"`);
  }
}
