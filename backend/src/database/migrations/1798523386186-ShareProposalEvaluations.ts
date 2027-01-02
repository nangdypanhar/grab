import { MigrationInterface, QueryRunner } from 'typeorm';

/* The AI evaluations belong to no company. The restricted API role needs its own way in */
export class ShareProposalEvaluations1798523386186 implements MigrationInterface {
  name = 'ShareProposalEvaluations1798523386186';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "proposal_evaluations" ALTER COLUMN "id" SET DEFAULT gen_random_uuid()`,
    );
    await queryRunner.query(`DO $$
DECLARE api_role text;
BEGIN
  FOREACH api_role IN ARRAY ARRAY['anon', 'authenticated'] LOOP
    IF EXISTS (SELECT FROM pg_roles WHERE rolname = api_role) THEN
      EXECUTE format('REVOKE ALL ON proposal_evaluations FROM %I', api_role);
    END IF;
  END LOOP;
END $$`);
    await queryRunner.query(
      `GRANT SELECT, INSERT, UPDATE ON "proposal_evaluations" TO grab_api`,
    );
    await queryRunner.query(
      `CREATE POLICY evaluations_api ON "proposal_evaluations" TO grab_api USING (true) WITH CHECK (true)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP POLICY evaluations_api ON "proposal_evaluations"`,
    );
    await queryRunner.query(
      `REVOKE SELECT, INSERT, UPDATE ON "proposal_evaluations" FROM grab_api`,
    );
    await queryRunner.query(
      `ALTER TABLE "proposal_evaluations" ALTER COLUMN "id" SET DEFAULT uuid_generate_v4()`,
    );
  }
}
