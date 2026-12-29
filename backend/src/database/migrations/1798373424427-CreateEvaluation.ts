import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateEvaluation1798373424427 implements MigrationInterface {
  name = 'CreateEvaluation1798373424427';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "evaluation_runs" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "company_id" uuid NOT NULL, "proposal_id" uuid NOT NULL, "document_id" uuid NOT NULL, "config_version_id" uuid NOT NULL, "evidence_seq" integer NOT NULL, "requested_by" uuid NOT NULL, "requested_by_name" text NOT NULL, "status" text NOT NULL DEFAULT 'queued', "score" integer, "result" jsonb, "error_code" text, "attempts" integer NOT NULL DEFAULT '0', "available_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "lease_until" TIMESTAMP WITH TIME ZONE, "claim_id" uuid, "stale" boolean NOT NULL DEFAULT false, "started_at" TIMESTAMP WITH TIME ZONE, "finished_at" TIMESTAMP WITH TIME ZONE, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_3e23282c995479f9dc61d15f757" UNIQUE ("company_id", "proposal_id", "id"), CONSTRAINT "CHK_772d03aaa5c848f9c1e07573ab" CHECK ("score" BETWEEN 0 AND 100), CONSTRAINT "CHK_36d5e4faa9979af4b37e009f73" CHECK ("status" IN ('queued', 'running', 'succeeded', 'failed')), CONSTRAINT "PK_fbeb1f5d29c74ecda426e2e98f5" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_b97afeffe13cfe3bb2401163de" ON "evaluation_runs"  ("company_id", "proposal_id", "document_id", "config_version_id", "evidence_seq") WHERE "status" IN ('queued', 'running')`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_d23e4b9492c0b1f97def452075" ON "evaluation_runs"  ("company_id", "status", "available_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_7493445cee80179f8d85e411f0" ON "evaluation_runs"  ("company_id", "proposal_id", "created_at") `,
    );
    await queryRunner.query(
      `ALTER TABLE "proposal_events" ADD "evaluation_run_id" uuid`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_d8cb7d67f56c400d92e18a453e" ON "proposal_events"  ("evaluation_run_id") WHERE "evaluation_run_id" IS NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "evaluation_runs" ADD CONSTRAINT "FK_5a5407e3b65fc8193d6c899b2e3" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "evaluation_runs" ADD CONSTRAINT "FK_643396d4f364d51511eed2cebd6" FOREIGN KEY ("requested_by") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "evaluation_runs" ADD CONSTRAINT "FK_8ac0587f0bf4e444d3c7d983ada" FOREIGN KEY ("company_id", "config_version_id") REFERENCES "company_config_versions"("company_id","id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "evaluation_runs" ADD CONSTRAINT "FK_1070d6ed0723138e5b550839bc5" FOREIGN KEY ("company_id", "proposal_id", "document_id") REFERENCES "documents"("company_id","proposal_id","id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "evaluation_runs" ADD CONSTRAINT "FK_16e7517b818dad1d78d389df364" FOREIGN KEY ("company_id", "proposal_id") REFERENCES "proposals"("company_id","id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "proposal_events" ADD CONSTRAINT "FK_fe4372386187457e60512f8bc5b" FOREIGN KEY ("company_id", "proposal_id", "evaluation_run_id") REFERENCES "evaluation_runs"("company_id","proposal_id","id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );

    // Hand-written: access rules TypeORM does not track
    await queryRunner.query(
      `ALTER TABLE "evaluation_runs" ENABLE ROW LEVEL SECURITY`,
    );
    await queryRunner.query(`DO $$
DECLARE api_role text;
BEGIN
  FOREACH api_role IN ARRAY ARRAY['anon', 'authenticated'] LOOP
    IF EXISTS (SELECT FROM pg_roles WHERE rolname = api_role) THEN
      EXECUTE format('REVOKE ALL ON evaluation_runs FROM %I', api_role);
    END IF;
  END LOOP;
END $$`);
    await queryRunner.query(
      `GRANT SELECT, INSERT ON "evaluation_runs" TO grab_api`,
    );
    await queryRunner.query(`GRANT SELECT ON "evaluation_runs" TO grab_worker`);
    await queryRunner.query(`-- The input of a run is fixed once it is queued
GRANT UPDATE ("status", "score", "result", "error_code", "attempts", "available_at", "lease_until", "claim_id", "stale", "started_at", "finished_at", "updated_at") ON "evaluation_runs" TO grab_worker`);
    await queryRunner.query(`CREATE POLICY runs_staff ON "evaluation_runs" TO grab_api
  USING ("company_id" = NULLIF(current_setting('app.company_id', true), '')::uuid
    AND current_setting('app.role', true) IN ('admin', 'reviewer'))`);
    await queryRunner.query(`CREATE POLICY runs_worker ON "evaluation_runs" TO grab_worker
  USING ("company_id" = NULLIF(current_setting('app.company_id', true), '')::uuid
    AND current_setting('app.role', true) = 'worker')`);
    await queryRunner.query(`-- A finished run is history, stale or not
CREATE TRIGGER runs_finished_immutable BEFORE UPDATE OR DELETE ON "evaluation_runs"
  FOR EACH ROW WHEN (OLD.status IN ('succeeded', 'failed')) EXECUTE FUNCTION app_private.forbid_change()`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP POLICY IF EXISTS runs_staff ON "evaluation_runs"`,
    );
    await queryRunner.query(
      `ALTER TABLE "proposal_events" DROP CONSTRAINT "FK_fe4372386187457e60512f8bc5b"`,
    );
    await queryRunner.query(
      `ALTER TABLE "evaluation_runs" DROP CONSTRAINT "FK_16e7517b818dad1d78d389df364"`,
    );
    await queryRunner.query(
      `ALTER TABLE "evaluation_runs" DROP CONSTRAINT "FK_1070d6ed0723138e5b550839bc5"`,
    );
    await queryRunner.query(
      `ALTER TABLE "evaluation_runs" DROP CONSTRAINT "FK_8ac0587f0bf4e444d3c7d983ada"`,
    );
    await queryRunner.query(
      `ALTER TABLE "evaluation_runs" DROP CONSTRAINT "FK_643396d4f364d51511eed2cebd6"`,
    );
    await queryRunner.query(
      `ALTER TABLE "evaluation_runs" DROP CONSTRAINT "FK_5a5407e3b65fc8193d6c899b2e3"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_d8cb7d67f56c400d92e18a453e"`,
    );
    await queryRunner.query(
      `ALTER TABLE "proposal_events" DROP COLUMN "evaluation_run_id"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_7493445cee80179f8d85e411f0"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_d23e4b9492c0b1f97def452075"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_b97afeffe13cfe3bb2401163de"`,
    );
    await queryRunner.query(`DROP TABLE "evaluation_runs"`);
  }
}
