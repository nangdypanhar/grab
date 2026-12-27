import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateProposalEvaluations1798343695716 implements MigrationInterface {
  name = 'CreateProposalEvaluations1798343695716';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "proposal_evaluations" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "fileName" text NOT NULL, "status" text NOT NULL DEFAULT 'processing', "information" jsonb, "evaluation" jsonb, "error" text, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "finishedAt" TIMESTAMP WITH TIME ZONE, CONSTRAINT "PK_20813f7ffb21ec8ffd723b09176" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "proposal_evaluations" ENABLE ROW LEVEL SECURITY`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "proposal_evaluations"`);
  }
}
