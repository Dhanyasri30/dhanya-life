-- 365 MODE - Phase 6 Personal Development Schema (Calendar, Goals, Habits, Journal)
-- Compatible with both PostgreSQL 16+ and H2 (MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE)

CREATE TABLE calendar_events (
    id          UUID         PRIMARY KEY,
    user_id     UUID         NOT NULL,
    title       VARCHAR(160) NOT NULL,
    description VARCHAR(600),
    event_date  DATE         NOT NULL,
    start_time  VARCHAR(8),
    end_time    VARCHAR(8),
    event_type  VARCHAR(24)  NOT NULL DEFAULT 'EVENT',
    color_hex   VARCHAR(16)  NOT NULL DEFAULT '#3B82F6',
    created_at  TIMESTAMP    NOT NULL,
    updated_at  TIMESTAMP    NOT NULL,
    CONSTRAINT fk_cal_events_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT ck_cal_event_type CHECK (event_type IN ('EVENT', 'MILESTONE', 'LEARNING_SESSION'))
);
CREATE INDEX idx_cal_events_user_date ON calendar_events (user_id, event_date);

CREATE TABLE goals (
    id           UUID         PRIMARY KEY,
    user_id      UUID         NOT NULL,
    title        VARCHAR(160) NOT NULL,
    description  VARCHAR(1000),
    target_date  DATE,
    status       VARCHAR(24)  NOT NULL DEFAULT 'ACTIVE',
    progress_pct INTEGER      NOT NULL DEFAULT 0,
    completed_at TIMESTAMP,
    created_at   TIMESTAMP    NOT NULL,
    updated_at   TIMESTAMP    NOT NULL,
    CONSTRAINT fk_goals_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT ck_goals_status CHECK (status IN ('ACTIVE', 'COMPLETED')),
    CONSTRAINT ck_goals_pct CHECK (progress_pct >= 0 AND progress_pct <= 100)
);
CREATE INDEX idx_goals_user_status ON goals (user_id, status);

CREATE TABLE goal_milestones (
    id          UUID         PRIMARY KEY,
    user_id     UUID         NOT NULL,
    goal_id     UUID         NOT NULL,
    title       VARCHAR(160) NOT NULL,
    target_date DATE,
    completed   BOOLEAN      NOT NULL DEFAULT FALSE,
    completed_at TIMESTAMP,
    sort_order  INTEGER      NOT NULL DEFAULT 0,
    created_at  TIMESTAMP    NOT NULL,
    CONSTRAINT fk_gm_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_gm_goal FOREIGN KEY (goal_id) REFERENCES goals (id) ON DELETE CASCADE
);
CREATE INDEX idx_gm_goal ON goal_milestones (goal_id, sort_order);

CREATE TABLE habits (
    id                UUID         PRIMARY KEY,
    user_id           UUID         NOT NULL,
    title             VARCHAR(120) NOT NULL,
    description       VARCHAR(400),
    frequency         VARCHAR(16)  NOT NULL DEFAULT 'DAILY',
    target_per_period INTEGER      NOT NULL DEFAULT 1,
    active            BOOLEAN      NOT NULL DEFAULT TRUE,
    color_hex         VARCHAR(16)  NOT NULL DEFAULT '#10B981',
    created_at        TIMESTAMP    NOT NULL,
    CONSTRAINT fk_habits_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT ck_habit_freq CHECK (frequency IN ('DAILY', 'WEEKLY'))
);
CREATE INDEX idx_habits_user ON habits (user_id);

CREATE TABLE habit_logs (
    id         UUID      PRIMARY KEY,
    user_id    UUID      NOT NULL,
    habit_id   UUID      NOT NULL,
    log_date   DATE      NOT NULL,
    completed  BOOLEAN   NOT NULL DEFAULT TRUE,
    notes      VARCHAR(300),
    created_at TIMESTAMP NOT NULL,
    CONSTRAINT uk_habit_log_date UNIQUE (habit_id, log_date),
    CONSTRAINT fk_hl_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_hl_habit FOREIGN KEY (habit_id) REFERENCES habits (id) ON DELETE CASCADE
);
CREATE INDEX idx_hl_user_date ON habit_logs (user_id, log_date);

CREATE TABLE journal_entries (
    id         UUID          PRIMARY KEY,
    user_id    UUID          NOT NULL,
    entry_date DATE          NOT NULL,
    title      VARCHAR(180)  NOT NULL,
    content    VARCHAR(8000) NOT NULL,
    mood       VARCHAR(16),
    tags_csv   VARCHAR(300),
    created_at TIMESTAMP     NOT NULL,
    updated_at TIMESTAMP     NOT NULL,
    CONSTRAINT fk_journal_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);
CREATE INDEX idx_journal_user_date ON journal_entries (user_id, entry_date);
