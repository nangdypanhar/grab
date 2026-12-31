import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateAnswerDrafts1798618824222 implements MigrationInterface {
    name = 'CreateAnswerDrafts1798618824222'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "answer_drafts" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "company_id" uuid NOT NULL, "owner_id" uuid NOT NULL, "proposal_id" uuid NOT NULL, "asked_id" character varying(255) NOT NULL, "answers" jsonb NOT NULL DEFAULT '[]', "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_b07acaeeb6ff6c1603d6ec5abbc" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_6736b5a12691adb0c44a5d510b" ON "answer_drafts"  ("company_id", "owner_id", "proposal_id") `);
        await queryRunner.query(`ALTER TABLE "answer_drafts" ENABLE ROW LEVEL SECURITY`);
        await queryRunner.query(`CREATE POLICY "company_isolation" ON "answer_drafts" USING ("company_id" = current_setting('app.company_id')::uuid)`);
        await queryRunner.query(`ALTER TABLE "answer_drafts" ADD CONSTRAINT "FK_edcc2f05f8a74e343625ba0f9ec" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "answer_drafts" ADD CONSTRAINT "FK_3ccf9d9b810b9bb248ccc408848" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "answer_drafts" DROP CONSTRAINT "FK_3ccf9d9b810b9bb248ccc408848"`);
        await queryRunner.query(`ALTER TABLE "answer_drafts" DROP CONSTRAINT "FK_edcc2f05f8a74e343625ba0f9ec"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_6736b5a12691adb0c44a5d510b"`);
        await queryRunner.query(`DROP TABLE "answer_drafts"`);
    }

}
