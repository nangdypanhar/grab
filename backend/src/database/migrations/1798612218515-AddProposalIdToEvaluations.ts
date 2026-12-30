import { MigrationInterface, QueryRunner } from "typeorm";

export class AddProposalIdToEvaluations1798612218515 implements MigrationInterface {
    name = 'AddProposalIdToEvaluations1798612218515'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "proposal_evaluations" ADD "proposal_id" uuid`);
        await queryRunner.query(`CREATE INDEX "IDX_afa63b44b55aa2e559093cff5a" ON "proposal_evaluations"  ("proposal_id") `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."IDX_afa63b44b55aa2e559093cff5a"`);
        await queryRunner.query(`ALTER TABLE "proposal_evaluations" DROP COLUMN "proposal_id"`);
    }

}
