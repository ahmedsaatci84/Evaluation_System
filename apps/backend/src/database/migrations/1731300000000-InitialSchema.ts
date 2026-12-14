import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Initial MySQL (8.0.16+) schema.
 *
 * Mapping from the legacy (MSSQL) schema:
 *  - auth_user + user_profiles       -> users (merged 1:1 profile into the user row)
 *  - system_settings                 -> system_settings (singleton, id = 1)
 *  - Professor_tbl (ProfID, ProFName, ProPhone)            -> professors (prof_id, prof_name, prof_phone)
 *  - Course_tbl (cid, CourseID, CourseName, ProfID)        -> courses (cid, course_code, course_name, prof_id)
 *  - Location_tbl (id, LocationName)                       -> locations (id, location_name)
 *  - Participant_tbl (Participant_ID, ...)                 -> participants (participant_id, ...)
 *  - Train_tbl (TrainID, Train_Date, IS_Active, ...)       -> training_sessions (train_id, train_date, is_active, ...)
 *  - Train_Participant_tbl (Train_Paticipant_id, ...)      -> training_participants (train_participant_id, ...)
 *  - Evaluation_TAB (id, Ev_Q_1..15, Ev_Q_Notes, ...)      -> evaluations (id, ev_q_1..15, ev_q_notes, ...)
 *  - contact_messages                                      -> contact_messages
 *  - refresh_tokens is new (JWT refresh-token rotation).
 *
 * Timestamps are DATETIME in the server's time zone (see data-source.ts).
 * Foreign keys are table-level constraints: InnoDB ignores inline column `REFERENCES`.
 */
const TABLE_OPTIONS = 'ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci';
const AUDIT_COLUMNS = `
        \`created_at\` DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        \`updated_at\` DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6)`;

export class InitialSchema1731300000000 implements MigrationInterface {
  name = 'InitialSchema1731300000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE \`users\` (
        \`id\` BIGINT NOT NULL AUTO_INCREMENT,
        \`username\` VARCHAR(150) NOT NULL,
        \`email\` VARCHAR(254) NOT NULL,
        \`password_hash\` VARCHAR(255) NOT NULL,
        \`first_name\` VARCHAR(150) NOT NULL DEFAULT '',
        \`last_name\` VARCHAR(150) NOT NULL DEFAULT '',
        \`role\` ENUM('admin', 'user', 'guest') NOT NULL DEFAULT 'guest',
        \`phone\` VARCHAR(20) NULL,
        \`language\` VARCHAR(5) NOT NULL DEFAULT 'en',
        \`is_active\` BOOLEAN NOT NULL DEFAULT TRUE,
        \`last_login\` DATETIME NULL,${AUDIT_COLUMNS},
        PRIMARY KEY (\`id\`),
        CONSTRAINT \`uq_users_username\` UNIQUE (\`username\`),
        CONSTRAINT \`uq_users_email\` UNIQUE (\`email\`)
      ) ${TABLE_OPTIONS}`);

    await queryRunner.query(`
      CREATE TABLE \`refresh_tokens\` (
        \`id\` BIGINT NOT NULL AUTO_INCREMENT,
        \`user_id\` BIGINT NOT NULL,
        \`token_hash\` VARCHAR(128) NOT NULL,
        \`expires_at\` DATETIME NOT NULL,
        \`revoked_at\` DATETIME NULL,
        \`user_agent\` VARCHAR(255) NULL,${AUDIT_COLUMNS},
        PRIMARY KEY (\`id\`),
        CONSTRAINT \`uq_refresh_tokens_token_hash\` UNIQUE (\`token_hash\`),
        KEY \`idx_refresh_tokens_user_id\` (\`user_id\`),
        CONSTRAINT \`fk_refresh_tokens_user\` FOREIGN KEY (\`user_id\`) REFERENCES \`users\` (\`id\`) ON DELETE CASCADE
      ) ${TABLE_OPTIONS}`);

    await queryRunner.query(`
      CREATE TABLE \`system_settings\` (
        \`id\` BIGINT NOT NULL DEFAULT 1,
        \`is_system_open\` BOOLEAN NOT NULL DEFAULT TRUE,
        \`closure_message\` VARCHAR(2000) NULL DEFAULT 'The system is currently closed for maintenance. Please check back later.',
        \`closure_start_date\` DATETIME NULL,
        \`closure_end_date\` DATETIME NULL,
        \`allow_admin_access\` BOOLEAN NOT NULL DEFAULT TRUE,
        \`updated_by_id\` BIGINT NULL,${AUDIT_COLUMNS},
        PRIMARY KEY (\`id\`),
        CONSTRAINT \`chk_system_settings_singleton\` CHECK (\`id\` = 1),
        CONSTRAINT \`fk_system_settings_updated_by\` FOREIGN KEY (\`updated_by_id\`) REFERENCES \`users\` (\`id\`) ON DELETE SET NULL
      ) ${TABLE_OPTIONS}`);
    await queryRunner.query(`INSERT INTO \`system_settings\` (\`id\`) VALUES (1)`);

    // Django declared (profname, prophone) unique but never applied it. MySQL unique indexes treat NULLs as
    // distinct, so functional key parts map NULL to a sentinel to treat NULL names/phones as equal.
    await queryRunner.query(`
      CREATE TABLE \`professors\` (
        \`prof_id\` BIGINT NOT NULL,
        \`prof_name\` VARCHAR(50) NULL,
        \`prof_phone\` BIGINT NULL,${AUDIT_COLUMNS},
        PRIMARY KEY (\`prof_id\`),
        UNIQUE KEY \`uq_professors_name_phone\` ((CAST(COALESCE(\`prof_name\`, '') AS CHAR(50))), (COALESCE(\`prof_phone\`, -1)))
      ) ${TABLE_OPTIONS}`);

    await queryRunner.query(`
      CREATE TABLE \`courses\` (
        \`cid\` BIGINT NOT NULL AUTO_INCREMENT,
        \`course_code\` VARCHAR(50) NULL,
        \`course_name\` VARCHAR(50) NULL,
        \`prof_id\` BIGINT NULL,${AUDIT_COLUMNS},
        PRIMARY KEY (\`cid\`),
        KEY \`idx_courses_prof_id\` (\`prof_id\`),
        CONSTRAINT \`fk_courses_prof\` FOREIGN KEY (\`prof_id\`) REFERENCES \`professors\` (\`prof_id\`) ON DELETE RESTRICT
      ) ${TABLE_OPTIONS}`);

    await queryRunner.query(`
      CREATE TABLE \`locations\` (
        \`id\` BIGINT NOT NULL AUTO_INCREMENT,
        \`location_name\` VARCHAR(50) NULL,${AUDIT_COLUMNS},
        PRIMARY KEY (\`id\`)
      ) ${TABLE_OPTIONS}`);

    await queryRunner.query(`
      CREATE TABLE \`participants\` (
        \`participant_id\` BIGINT NOT NULL,
        \`participant_name\` VARCHAR(35) NOT NULL,
        \`participant_phone\` BIGINT NULL,
        \`participant_email\` VARCHAR(50) NULL,${AUDIT_COLUMNS},
        PRIMARY KEY (\`participant_id\`),
        KEY \`idx_participants_name\` (\`participant_name\`)
      ) ${TABLE_OPTIONS}`);

    await queryRunner.query(`
      CREATE TABLE \`training_sessions\` (
        \`train_id\` BIGINT NOT NULL AUTO_INCREMENT,
        \`train_date\` DATE NULL,
        \`is_active\` BOOLEAN NULL DEFAULT TRUE,
        \`course_id\` BIGINT NULL,
        \`professor_id\` BIGINT NULL,
        \`location_id\` BIGINT NULL,${AUDIT_COLUMNS},
        PRIMARY KEY (\`train_id\`),
        KEY \`idx_training_sessions_course_id\` (\`course_id\`),
        KEY \`idx_training_sessions_professor_id\` (\`professor_id\`),
        KEY \`idx_training_sessions_location_id\` (\`location_id\`),
        KEY \`idx_training_sessions_train_date\` (\`train_date\`),
        CONSTRAINT \`fk_training_sessions_course\` FOREIGN KEY (\`course_id\`) REFERENCES \`courses\` (\`cid\`) ON DELETE CASCADE,
        CONSTRAINT \`fk_training_sessions_professor\` FOREIGN KEY (\`professor_id\`) REFERENCES \`professors\` (\`prof_id\`) ON DELETE CASCADE,
        CONSTRAINT \`fk_training_sessions_location\` FOREIGN KEY (\`location_id\`) REFERENCES \`locations\` (\`id\`) ON DELETE CASCADE
      ) ${TABLE_OPTIONS}`);

    await queryRunner.query(`
      CREATE TABLE \`training_participants\` (
        \`train_participant_id\` BIGINT NOT NULL AUTO_INCREMENT,
        \`evaluation_date\` DATE NULL,
        \`is_active\` BOOLEAN NULL DEFAULT TRUE,
        \`train_id\` BIGINT NOT NULL,
        \`participant_id\` BIGINT NULL,${AUDIT_COLUMNS},
        PRIMARY KEY (\`train_participant_id\`),
        CONSTRAINT \`uq_training_participants_train_participant\` UNIQUE (\`train_id\`, \`participant_id\`),
        KEY \`idx_training_participants_participant_id\` (\`participant_id\`),
        CONSTRAINT \`fk_training_participants_train\` FOREIGN KEY (\`train_id\`) REFERENCES \`training_sessions\` (\`train_id\`) ON DELETE CASCADE,
        CONSTRAINT \`fk_training_participants_participant\` FOREIGN KEY (\`participant_id\`) REFERENCES \`participants\` (\`participant_id\`) ON DELETE CASCADE
      ) ${TABLE_OPTIONS}`);

    const questions = Array.from({ length: 15 }, (_, i) => i + 1);
    const questionColumns = questions.map((n) => `\`ev_q_${n}\` INT NULL,`).join('\n        ');
    const questionChecks = questions
      .map((n) => `CONSTRAINT \`chk_evaluations_ev_q_${n}\` CHECK (\`ev_q_${n}\` BETWEEN 1 AND 10),`)
      .join('\n        ');
    await queryRunner.query(`
      CREATE TABLE \`evaluations\` (
        \`id\` BIGINT NOT NULL AUTO_INCREMENT,
        ${questionColumns}
        \`ev_q_notes\` TEXT NULL,
        \`participant_id\` BIGINT NULL,
        \`train_id\` BIGINT NULL,
        \`created_by_id\` BIGINT NULL,${AUDIT_COLUMNS},
        PRIMARY KEY (\`id\`),
        ${questionChecks}
        CONSTRAINT \`uq_evaluations_participant_train\` UNIQUE (\`participant_id\`, \`train_id\`),
        KEY \`idx_evaluations_train_id\` (\`train_id\`),
        KEY \`idx_evaluations_created_by_id\` (\`created_by_id\`),
        CONSTRAINT \`fk_evaluations_participant\` FOREIGN KEY (\`participant_id\`) REFERENCES \`participants\` (\`participant_id\`) ON DELETE CASCADE,
        CONSTRAINT \`fk_evaluations_train\` FOREIGN KEY (\`train_id\`) REFERENCES \`training_sessions\` (\`train_id\`) ON DELETE CASCADE,
        CONSTRAINT \`fk_evaluations_created_by\` FOREIGN KEY (\`created_by_id\`) REFERENCES \`users\` (\`id\`) ON DELETE SET NULL
      ) ${TABLE_OPTIONS}`);

    await queryRunner.query(`
      CREATE TABLE \`contact_messages\` (
        \`id\` BIGINT NOT NULL AUTO_INCREMENT,
        \`name\` VARCHAR(100) NOT NULL,
        \`email\` VARCHAR(254) NOT NULL,
        \`phone\` VARCHAR(20) NULL,
        \`subject\` VARCHAR(200) NOT NULL,
        \`message\` TEXT NOT NULL,
        \`is_read\` BOOLEAN NOT NULL DEFAULT FALSE,${AUDIT_COLUMNS},
        PRIMARY KEY (\`id\`),
        KEY \`idx_contact_messages_created_at\` (\`created_at\`),
        KEY \`idx_contact_messages_is_read\` (\`is_read\`)
      ) ${TABLE_OPTIONS}`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS \`contact_messages\``);
    await queryRunner.query(`DROP TABLE IF EXISTS \`evaluations\``);
    await queryRunner.query(`DROP TABLE IF EXISTS \`training_participants\``);
    await queryRunner.query(`DROP TABLE IF EXISTS \`training_sessions\``);
    await queryRunner.query(`DROP TABLE IF EXISTS \`participants\``);
    await queryRunner.query(`DROP TABLE IF EXISTS \`locations\``);
    await queryRunner.query(`DROP TABLE IF EXISTS \`courses\``);
    await queryRunner.query(`DROP TABLE IF EXISTS \`professors\``);
    await queryRunner.query(`DROP TABLE IF EXISTS \`system_settings\``);
    await queryRunner.query(`DROP TABLE IF EXISTS \`refresh_tokens\``);
    await queryRunner.query(`DROP TABLE IF EXISTS \`users\``);
  }
}
