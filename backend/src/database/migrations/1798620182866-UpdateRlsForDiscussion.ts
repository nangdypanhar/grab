import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateRlsForDiscussion1798620182866 implements MigrationInterface {

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Allow organizer to insert 'message' and 'replied' events
        await queryRunner.query(`DROP POLICY IF EXISTS events_organizer ON proposal_events`);
        await queryRunner.query(`CREATE POLICY events_organizer ON proposal_events FOR INSERT TO grab_api
            WITH CHECK (
                company_id = NULLIF(current_setting('app.company_id', true), '')::uuid
                AND current_setting('app.role', true) = 'organizer'
                AND actor_id = NULLIF(current_setting('app.user_id', true), '')::uuid
                AND actor_role = 'organizer'
                AND type IN ('sent', 'changes', 'accepted', 'declined', 'message', 'replied')
                AND EXISTS (SELECT 1 FROM proposals p WHERE p.id = proposal_events.proposal_id)
            )`);

        // Allow staff to insert 'message', 'asked', and 'note' events
        await queryRunner.query(`DROP POLICY IF EXISTS events_staff ON proposal_events`);
        await queryRunner.query(`CREATE POLICY events_staff ON proposal_events FOR INSERT TO grab_api
            WITH CHECK (
                company_id = NULLIF(current_setting('app.company_id', true), '')::uuid
                AND current_setting('app.role', true) IN ('admin', 'reviewer')
                AND actor_id = NULLIF(current_setting('app.user_id', true), '')::uuid
                AND actor_role = 'reviewer'
                AND type IN ('assign', 'offer', 'declined', 'message', 'asked', 'note')
            )`);

        // Fix answer_drafts: replace the broken company_isolation with a proper policy
        await queryRunner.query(`DROP POLICY IF EXISTS company_isolation ON answer_drafts`);
        await queryRunner.query(`DROP POLICY IF EXISTS answer_drafts_access ON answer_drafts`);
        await queryRunner.query(`CREATE POLICY answer_drafts_access ON answer_drafts FOR ALL TO grab_api
            USING (company_id = NULLIF(current_setting('app.company_id', true), '')::uuid)
            WITH CHECK (company_id = NULLIF(current_setting('app.company_id', true), '')::uuid)`);
        await queryRunner.query(`GRANT SELECT, INSERT, UPDATE, DELETE ON answer_drafts TO grab_api`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Restore original organizer policy
        await queryRunner.query(`DROP POLICY IF EXISTS events_organizer ON proposal_events`);
        await queryRunner.query(`CREATE POLICY events_organizer ON proposal_events FOR INSERT TO grab_api
            WITH CHECK (
                company_id = NULLIF(current_setting('app.company_id', true), '')::uuid
                AND current_setting('app.role', true) = 'organizer'
                AND actor_id = NULLIF(current_setting('app.user_id', true), '')::uuid
                AND actor_role = 'organizer'
                AND type IN ('sent', 'changes', 'accepted', 'declined')
                AND EXISTS (SELECT 1 FROM proposals p WHERE p.id = proposal_events.proposal_id)
            )`);

        // Restore original staff policy
        await queryRunner.query(`DROP POLICY IF EXISTS events_staff ON proposal_events`);
        await queryRunner.query(`CREATE POLICY events_staff ON proposal_events FOR INSERT TO grab_api
            WITH CHECK (
                company_id = NULLIF(current_setting('app.company_id', true), '')::uuid
                AND current_setting('app.role', true) IN ('admin', 'reviewer')
                AND actor_id = NULLIF(current_setting('app.user_id', true), '')::uuid
                AND actor_role = 'reviewer'
                AND type IN ('assign', 'offer', 'declined')
            )`);

        // Restore answer_drafts policy
        await queryRunner.query(`DROP POLICY IF EXISTS answer_drafts_access ON answer_drafts`);
        await queryRunner.query(`CREATE POLICY company_isolation ON answer_drafts
            USING (company_id = current_setting('app.company_id')::uuid)`);
    }

}
