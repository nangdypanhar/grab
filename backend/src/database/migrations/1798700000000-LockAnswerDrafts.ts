import { MigrationInterface, QueryRunner } from 'typeorm';

/* Supabase gives its public roles every new table, and answer_drafts was never taken back.
   A draft is also private to the organizer who writes it, not to the whole company */
export class LockAnswerDrafts1798700000000 implements MigrationInterface {
  name = 'LockAnswerDrafts1798700000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DO $$
DECLARE api_role text;
BEGIN
  FOREACH api_role IN ARRAY ARRAY['anon', 'authenticated'] LOOP
    IF EXISTS (SELECT FROM pg_roles WHERE rolname = api_role) THEN
      EXECUTE format('REVOKE ALL ON answer_drafts FROM %I', api_role);
    END IF;
  END LOOP;
END $$`);
    await queryRunner.query(
      `DROP POLICY IF EXISTS answer_drafts_access ON "answer_drafts"`,
    );
    await queryRunner.query(`CREATE POLICY answer_drafts_own ON "answer_drafts" TO grab_api
      USING (company_id = NULLIF(current_setting('app.company_id', true), '')::uuid
        AND owner_id = NULLIF(current_setting('app.user_id', true), '')::uuid)
      WITH CHECK (company_id = NULLIF(current_setting('app.company_id', true), '')::uuid
        AND owner_id = NULLIF(current_setting('app.user_id', true), '')::uuid
        AND EXISTS (SELECT 1 FROM proposals p WHERE p.id = answer_drafts.proposal_id))`);
  }

  /* The public roles do not get the table back */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP POLICY IF EXISTS answer_drafts_own ON "answer_drafts"`,
    );
    await queryRunner.query(`CREATE POLICY answer_drafts_access ON "answer_drafts" TO grab_api
      USING (company_id = NULLIF(current_setting('app.company_id', true), '')::uuid)
      WITH CHECK (company_id = NULLIF(current_setting('app.company_id', true), '')::uuid)`);
  }
}
