import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateProposals1798373174695 implements MigrationInterface {
  name = 'CreateProposals1798373174695';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "proposals" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "company_id" uuid NOT NULL, "owner_id" uuid NOT NULL, "submission_id" uuid NOT NULL, "request_fingerprint" text NOT NULL, "ref" text NOT NULL, "name" text NOT NULL, "org" text NOT NULL, "contact" jsonb NOT NULL, "event_date" date, "submitted_at" TIMESTAMP WITH TIME ZONE NOT NULL, CONSTRAINT "UQ_03686f304ff010591c9ce8caec3" UNIQUE ("company_id", "id"), CONSTRAINT "UQ_27d9bece3ea23cc63b345e5c2da" UNIQUE ("company_id", "ref"), CONSTRAINT "UQ_6d220f3c9c23daccd1162379b73" UNIQUE ("company_id", "owner_id", "submission_id"), CONSTRAINT "PK_db524c8db8e126a38a2f16d8cac" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_78067929bca2ea37bf959d6c99" ON "proposals"  ("company_id", "owner_id", "submitted_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_8788aebb458ed897699ef7a7a1" ON "proposals"  ("company_id", "submitted_at") `,
    );
    await queryRunner.query(
      `CREATE TABLE "proposal_events" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "company_id" uuid NOT NULL, "proposal_id" uuid NOT NULL, "seq" SERIAL NOT NULL, "type" text NOT NULL, "actor_id" uuid NOT NULL, "actor_role" text NOT NULL, "actor_name" text NOT NULL, "at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "command_id" text, "request_fingerprint" text, "document_id" uuid, "data" jsonb NOT NULL DEFAULT '{}', CONSTRAINT "UQ_8e6bbd5b0b622e66baca188e002" UNIQUE ("company_id", "id"), CONSTRAINT "UQ_811e826b99acdd61a8a33c72a5f" UNIQUE ("company_id", "proposal_id", "seq"), CONSTRAINT "CHK_1311c37d45aa65ff0753ab83ca" CHECK ("actor_role" IN ('organizer', 'reviewer')), CONSTRAINT "CHK_befeceab0826119c4c08bbf69b" CHECK ("type" IN ('sent', 'asked', 'replied', 'message', 'offer', 'changes', 'accepted', 'declined', 'task', 'note', 'approval', 'analysis', 'assign')), CONSTRAINT "PK_9b628caa7e25607d4e7196b32b7" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_9dfa36b2f3d4a39395bb06c8aa" ON "proposal_events"  ("company_id", "proposal_id", "actor_id", "command_id") WHERE "command_id" IS NOT NULL`,
    );
    await queryRunner.query(
      `CREATE TABLE "notification_reads" ("company_id" uuid NOT NULL, "user_id" uuid NOT NULL, "event_id" uuid NOT NULL, "read_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_742607f709f3ad5cb4dd0b35787" PRIMARY KEY ("company_id", "user_id", "event_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_d3ca08e24b15624a93edb16aea" ON "notification_reads"  ("company_id", "event_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "proposal_drafts" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "company_id" uuid NOT NULL, "owner_id" uuid NOT NULL, "submission_id" uuid NOT NULL, "contact" jsonb NOT NULL DEFAULT '{}', "document_id" uuid, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_1df9f45dbe7e4bee5ad8db2d846" UNIQUE ("company_id", "owner_id"), CONSTRAINT "PK_d67934605c80250414da1540b88" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_d1279f6c161d22d1777b6151c9" ON "proposal_drafts"  ("document_id") `,
    );
    await queryRunner.query(`ALTER TABLE "documents" ADD "proposal_id" uuid`);
    await queryRunner.query(`ALTER TABLE "documents" ADD "version" integer`);
    await queryRunner.query(
      `ALTER TABLE "documents" ADD CONSTRAINT "CHK_91bf9c367af9ea3290b646a215" CHECK ("version" > 0)`,
    );
    await queryRunner.query(
      `ALTER TABLE "documents" ADD CONSTRAINT "CHK_0548b06d4ac3b23ac260392169" CHECK (("proposal_id" IS NULL) = ("version" IS NULL))`,
    );
    await queryRunner.query(
      `ALTER TABLE "documents" ADD CONSTRAINT "UQ_fd78c91f2e330370dd983ee8e81" UNIQUE ("company_id", "proposal_id", "id")`,
    );
    await queryRunner.query(
      `ALTER TABLE "documents" ADD CONSTRAINT "UQ_befa1fc4f934828ac07863d6d76" UNIQUE ("company_id", "proposal_id", "version")`,
    );
    await queryRunner.query(
      `ALTER TABLE "proposals" ADD CONSTRAINT "FK_abccf2b6257e334690d894d7069" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "proposals" ADD CONSTRAINT "FK_86a502cfbb7d9328b1ffb1c9b36" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "documents" ADD CONSTRAINT "FK_1a6d8d6a6ce7c56bf80801137aa" FOREIGN KEY ("company_id", "proposal_id") REFERENCES "proposals"("company_id","id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "proposal_events" ADD CONSTRAINT "FK_4122afd408efa26159e9038f7c1" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "proposal_events" ADD CONSTRAINT "FK_a6242967f92d92266ffdcd36d60" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "proposal_events" ADD CONSTRAINT "FK_0bd7fbd617c2dc5ef6f834019bd" FOREIGN KEY ("company_id", "proposal_id", "document_id") REFERENCES "documents"("company_id","proposal_id","id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "proposal_events" ADD CONSTRAINT "FK_171c1177f2850d72f9e61d235c1" FOREIGN KEY ("company_id", "proposal_id") REFERENCES "proposals"("company_id","id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "notification_reads" ADD CONSTRAINT "FK_7a2bc8e685854d2a3bfb34b0649" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "notification_reads" ADD CONSTRAINT "FK_8a89aac7f3083b0fceadc99c404" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "notification_reads" ADD CONSTRAINT "FK_d3ca08e24b15624a93edb16aea9" FOREIGN KEY ("company_id", "event_id") REFERENCES "proposal_events"("company_id","id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "proposal_drafts" ADD CONSTRAINT "FK_78e8103dc71d982bdc2bf26783d" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "proposal_drafts" ADD CONSTRAINT "FK_ec5750bfc9949056b40e068097e" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "proposal_drafts" ADD CONSTRAINT "FK_28c24699fef0d62abea5eccf303" FOREIGN KEY ("company_id", "document_id") REFERENCES "documents"("company_id","id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );

    // Hand-written: access rules TypeORM does not track
    await queryRunner.query(
      `ALTER TABLE "proposals" ENABLE ROW LEVEL SECURITY`,
    );
    await queryRunner.query(
      `ALTER TABLE "proposal_events" ENABLE ROW LEVEL SECURITY`,
    );
    await queryRunner.query(
      `ALTER TABLE "proposal_drafts" ENABLE ROW LEVEL SECURITY`,
    );
    await queryRunner.query(
      `ALTER TABLE "notification_reads" ENABLE ROW LEVEL SECURITY`,
    );
    await queryRunner.query(`DO $$
DECLARE api_role text;
BEGIN
  FOREACH api_role IN ARRAY ARRAY['anon', 'authenticated'] LOOP
    IF EXISTS (SELECT FROM pg_roles WHERE rolname = api_role) THEN
      EXECUTE format('REVOKE ALL ON proposals, proposal_events, proposal_drafts, notification_reads FROM %I', api_role);
    END IF;
  END LOOP;
END $$`);
    await queryRunner.query(`-- Human references such as GP-1041. Gaps are fine
CREATE SEQUENCE app_private.proposal_ref START 1041`);
    await queryRunner.query(
      `GRANT USAGE ON SEQUENCE app_private.proposal_ref TO grab_api`,
    );
    await queryRunner.query(
      `GRANT USAGE ON SEQUENCE "proposal_events_seq_seq" TO grab_api, grab_worker`,
    );
    await queryRunner.query(`GRANT USAGE ON SCHEMA app_private TO grab_worker`);
    await queryRunner.query(
      `GRANT SELECT, INSERT ON "proposals", "proposal_events", "notification_reads" TO grab_api`,
    );
    await queryRunner.query(`-- SELECT ... FOR UPDATE needs a column privilege. The policies below let no update through
GRANT UPDATE ("id") ON "proposals" TO grab_api, grab_worker`);
    await queryRunner.query(
      `GRANT SELECT, INSERT, UPDATE, DELETE ON "proposal_drafts" TO grab_api`,
    );
    await queryRunner.query(
      `GRANT UPDATE ("proposal_id", "version") ON "documents" TO grab_api`,
    );
    await queryRunner.query(
      `GRANT SELECT ON "proposals", "proposal_events", "documents" TO grab_worker`,
    );
    await queryRunner.query(`GRANT INSERT ON "proposal_events" TO grab_worker`);
    await queryRunner.query(`CREATE POLICY proposals_read ON "proposals" FOR SELECT TO grab_api, grab_worker
  USING ("company_id" = NULLIF(current_setting('app.company_id', true), '')::uuid
    AND (current_setting('app.role', true) IN ('admin', 'reviewer', 'worker')
      OR "owner_id" = NULLIF(current_setting('app.user_id', true), '')::uuid))`);
    await queryRunner.query(`CREATE POLICY proposals_submit ON "proposals" FOR INSERT TO grab_api
  WITH CHECK ("company_id" = NULLIF(current_setting('app.company_id', true), '')::uuid
    AND current_setting('app.role', true) = 'organizer'
    AND "owner_id" = NULLIF(current_setting('app.user_id', true), '')::uuid)`);
    await queryRunner.query(`CREATE POLICY proposals_lock ON "proposals" FOR UPDATE TO grab_api, grab_worker
  USING ("company_id" = NULLIF(current_setting('app.company_id', true), '')::uuid
    AND (current_setting('app.role', true) IN ('admin', 'reviewer', 'worker')
      OR "owner_id" = NULLIF(current_setting('app.user_id', true), '')::uuid))
  WITH CHECK (false)`);
    await queryRunner.query(`-- An organizer reads the public entries of the cases they can see, which are their own
CREATE POLICY events_read ON "proposal_events" FOR SELECT TO grab_api, grab_worker
  USING ("company_id" = NULLIF(current_setting('app.company_id', true), '')::uuid
    AND (current_setting('app.role', true) IN ('admin', 'reviewer', 'worker')
      OR ("type" NOT IN ('note', 'approval', 'analysis', 'assign')
        AND EXISTS (SELECT 1 FROM proposals p WHERE p.id = proposal_events.proposal_id))))`);
    await queryRunner.query(`CREATE POLICY events_organizer ON "proposal_events" FOR INSERT TO grab_api
  WITH CHECK ("company_id" = NULLIF(current_setting('app.company_id', true), '')::uuid
    AND current_setting('app.role', true) = 'organizer'
    AND "actor_id" = NULLIF(current_setting('app.user_id', true), '')::uuid
    AND "actor_role" = 'organizer'
    AND "type" IN ('sent', 'changes', 'accepted', 'declined')
    AND EXISTS (SELECT 1 FROM proposals p WHERE p.id = proposal_events.proposal_id))`);
    await queryRunner.query(`CREATE POLICY events_staff ON "proposal_events" FOR INSERT TO grab_api
  WITH CHECK ("company_id" = NULLIF(current_setting('app.company_id', true), '')::uuid
    AND current_setting('app.role', true) IN ('admin', 'reviewer')
    AND "actor_id" = NULLIF(current_setting('app.user_id', true), '')::uuid
    AND "actor_role" = 'reviewer'
    AND "type" IN ('assign', 'offer', 'declined'))`);
    await queryRunner.query(`CREATE POLICY events_worker ON "proposal_events" FOR INSERT TO grab_worker
  WITH CHECK ("company_id" = NULLIF(current_setting('app.company_id', true), '')::uuid
    AND current_setting('app.role', true) = 'worker'
    AND "type" = 'analysis')`);
    await queryRunner.query(`CREATE POLICY documents_submitted ON "documents" FOR SELECT TO grab_api, grab_worker
  USING ("company_id" = NULLIF(current_setting('app.company_id', true), '')::uuid
    AND "proposal_id" IS NOT NULL
    AND current_setting('app.role', true) IN ('admin', 'reviewer', 'worker'))`);
    await queryRunner.query(`CREATE POLICY drafts_own ON "proposal_drafts" TO grab_api
  USING ("company_id" = NULLIF(current_setting('app.company_id', true), '')::uuid
    AND "owner_id" = NULLIF(current_setting('app.user_id', true), '')::uuid)`);
    await queryRunner.query(`CREATE POLICY reads_own ON "notification_reads" TO grab_api
  USING ("company_id" = NULLIF(current_setting('app.company_id', true), '')::uuid
    AND "user_id" = NULLIF(current_setting('app.user_id', true), '')::uuid)`);
    await queryRunner.query(`CREATE TRIGGER proposals_immutable BEFORE UPDATE OR DELETE ON "proposals"
  FOR EACH ROW EXECUTE FUNCTION app_private.forbid_change()`);
    await queryRunner.query(`CREATE TRIGGER events_immutable BEFORE UPDATE OR DELETE ON "proposal_events"
  FOR EACH ROW EXECUTE FUNCTION app_private.forbid_change()`);
    await queryRunner.query(`-- A submitted PDF is history: it is never rewritten or removed
CREATE TRIGGER documents_submitted_immutable BEFORE UPDATE OR DELETE ON "documents"
  FOR EACH ROW WHEN (OLD.proposal_id IS NOT NULL) EXECUTE FUNCTION app_private.forbid_change()`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP TRIGGER IF EXISTS documents_submitted_immutable ON "documents"`,
    );
    await queryRunner.query(
      `DROP POLICY IF EXISTS documents_submitted ON "documents"`,
    );
    await queryRunner.query(
      `DROP POLICY IF EXISTS events_read ON "proposal_events"`,
    );
    await queryRunner.query(
      `DROP POLICY IF EXISTS events_organizer ON "proposal_events"`,
    );
    await queryRunner.query(`DROP SEQUENCE IF EXISTS app_private.proposal_ref`);
    await queryRunner.query(
      `ALTER TABLE "proposal_drafts" DROP CONSTRAINT "FK_28c24699fef0d62abea5eccf303"`,
    );
    await queryRunner.query(
      `ALTER TABLE "proposal_drafts" DROP CONSTRAINT "FK_ec5750bfc9949056b40e068097e"`,
    );
    await queryRunner.query(
      `ALTER TABLE "proposal_drafts" DROP CONSTRAINT "FK_78e8103dc71d982bdc2bf26783d"`,
    );
    await queryRunner.query(
      `ALTER TABLE "notification_reads" DROP CONSTRAINT "FK_d3ca08e24b15624a93edb16aea9"`,
    );
    await queryRunner.query(
      `ALTER TABLE "notification_reads" DROP CONSTRAINT "FK_8a89aac7f3083b0fceadc99c404"`,
    );
    await queryRunner.query(
      `ALTER TABLE "notification_reads" DROP CONSTRAINT "FK_7a2bc8e685854d2a3bfb34b0649"`,
    );
    await queryRunner.query(
      `ALTER TABLE "proposal_events" DROP CONSTRAINT "FK_171c1177f2850d72f9e61d235c1"`,
    );
    await queryRunner.query(
      `ALTER TABLE "proposal_events" DROP CONSTRAINT "FK_0bd7fbd617c2dc5ef6f834019bd"`,
    );
    await queryRunner.query(
      `ALTER TABLE "proposal_events" DROP CONSTRAINT "FK_a6242967f92d92266ffdcd36d60"`,
    );
    await queryRunner.query(
      `ALTER TABLE "proposal_events" DROP CONSTRAINT "FK_4122afd408efa26159e9038f7c1"`,
    );
    await queryRunner.query(
      `ALTER TABLE "documents" DROP CONSTRAINT "FK_1a6d8d6a6ce7c56bf80801137aa"`,
    );
    await queryRunner.query(
      `ALTER TABLE "proposals" DROP CONSTRAINT "FK_86a502cfbb7d9328b1ffb1c9b36"`,
    );
    await queryRunner.query(
      `ALTER TABLE "proposals" DROP CONSTRAINT "FK_abccf2b6257e334690d894d7069"`,
    );
    await queryRunner.query(
      `ALTER TABLE "documents" DROP CONSTRAINT "UQ_befa1fc4f934828ac07863d6d76"`,
    );
    await queryRunner.query(
      `ALTER TABLE "documents" DROP CONSTRAINT "UQ_fd78c91f2e330370dd983ee8e81"`,
    );
    await queryRunner.query(
      `ALTER TABLE "documents" DROP CONSTRAINT "CHK_0548b06d4ac3b23ac260392169"`,
    );
    await queryRunner.query(
      `ALTER TABLE "documents" DROP CONSTRAINT "CHK_91bf9c367af9ea3290b646a215"`,
    );
    await queryRunner.query(`ALTER TABLE "documents" DROP COLUMN "version"`);
    await queryRunner.query(
      `ALTER TABLE "documents" DROP COLUMN "proposal_id"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_d1279f6c161d22d1777b6151c9"`,
    );
    await queryRunner.query(`DROP TABLE "proposal_drafts"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_d3ca08e24b15624a93edb16aea"`,
    );
    await queryRunner.query(`DROP TABLE "notification_reads"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_9dfa36b2f3d4a39395bb06c8aa"`,
    );
    await queryRunner.query(`DROP TABLE "proposal_events"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_8788aebb458ed897699ef7a7a1"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_78067929bca2ea37bf959d6c99"`,
    );
    await queryRunner.query(`DROP TABLE "proposals"`);
  }
}
