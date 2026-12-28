-- 365 MODE - Phase 2 Productivity Schema
-- Compatible with both PostgreSQL 16+ and H2 (MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE)

CREATE TABLE task_categories (
    id          UUID         PRIMARY KEY,
    user_id     UUID         NOT NULL,
    name        VARCHAR(60)  NOT NULL,
    color_hex   VARCHAR(16)  NOT NULL DEFAULT '#3B82F6',
    sort_order  INTEGER      NOT NULL DEFAULT 0,
    is_default  BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at  TIMESTAMP    NOT NULL,
    CONSTRAINT uk_task_categories_user_name UNIQUE (user_id, name),
    CONSTRAINT fk_task_categories_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);
CREATE INDEX idx_task_categories_user ON task_categories (user_id);

CREATE TABLE daily_plans (
    id                UUID         PRIMARY KEY,
    user_id           UUID         NOT NULL,
    plan_date         DATE         NOT NULL,
    review_note       VARCHAR(1500),
    review_completed  BOOLEAN      NOT NULL DEFAULT FALSE,
    reviewed_at       TIMESTAMP,
    created_at        TIMESTAMP    NOT NULL,
    updated_at        TIMESTAMP    NOT NULL,
    CONSTRAINT uk_daily_plans_user_date UNIQUE (user_id, plan_date),
    CONSTRAINT fk_daily_plans_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);
CREATE INDEX idx_daily_plans_user_date ON daily_plans (user_id, plan_date);

CREATE TABLE tasks (
    id                    UUID         PRIMARY KEY,
    user_id               UUID         NOT NULL,
    category_id           UUID,
    title                 VARCHAR(200) NOT NULL,
    description           VARCHAR(1000),
    task_date             DATE         NOT NULL,
    priority              VARCHAR(16)  NOT NULL DEFAULT 'MEDIUM',
    status                VARCHAR(24)  NOT NULL DEFAULT 'PENDING',
    start_time            VARCHAR(8),
    deadline_time         VARCHAR(8),
    sort_order            INTEGER      NOT NULL DEFAULT 0,
    carried_from_task_id  UUID,
    carried_to_date       DATE,
    reward_granted        BOOLEAN      NOT NULL DEFAULT FALSE,
    completed_at          TIMESTAMP,
    created_at            TIMESTAMP    NOT NULL,
    updated_at            TIMESTAMP    NOT NULL,
    CONSTRAINT fk_tasks_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_tasks_category FOREIGN KEY (category_id) REFERENCES task_categories (id) ON DELETE SET NULL,
    CONSTRAINT ck_tasks_priority CHECK (priority IN ('LOW', 'MEDIUM', 'HIGH', 'URGENT')),
    CONSTRAINT ck_tasks_status CHECK (status IN ('PENDING', 'COMPLETED', 'NOT_COMPLETED'))
);
CREATE INDEX idx_tasks_user_date ON tasks (user_id, task_date);
CREATE INDEX idx_tasks_user_status ON tasks (user_id, status);

CREATE TABLE task_logs (
    id          UUID         PRIMARY KEY,
    user_id     UUID         NOT NULL,
    task_id     UUID         NOT NULL,
    action      VARCHAR(48)  NOT NULL,
    old_status  VARCHAR(24),
    new_status  VARCHAR(24),
    details     VARCHAR(500),
    created_at  TIMESTAMP    NOT NULL,
    CONSTRAINT fk_task_logs_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_task_logs_task FOREIGN KEY (task_id) REFERENCES tasks (id) ON DELETE CASCADE
);
CREATE INDEX idx_task_logs_task ON task_logs (task_id, created_at);

CREATE TABLE routine_templates (
    id             UUID         PRIMARY KEY,
    user_id        UUID         NOT NULL,
    name           VARCHAR(100) NOT NULL,
    template_type  VARCHAR(24)  NOT NULL DEFAULT 'CUSTOM',
    description    VARCHAR(300),
    is_active      BOOLEAN      NOT NULL DEFAULT FALSE,
    is_default     BOOLEAN      NOT NULL DEFAULT FALSE,
    sort_order     INTEGER      NOT NULL DEFAULT 0,
    created_at     TIMESTAMP    NOT NULL,
    updated_at     TIMESTAMP    NOT NULL,
    CONSTRAINT fk_routine_templates_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT ck_routine_template_type CHECK (template_type IN ('COLLEGE_DAY', 'SUNDAY', 'HOLIDAY', 'CUSTOM'))
);
CREATE INDEX idx_routine_templates_user ON routine_templates (user_id);

CREATE TABLE routine_activities (
    id                UUID         PRIMARY KEY,
    user_id           UUID         NOT NULL,
    template_id       UUID         NOT NULL,
    title             VARCHAR(160) NOT NULL,
    description       VARCHAR(500),
    time_label        VARCHAR(64)  NOT NULL,
    start_time        VARCHAR(8),
    end_time          VARCHAR(8),
    sort_order        INTEGER      NOT NULL DEFAULT 0,
    is_enabled        BOOLEAN      NOT NULL DEFAULT TRUE,
    reminder_enabled  BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at        TIMESTAMP    NOT NULL,
    updated_at        TIMESTAMP    NOT NULL,
    CONSTRAINT fk_routine_activities_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_routine_activities_template FOREIGN KEY (template_id) REFERENCES routine_templates (id) ON DELETE CASCADE
);
CREATE INDEX idx_routine_activities_template ON routine_activities (template_id, sort_order);

CREATE TABLE motivational_quotes (
    id          UUID         PRIMARY KEY,
    user_id     UUID,
    text        VARCHAR(500) NOT NULL,
    author      VARCHAR(120) NOT NULL DEFAULT 'Unknown',
    category    VARCHAR(40)  NOT NULL DEFAULT 'Discipline',
    is_custom   BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at  TIMESTAMP    NOT NULL,
    CONSTRAINT fk_quotes_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);
CREATE INDEX idx_quotes_category ON motivational_quotes (category);

CREATE TABLE user_favorite_quotes (
    id          UUID      PRIMARY KEY,
    user_id     UUID      NOT NULL,
    quote_id    UUID      NOT NULL,
    created_at  TIMESTAMP NOT NULL,
    CONSTRAINT uk_fav_quotes_user_quote UNIQUE (user_id, quote_id),
    CONSTRAINT fk_fav_quotes_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_fav_quotes_quote FOREIGN KEY (quote_id) REFERENCES motivational_quotes (id) ON DELETE CASCADE
);

CREATE TABLE daily_quote_history (
    id          UUID      PRIMARY KEY,
    user_id     UUID      NOT NULL,
    quote_date  DATE      NOT NULL,
    quote_id    UUID      NOT NULL,
    created_at  TIMESTAMP NOT NULL,
    CONSTRAINT uk_quote_hist_user_date UNIQUE (user_id, quote_date),
    CONSTRAINT fk_quote_hist_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_quote_hist_quote FOREIGN KEY (quote_id) REFERENCES motivational_quotes (id) ON DELETE CASCADE
);

-- Seed curated offline motivational quotes (system-owned, user_id = NULL)
INSERT INTO motivational_quotes (id, user_id, text, author, category, is_custom, created_at) VALUES
('11111111-1111-4111-8111-111111110001', NULL, 'Discipline is choosing between what you want now and what you want most.', 'Abraham Lincoln', 'Discipline', FALSE, CURRENT_TIMESTAMP),
('11111111-1111-4111-8111-111111110002', NULL, 'Success is the sum of small efforts, repeated day in and day out.', 'Robert Collier', 'Consistency', FALSE, CURRENT_TIMESTAMP),
('11111111-1111-4111-8111-111111110003', NULL, 'First, solve the problem. Then, write the code.', 'John Johnson', 'Programming', FALSE, CURRENT_TIMESTAMP),
('11111111-1111-4111-8111-111111110004', NULL, 'An investment in knowledge pays the best interest.', 'Benjamin Franklin', 'Education', FALSE, CURRENT_TIMESTAMP),
('11111111-1111-4111-8111-111111110005', NULL, 'Do not save what is left after spending, but spend what is left after saving.', 'Warren Buffett', 'Finance', FALSE, CURRENT_TIMESTAMP),
('11111111-1111-4111-8111-111111110006', NULL, 'Take care of your body. It is the only place you have to live.', 'Jim Rohn', 'Health', FALSE, CURRENT_TIMESTAMP),
('11111111-1111-4111-8111-111111110007', NULL, 'You do not rise to the level of your goals. You fall to the level of your systems.', 'James Clear', 'Consistency', FALSE, CURRENT_TIMESTAMP),
('11111111-1111-4111-8111-111111110008', NULL, 'The secret of getting ahead is getting started.', 'Mark Twain', 'Personal Development', FALSE, CURRENT_TIMESTAMP),
('11111111-1111-4111-8111-111111110009', NULL, 'Simplicity is prerequisite for reliability.', 'Edsger W. Dijkstra', 'Programming', FALSE, CURRENT_TIMESTAMP),
('11111111-1111-4111-8111-111111110010', NULL, 'Small daily improvements over time lead to stunning results.', 'Robin Sharma', 'Success', FALSE, CURRENT_TIMESTAMP),
('11111111-1111-4111-8111-111111110011', NULL, 'We are what we repeatedly do. Excellence, then, is not an act, but a habit.', 'Will Durant', 'Discipline', FALSE, CURRENT_TIMESTAMP),
('11111111-1111-4111-8111-111111110012', NULL, 'Learn as if you will live forever, live like you will die tomorrow.', 'Mahatma Gandhi', 'Education', FALSE, CURRENT_TIMESTAMP),
('11111111-1111-4111-8111-111111110013', NULL, 'Beware of little expenses; a small leak will sink a great ship.', 'Benjamin Franklin', 'Finance', FALSE, CURRENT_TIMESTAMP),
('11111111-1111-4111-8111-111111110014', NULL, 'Consistency is what transforms average into excellence.', 'Anonymous', 'Consistency', FALSE, CURRENT_TIMESTAMP),
('11111111-1111-4111-8111-111111110015', NULL, 'Focus on being productive instead of busy.', 'Tim Ferriss', 'Personal Development', FALSE, CURRENT_TIMESTAMP),
('11111111-1111-4111-8111-111111110016', NULL, 'Make it work, make it right, make it fast.', 'Kent Beck', 'Programming', FALSE, CURRENT_TIMESTAMP),
('11111111-1111-4111-8111-111111110017', NULL, 'A little progress each day adds up to big results.', 'Satya Nani', 'Success', FALSE, CURRENT_TIMESTAMP),
('11111111-1111-4111-8111-111111110018', NULL, 'Motivation gets you going, but discipline keeps you growing.', 'John C. Maxwell', 'Discipline', FALSE, CURRENT_TIMESTAMP),
('11111111-1111-4111-8111-111111110019', NULL, 'The groundwork for all happiness is good health.', 'Leigh Hunt', 'Health', FALSE, CURRENT_TIMESTAMP),
('11111111-1111-4111-8111-111111110020', NULL, 'Don’t watch the clock; do what it does. Keep going.', 'Sam Levenson', 'Consistency', FALSE, CURRENT_TIMESTAMP);
