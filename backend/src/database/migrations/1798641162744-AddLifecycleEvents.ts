import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddLifecycleEvents1798641162744 implements MigrationInterface {
  name = 'AddLifecycleEvents1798641162744';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "proposal_events" DROP CONSTRAINT "CHK_1311c37d45aa65ff0753ab83ca"`,
    );
    await queryRunner.query(
      `ALTER TABLE "proposal_events" DROP CONSTRAINT "CHK_befeceab0826119c4c08bbf69b"`,
    );
    await queryRunner.query(
      `ALTER TABLE "proposal_events" DROP CONSTRAINT "FK_a6242967f92d92266ffdcd36d60"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_9dfa36b2f3d4a39395bb06c8aa"`,
    );
    await queryRunner.query(
      `ALTER TABLE "proposal_events" ALTER COLUMN "actor_id" DROP NOT NULL`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_9dfa36b2f3d4a39395bb06c8aa" ON "proposal_events"  ("company_id", "proposal_id", "actor_id", "command_id") WHERE "command_id" IS NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "proposal_events" ADD CONSTRAINT "CHK_cfc7374fa12f9cb90e77930316" CHECK ("actor_id" IS NOT NULL OR "actor_role" = 'system')`,
    );
    await queryRunner.query(
      `ALTER TABLE "proposal_events" ADD CONSTRAINT "CHK_23cb9a1cdb64180476d4cc09cf" CHECK ("actor_role" IN ('organizer', 'reviewer', 'admin', 'system'))`,
    );
    await queryRunner.query(
      `ALTER TABLE "proposal_events" ADD CONSTRAINT "CHK_dfd2f20bbd142b48a1ee4f19ce" CHECK ("type" IN ('sent', 'asked', 'replied', 'message', 'offer', 'changes', 'accepted', 'declined', 'task', 'note', 'approval', 'analysis', 'assign', 'selected', 'approved', 'returned', 'refused', 'retained', 'withdrawn', 'expired'))`,
    );
    await queryRunner.query(
      `ALTER TABLE "proposal_events" ADD CONSTRAINT "FK_a6242967f92d92266ffdcd36d60" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    // An organizer does not read the steps of the approval inside Grab
    await queryRunner.query(`DROP POLICY events_read ON "proposal_events"`);
    await queryRunner.query(
      `DROP POLICY events_organizer ON "proposal_events"`,
    );
    await queryRunner.query(`DROP POLICY events_staff ON "proposal_events"`);
    await queryRunner.query(`DROP POLICY events_worker ON "proposal_events"`);
    await queryRunner.query(`CREATE POLICY events_read ON "proposal_events" FOR SELECT TO grab_api, grab_worker
  USING ("company_id" = NULLIF(current_setting('app.company_id', true), '')::uuid
    AND (current_setting('app.role', true) IN ('admin', 'reviewer', 'worker')
      OR ("type" NOT IN ('note', 'approval', 'approved', 'returned', 'analysis', 'assign')
        AND EXISTS (SELECT 1 FROM proposals p WHERE p.id = proposal_events.proposal_id))))`);
    await queryRunner.query(`CREATE POLICY events_organizer ON "proposal_events" FOR INSERT TO grab_api
  WITH CHECK ("company_id" = NULLIF(current_setting('app.company_id', true), '')::uuid
    AND current_setting('app.role', true) = 'organizer'
    AND "actor_id" = NULLIF(current_setting('app.user_id', true), '')::uuid
    AND "actor_role" = 'organizer'
    AND "type" IN ('sent', 'replied', 'changes', 'accepted', 'declined', 'withdrawn')
    AND EXISTS (SELECT 1 FROM proposals p WHERE p.id = proposal_events.proposal_id))`);
    // A reviewer writes offers and an admin approves them. Neither can do the work of the other
    await queryRunner.query(`CREATE POLICY events_reviewer ON "proposal_events" FOR INSERT TO grab_api
  WITH CHECK ("company_id" = NULLIF(current_setting('app.company_id', true), '')::uuid
    AND current_setting('app.role', true) = 'reviewer'
    AND "actor_id" = NULLIF(current_setting('app.user_id', true), '')::uuid
    AND "actor_role" = 'reviewer'
    AND "type" IN ('assign', 'asked', 'selected', 'approval', 'returned', 'offer', 'retained', 'declined', 'withdrawn'))`);
    await queryRunner.query(`CREATE POLICY events_admin ON "proposal_events" FOR INSERT TO grab_api
  WITH CHECK ("company_id" = NULLIF(current_setting('app.company_id', true), '')::uuid
    AND current_setting('app.role', true) = 'admin'
    AND "actor_id" = NULLIF(current_setting('app.user_id', true), '')::uuid
    AND "actor_role" = 'admin'
    AND "type" IN ('approved', 'returned', 'refused'))`);
    await queryRunner.query(`CREATE POLICY events_worker ON "proposal_events" FOR INSERT TO grab_worker
  WITH CHECK ("company_id" = NULLIF(current_setting('app.company_id', true), '')::uuid
    AND current_setting('app.role', true) = 'worker'
    AND ("type" = 'analysis' OR ("type" = 'expired' AND "actor_role" = 'system' AND "actor_id" IS NULL)))`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP POLICY events_read ON "proposal_events"`);
    await queryRunner.query(
      `DROP POLICY events_organizer ON "proposal_events"`,
    );
    await queryRunner.query(`DROP POLICY events_reviewer ON "proposal_events"`);
    await queryRunner.query(`DROP POLICY events_admin ON "proposal_events"`);
    await queryRunner.query(`DROP POLICY events_worker ON "proposal_events"`);
    await queryRunner.query(`CREATE POLICY events_read ON "proposal_events" FOR SELECT TO grab_api, grab_worker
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
    // Fails while the history holds one of the new entries: history is never removed
    await queryRunner.query(
      `ALTER TABLE "proposal_events" DROP CONSTRAINT "FK_a6242967f92d92266ffdcd36d60"`,
    );
    await queryRunner.query(
      `ALTER TABLE "proposal_events" DROP CONSTRAINT "CHK_dfd2f20bbd142b48a1ee4f19ce"`,
    );
    await queryRunner.query(
      `ALTER TABLE "proposal_events" DROP CONSTRAINT "CHK_23cb9a1cdb64180476d4cc09cf"`,
    );
    await queryRunner.query(
      `ALTER TABLE "proposal_events" DROP CONSTRAINT "CHK_cfc7374fa12f9cb90e77930316"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_9dfa36b2f3d4a39395bb06c8aa"`,
    );
    await queryRunner.query(
      `ALTER TABLE "proposal_events" ALTER COLUMN "actor_id" SET NOT NULL`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_9dfa36b2f3d4a39395bb06c8aa" ON "proposal_events" USING btree ("actor_id", "command_id", "company_id", "proposal_id") WHERE (command_id IS NOT NULL)`,
    );
    await queryRunner.query(
      `ALTER TABLE "proposal_events" ADD CONSTRAINT "FK_a6242967f92d92266ffdcd36d60" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "proposal_events" ADD CONSTRAINT "CHK_befeceab0826119c4c08bbf69b" CHECK ((type = ANY (ARRAY['sent'::text, 'asked'::text, 'replied'::text, 'message'::text, 'offer'::text, 'changes'::text, 'accepted'::text, 'declined'::text, 'task'::text, 'note'::text, 'approval'::text, 'analysis'::text, 'assign'::text])))`,
    );
    await queryRunner.query(
      `ALTER TABLE "proposal_events" ADD CONSTRAINT "CHK_1311c37d45aa65ff0753ab83ca" CHECK ((actor_role = ANY (ARRAY['organizer'::text, 'reviewer'::text])))`,
    );
  }
}
