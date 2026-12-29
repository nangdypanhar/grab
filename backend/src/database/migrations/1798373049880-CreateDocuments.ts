import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateDocuments1798373049880 implements MigrationInterface {
  name = 'CreateDocuments1798373049880';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "documents" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "company_id" uuid NOT NULL, "uploader_id" uuid NOT NULL, "storage_key" text NOT NULL, "original_name" text NOT NULL, "byte_size" integer NOT NULL, "media_type" text NOT NULL, "state" text NOT NULL, "extracted_content" jsonb, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_dd1264e958cff3e85de5b16e418" UNIQUE ("company_id", "id"), CONSTRAINT "UQ_c0acf262e5848697810c8e9f732" UNIQUE ("storage_key"), CONSTRAINT "CHK_fa5b29371f6088dda4571bb48a" CHECK ("state" IN ('uploading', 'ready', 'deleting')), CONSTRAINT "CHK_8568fff08bc0c57a8ba2dff1f4" CHECK ("byte_size" BETWEEN 1 AND 10000000), CONSTRAINT "PK_ac51aa5181ee2036f5ca482857c" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_f10c57962843d2b01d0daf35e1" ON "documents"  ("company_id", "uploader_id", "state") `,
    );
    await queryRunner.query(
      `ALTER TABLE "documents" ADD CONSTRAINT "FK_7f9de69b9f75391dc280dd640fc" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "documents" ADD CONSTRAINT "FK_27c5610c1cd91c780af8ea85e38" FOREIGN KEY ("uploader_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );

    // Hand-written: access rules TypeORM does not track
    await queryRunner.query(
      `ALTER TABLE "documents" ENABLE ROW LEVEL SECURITY`,
    );
    await queryRunner.query(`DO $$
DECLARE api_role text;
BEGIN
  FOREACH api_role IN ARRAY ARRAY['anon', 'authenticated'] LOOP
    IF EXISTS (SELECT FROM pg_roles WHERE rolname = api_role) THEN
      EXECUTE format('REVOKE ALL ON documents FROM %I', api_role);
    END IF;
  END LOOP;
END $$`);
    await queryRunner.query(
      `GRANT SELECT, INSERT, DELETE ON "documents" TO grab_api`,
    );
    await queryRunner.query(
      `GRANT UPDATE ("state") ON "documents" TO grab_api`,
    );
    await queryRunner.query(`CREATE POLICY documents_own ON "documents" TO grab_api
  USING ("company_id" = NULLIF(current_setting('app.company_id', true), '')::uuid
    AND "uploader_id" = NULLIF(current_setting('app.user_id', true), '')::uuid)`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP POLICY IF EXISTS documents_own ON "documents"`,
    );
    await queryRunner.query(
      `ALTER TABLE "documents" DROP CONSTRAINT "FK_27c5610c1cd91c780af8ea85e38"`,
    );
    await queryRunner.query(
      `ALTER TABLE "documents" DROP CONSTRAINT "FK_7f9de69b9f75391dc280dd640fc"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_f10c57962843d2b01d0daf35e1"`,
    );
    await queryRunner.query(`DROP TABLE "documents"`);
  }
}
