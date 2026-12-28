-- 365 MODE - Phase 3 Learning Schema (Java Studio, Coding Practice, Roadmap)
-- Compatible with both PostgreSQL 16+ and H2 (MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE)

CREATE TABLE learning_topics (
    id              UUID          PRIMARY KEY,
    user_id         UUID          NOT NULL,
    subject         VARCHAR(40)   NOT NULL DEFAULT 'JAVA',
    title           VARCHAR(160)  NOT NULL,
    track           VARCHAR(60)   NOT NULL DEFAULT 'Core Java',
    explanation     VARCHAR(4000),
    key_concepts    VARCHAR(2000),
    syntax          VARCHAR(2000),
    code_examples   VARCHAR(4000),
    notes           VARCHAR(3000),
    resources       VARCHAR(1500),
    difficulty      VARCHAR(16)   NOT NULL DEFAULT 'BEGINNER',
    status          VARCHAR(24)   NOT NULL DEFAULT 'NOT_STARTED',
    date_learned    DATE,
    revision_count  INTEGER       NOT NULL DEFAULT 0,
    last_revised_at TIMESTAMP,
    sort_order      INTEGER       NOT NULL DEFAULT 0,
    is_default      BOOLEAN       NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMP     NOT NULL,
    updated_at      TIMESTAMP     NOT NULL,
    CONSTRAINT fk_learning_topics_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT ck_learning_difficulty CHECK (difficulty IN ('BEGINNER', 'INTERMEDIATE', 'ADVANCED')),
    CONSTRAINT ck_learning_status CHECK (status IN ('NOT_STARTED', 'IN_PROGRESS', 'COMPLETED'))
);
CREATE INDEX idx_learning_topics_user_order ON learning_topics (user_id, sort_order);
CREATE INDEX idx_learning_topics_user_date ON learning_topics (user_id, date_learned);

CREATE TABLE learning_sessions (
    id               UUID         PRIMARY KEY,
    user_id          UUID         NOT NULL,
    topic_id         UUID,
    session_date     DATE         NOT NULL,
    duration_minutes INTEGER      NOT NULL,
    session_type     VARCHAR(24)  NOT NULL DEFAULT 'STUDY',
    notes            VARCHAR(1000),
    created_at       TIMESTAMP    NOT NULL,
    CONSTRAINT fk_learning_sessions_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_learning_sessions_topic FOREIGN KEY (topic_id) REFERENCES learning_topics (id) ON DELETE SET NULL,
    CONSTRAINT ck_session_type CHECK (session_type IN ('STUDY', 'REVISION', 'PRACTICE', 'PROJECT')),
    CONSTRAINT ck_session_duration CHECK (duration_minutes >= 1 AND duration_minutes <= 720)
);
CREATE INDEX idx_learning_sessions_user_date ON learning_sessions (user_id, session_date);

CREATE TABLE coding_problems (
    id              UUID          PRIMARY KEY,
    user_id         UUID          NOT NULL,
    title           VARCHAR(200)  NOT NULL,
    platform        VARCHAR(24)   NOT NULL DEFAULT 'LEETCODE',
    custom_platform VARCHAR(60),
    topic           VARCHAR(100)  NOT NULL DEFAULT 'Arrays',
    difficulty      VARCHAR(16)   NOT NULL DEFAULT 'EASY',
    problem_url     VARCHAR(500),
    solution_url    VARCHAR(500),
    attempt_date    DATE          NOT NULL,
    solved          BOOLEAN       NOT NULL DEFAULT FALSE,
    solved_date     DATE,
    notes           VARCHAR(3000),
    created_at      TIMESTAMP     NOT NULL,
    updated_at      TIMESTAMP     NOT NULL,
    CONSTRAINT fk_coding_problems_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT ck_problem_platform CHECK (platform IN ('LEETCODE', 'HACKERRANK', 'CUSTOM')),
    CONSTRAINT ck_problem_difficulty CHECK (difficulty IN ('EASY', 'MEDIUM', 'HARD'))
);
CREATE INDEX idx_coding_problems_user_date ON coding_problems (user_id, attempt_date);
CREATE INDEX idx_coding_problems_user_topic ON coding_problems (user_id, topic);

CREATE TABLE problem_attempts (
    id               UUID          PRIMARY KEY,
    user_id          UUID          NOT NULL,
    problem_id       UUID          NOT NULL,
    attempt_date     DATE          NOT NULL,
    outcome          VARCHAR(24)   NOT NULL DEFAULT 'ATTEMPTED',
    duration_minutes INTEGER,
    notes            VARCHAR(1000),
    created_at       TIMESTAMP     NOT NULL,
    CONSTRAINT fk_problem_attempts_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_problem_attempts_problem FOREIGN KEY (problem_id) REFERENCES coding_problems (id) ON DELETE CASCADE,
    CONSTRAINT ck_attempt_outcome CHECK (outcome IN ('SOLVED', 'ATTEMPTED', 'NEED_REVIEW'))
);
CREATE INDEX idx_problem_attempts_problem ON problem_attempts (problem_id, attempt_date);
