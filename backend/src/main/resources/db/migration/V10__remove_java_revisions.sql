-- 365 MODE - Remove revision tracking feature from Java Learning Studio
-- Preserves ALL existing Java topics, statuses, notes, and coding problem records.
-- Compatible with both PostgreSQL 16+ and H2 (MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE)

UPDATE learning_sessions SET session_type = 'STUDY' WHERE session_type = 'REVISION';

ALTER TABLE learning_sessions DROP CONSTRAINT ck_session_type;
ALTER TABLE learning_sessions ADD CONSTRAINT ck_session_type CHECK (session_type IN ('STUDY', 'PRACTICE', 'PROJECT'));

ALTER TABLE learning_topics DROP COLUMN revision_count;
ALTER TABLE learning_topics DROP COLUMN last_revised_at;
