import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateManagementAndPolicy1798372944265 implements MigrationInterface {
  name = 'CreateManagementAndPolicy1798372944265';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "company_config_versions" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "company_id" uuid NOT NULL, "version" integer NOT NULL, "criteria" jsonb NOT NULL, "products" jsonb NOT NULL, "duties" jsonb NOT NULL, "policy" jsonb NOT NULL, "created_by" uuid, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_8a93f3eb32102ed1bc69ab79867" UNIQUE ("company_id", "id"), CONSTRAINT "UQ_2d43b5d58ad677fb278df3a65c9" UNIQUE ("company_id", "version"), CONSTRAINT "CHK_9f8155be7ee4b99cd01b42a0e5" CHECK ("version" > 0), CONSTRAINT "PK_f34d86ee258e076b9f6c233b6ae" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "password_reset_tokens" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "user_id" uuid NOT NULL, "token_digest" text NOT NULL, "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL, "used_at" TIMESTAMP WITH TIME ZONE, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_3862d2422d925b3e4a084762160" UNIQUE ("token_digest"), CONSTRAINT "PK_d16bebd73e844c48bca50ff8d3d" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_52ac39dd8a28730c63aeb428c9" ON "password_reset_tokens"  ("user_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "company_invitations" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "company_id" uuid NOT NULL, "email" text NOT NULL, "name" text NOT NULL, "invited_by" uuid NOT NULL, "role" text NOT NULL, "token_digest" text NOT NULL, "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL, "redeemed_at" TIMESTAMP WITH TIME ZONE, "revoked_at" TIMESTAMP WITH TIME ZONE, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_8683e97f6fc63568ecda09041cb" UNIQUE ("token_digest"), CONSTRAINT "CHK_fdbb785d33da38821b3ec1eef1" CHECK ("role" IN ('admin', 'reviewer')), CONSTRAINT "PK_f73da096e85d9dcfaee9fb4ea5e" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_5cb88b19f591dacdea1a2e88a3" ON "company_invitations"  ("company_id", "email") WHERE "redeemed_at" IS NULL AND "revoked_at" IS NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "company_config_versions" ADD CONSTRAINT "FK_01599346ce5dfa7447f9d1e7390" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "company_config_versions" ADD CONSTRAINT "FK_5d66f737957ec9e1f7da69c7f28" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "password_reset_tokens" ADD CONSTRAINT "FK_52ac39dd8a28730c63aeb428c9c" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "company_invitations" ADD CONSTRAINT "FK_299a0145ecb210cee972d1cc3c8" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "company_invitations" ADD CONSTRAINT "FK_ae5d05a58591a6715bfa5768f87" FOREIGN KEY ("invited_by") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );

    // Hand-written: access rules TypeORM does not track
    await queryRunner.query(
      `ALTER TABLE "password_reset_tokens" ENABLE ROW LEVEL SECURITY`,
    );
    await queryRunner.query(
      `ALTER TABLE "company_invitations" ENABLE ROW LEVEL SECURITY`,
    );
    await queryRunner.query(
      `ALTER TABLE "company_config_versions" ENABLE ROW LEVEL SECURITY`,
    );
    await queryRunner.query(`DO $$
DECLARE api_role text;
BEGIN
  FOREACH api_role IN ARRAY ARRAY['anon', 'authenticated'] LOOP
    IF EXISTS (SELECT FROM pg_roles WHERE rolname = api_role) THEN
      EXECUTE format('REVOKE ALL ON password_reset_tokens, company_invitations, company_config_versions FROM %I', api_role);
    END IF;
  END LOOP;
END $$`);
    await queryRunner.query(
      `GRANT SELECT, INSERT ON "company_invitations" TO grab_api`,
    );
    await queryRunner.query(
      `GRANT UPDATE ("revoked_at") ON "company_invitations" TO grab_api`,
    );
    await queryRunner.query(
      `GRANT SELECT, INSERT ON "company_config_versions" TO grab_api`,
    );
    await queryRunner.query(
      `GRANT SELECT ON "company_config_versions", "companies" TO grab_worker`,
    );
    await queryRunner.query(`CREATE POLICY invitations_admin ON "company_invitations" TO grab_api
  USING ("company_id" = NULLIF(current_setting('app.company_id', true), '')::uuid AND current_setting('app.role', true) = 'admin')`);
    await queryRunner.query(`CREATE POLICY config_read ON "company_config_versions" FOR SELECT TO grab_api, grab_worker
  USING ("company_id" = NULLIF(current_setting('app.company_id', true), '')::uuid
    AND current_setting('app.role', true) IN ('admin', 'reviewer', 'worker'))`);
    await queryRunner.query(`CREATE POLICY config_publish ON "company_config_versions" FOR INSERT TO grab_api
  WITH CHECK ("company_id" = NULLIF(current_setting('app.company_id', true), '')::uuid AND current_setting('app.role', true) = 'admin')`);
    await queryRunner.query(`-- Published configuration is history: nothing rewrites it, not even the table owner by mistake
CREATE FUNCTION app_private.forbid_change() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION '% rows cannot be changed or deleted', TG_TABLE_NAME USING ERRCODE = 'restrict_violation';
END $$`);
    await queryRunner.query(`CREATE TRIGGER config_versions_immutable BEFORE UPDATE OR DELETE ON "company_config_versions"
  FOR EACH ROW EXECUTE FUNCTION app_private.forbid_change()`);
    await queryRunner.query(`CREATE FUNCTION app_private.reset_create(p_email text, p_digest text, p_expires timestamptz)
RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
BEGIN
  INSERT INTO password_reset_tokens (user_id, token_digest, expires_at)
    SELECT id, p_digest, p_expires FROM users WHERE email = lower(p_email);
  RETURN FOUND;
END $$`);
    await queryRunner.query(`CREATE FUNCTION app_private.reset_redeem(p_digest text, p_hash text)
RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE target uuid;
BEGIN
  UPDATE password_reset_tokens SET used_at = now()
    WHERE token_digest = p_digest AND used_at IS NULL AND expires_at > now()
    RETURNING user_id INTO target;
  IF target IS NULL THEN RETURN false; END IF;
  INSERT INTO local_credentials (user_id, password_hash) VALUES (target, p_hash)
    ON CONFLICT (user_id) DO UPDATE SET password_hash = excluded.password_hash;
  UPDATE password_reset_tokens SET used_at = now() WHERE user_id = target AND used_at IS NULL;
  UPDATE sessions SET revoked_at = now() WHERE user_id = target AND revoked_at IS NULL;
  RETURN true;
END $$`);
    await queryRunner.query(`-- One transaction: the link is spent only if the account and the membership are stored with it
CREATE FUNCTION app_private.invitation_redeem(p_company uuid, p_digest text, p_email text, p_hash text)
RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  invite company_invitations%ROWTYPE;
  target uuid;
BEGIN
  UPDATE company_invitations SET redeemed_at = now()
    WHERE company_id = p_company AND token_digest = p_digest AND email = lower(p_email)
      AND redeemed_at IS NULL AND revoked_at IS NULL AND expires_at > now()
    RETURNING * INTO invite;
  IF invite.id IS NULL THEN RETURN NULL; END IF;
  target := gen_random_uuid();
  INSERT INTO users (id, auth_subject, email, name) VALUES (target, target::text, invite.email, invite.name)
    ON CONFLICT (email) DO NOTHING;
  SELECT id INTO target FROM users WHERE email = invite.email;
  INSERT INTO local_credentials (user_id, password_hash) VALUES (target, p_hash)
    ON CONFLICT (user_id) DO UPDATE SET password_hash = excluded.password_hash;
  UPDATE sessions SET revoked_at = now() WHERE user_id = target AND revoked_at IS NULL;
  UPDATE password_reset_tokens SET used_at = now() WHERE user_id = target AND used_at IS NULL;
  INSERT INTO company_memberships (company_id, user_id, role, status) VALUES (p_company, target, invite.role, 'active')
    ON CONFLICT (company_id, user_id) DO NOTHING;
  RETURN target;
END $$`);
    await queryRunner.query(
      `REVOKE ALL ON ALL FUNCTIONS IN SCHEMA app_private FROM PUBLIC`,
    );
    await queryRunner.query(`GRANT EXECUTE ON FUNCTION app_private.reset_create(text, text, timestamptz), app_private.reset_redeem(text, text),
  app_private.invitation_redeem(uuid, text, text, text) TO grab_api`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP FUNCTION IF EXISTS app_private.invitation_redeem(uuid, text, text, text), app_private.reset_redeem(text, text), app_private.reset_create(text, text, timestamptz)`,
    );
    await queryRunner.query(
      `DROP TRIGGER IF EXISTS config_versions_immutable ON "company_config_versions"`,
    );
    await queryRunner.query(
      `DROP FUNCTION IF EXISTS app_private.forbid_change()`,
    );
    await queryRunner.query(
      `ALTER TABLE "company_invitations" DROP CONSTRAINT "FK_ae5d05a58591a6715bfa5768f87"`,
    );
    await queryRunner.query(
      `ALTER TABLE "company_invitations" DROP CONSTRAINT "FK_299a0145ecb210cee972d1cc3c8"`,
    );
    await queryRunner.query(
      `ALTER TABLE "password_reset_tokens" DROP CONSTRAINT "FK_52ac39dd8a28730c63aeb428c9c"`,
    );
    await queryRunner.query(
      `ALTER TABLE "company_config_versions" DROP CONSTRAINT "FK_5d66f737957ec9e1f7da69c7f28"`,
    );
    await queryRunner.query(
      `ALTER TABLE "company_config_versions" DROP CONSTRAINT "FK_01599346ce5dfa7447f9d1e7390"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_5cb88b19f591dacdea1a2e88a3"`,
    );
    await queryRunner.query(`DROP TABLE "company_invitations"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_52ac39dd8a28730c63aeb428c9"`,
    );
    await queryRunner.query(`DROP TABLE "password_reset_tokens"`);
    await queryRunner.query(`DROP TABLE "company_config_versions"`);
  }
}
