import { MigrationInterface, QueryRunner } from 'typeorm';

/* CreateProposalEvaluations calls uuid_generate_v4(), and the app no longer installs extensions on connect */
export class CreateUuidExtension1798343695000 implements MigrationInterface {
  name = 'CreateUuidExtension1798343695000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);
  }

  // Left in place: other objects of the database may use it
  public async down(): Promise<void> {}
}
