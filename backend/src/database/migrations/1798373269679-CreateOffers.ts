import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateOffers1798373269679 implements MigrationInterface {
  name = 'CreateOffers1798373269679';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "offers" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "company_id" uuid NOT NULL, "proposal_id" uuid NOT NULL, "author_id" uuid NOT NULL, "kind" text NOT NULL, "draft_kind" text, "version" integer, "config_version_id" uuid, "currency" text NOT NULL DEFAULT 'USD', "terms" jsonb NOT NULL, "total" integer, "sent_at" TIMESTAMP WITH TIME ZONE, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_26ee6fd1a8c01bbc34844c1f8cd" UNIQUE ("company_id", "proposal_id", "id"), CONSTRAINT "CHK_47738782816d5c44503e3e4c39" CHECK ("kind" <> 'sent' OR ("version" IS NOT NULL AND "version" > 0 AND "total" IS NOT NULL AND "total" > 0 AND "sent_at" IS NOT NULL AND "config_version_id" IS NOT NULL)), CONSTRAINT "CHK_da45bb865efcbf9463346bb584" CHECK (("kind" = 'draft') = ("draft_kind" IS NOT NULL)), CONSTRAINT "CHK_2c034cf1e99df8ba2bc11193be" CHECK ("draft_kind" IN ('own', 'suggested')), CONSTRAINT "CHK_1bedd25c65e95694975ff10c4b" CHECK ("kind" IN ('draft', 'sent')), CONSTRAINT "PK_4c88e956195bba85977da21b8f4" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_110e98019ab442df1af9988659" ON "offers"  ("company_id", "proposal_id", "version") WHERE "kind" = 'sent'`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_ee24d9f52e016b6c72f0a91a48" ON "offers"  ("company_id", "proposal_id", "draft_kind") WHERE "kind" = 'draft'`,
    );
    await queryRunner.query(
      `ALTER TABLE "proposal_events" ADD "offer_id" uuid`,
    );
    await queryRunner.query(
      `ALTER TABLE "offers" ADD CONSTRAINT "FK_05123562dd8aada94eea2d2b92c" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "offers" ADD CONSTRAINT "FK_52c9a8d681cf69c654680dd482e" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "offers" ADD CONSTRAINT "FK_19dfb24b8987c6dfb13666c89e6" FOREIGN KEY ("company_id", "config_version_id") REFERENCES "company_config_versions"("company_id","id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "offers" ADD CONSTRAINT "FK_e1dc2901016f82e5959f5eda34c" FOREIGN KEY ("company_id", "proposal_id") REFERENCES "proposals"("company_id","id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "proposal_events" ADD CONSTRAINT "FK_30c0c11b2e10641c2d78fa44658" FOREIGN KEY ("company_id", "proposal_id", "offer_id") REFERENCES "offers"("company_id","proposal_id","id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );

    // Hand-written: access rules TypeORM does not track
    await queryRunner.query(`ALTER TABLE "offers" ENABLE ROW LEVEL SECURITY`);
    await queryRunner.query(`DO $$
DECLARE api_role text;
BEGIN
  FOREACH api_role IN ARRAY ARRAY['anon', 'authenticated'] LOOP
    IF EXISTS (SELECT FROM pg_roles WHERE rolname = api_role) THEN
      EXECUTE format('REVOKE ALL ON offers FROM %I', api_role);
    END IF;
  END LOOP;
END $$`);
    await queryRunner.query(
      `GRANT SELECT, INSERT, UPDATE, DELETE ON "offers" TO grab_api`,
    );
    await queryRunner.query(`CREATE POLICY offers_staff ON "offers" TO grab_api
  USING ("company_id" = NULLIF(current_setting('app.company_id', true), '')::uuid
    AND current_setting('app.role', true) IN ('admin', 'reviewer'))`);
    await queryRunner.query(`-- Organizers read what was sent for their own cases, never a draft
CREATE POLICY offers_sent ON "offers" FOR SELECT TO grab_api
  USING ("company_id" = NULLIF(current_setting('app.company_id', true), '')::uuid
    AND "kind" = 'sent'
    AND EXISTS (SELECT 1 FROM proposals p WHERE p.id = offers.proposal_id))`);
    await queryRunner.query(`CREATE TRIGGER offers_sent_immutable BEFORE UPDATE OR DELETE ON "offers"
  FOR EACH ROW WHEN (OLD.kind = 'sent') EXECUTE FUNCTION app_private.forbid_change()`);
    await queryRunner.query(`-- A history entry can only point at a sent offer
CREATE FUNCTION app_private.require_sent_offer() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.offers WHERE id = NEW.offer_id AND kind = 'sent') THEN
    RAISE EXCEPTION 'An entry can only refer to a sent offer' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$`);
    await queryRunner.query(`CREATE TRIGGER events_sent_offer BEFORE INSERT ON "proposal_events"
  FOR EACH ROW WHEN (NEW.offer_id IS NOT NULL) EXECUTE FUNCTION app_private.require_sent_offer()`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP TRIGGER IF EXISTS events_sent_offer ON "proposal_events"`,
    );
    await queryRunner.query(
      `DROP FUNCTION IF EXISTS app_private.require_sent_offer()`,
    );
    await queryRunner.query(`DROP POLICY IF EXISTS offers_sent ON "offers"`);
    await queryRunner.query(
      `ALTER TABLE "proposal_events" DROP CONSTRAINT "FK_30c0c11b2e10641c2d78fa44658"`,
    );
    await queryRunner.query(
      `ALTER TABLE "offers" DROP CONSTRAINT "FK_e1dc2901016f82e5959f5eda34c"`,
    );
    await queryRunner.query(
      `ALTER TABLE "offers" DROP CONSTRAINT "FK_19dfb24b8987c6dfb13666c89e6"`,
    );
    await queryRunner.query(
      `ALTER TABLE "offers" DROP CONSTRAINT "FK_52c9a8d681cf69c654680dd482e"`,
    );
    await queryRunner.query(
      `ALTER TABLE "offers" DROP CONSTRAINT "FK_05123562dd8aada94eea2d2b92c"`,
    );
    await queryRunner.query(
      `ALTER TABLE "proposal_events" DROP COLUMN "offer_id"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_ee24d9f52e016b6c72f0a91a48"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_110e98019ab442df1af9988659"`,
    );
    await queryRunner.query(`DROP TABLE "offers"`);
  }
}
