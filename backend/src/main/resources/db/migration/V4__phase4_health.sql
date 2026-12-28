-- 365 MODE - Phase 4 Health & Wellness Schema
-- Compatible with both PostgreSQL 16+ and H2 (MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE)

CREATE TABLE water_logs (
    id          UUID         PRIMARY KEY,
    user_id     UUID         NOT NULL,
    log_date    DATE         NOT NULL,
    amount_ml   INTEGER      NOT NULL,
    logged_time VARCHAR(8),
    notes       VARCHAR(250),
    created_at  TIMESTAMP    NOT NULL,
    CONSTRAINT fk_water_logs_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT ck_water_amount CHECK (amount_ml >= 1 AND amount_ml <= 10000)
);
CREATE INDEX idx_water_logs_user_date ON water_logs (user_id, log_date);

CREATE TABLE fitness_logs (
    id               UUID         PRIMARY KEY,
    user_id          UUID         NOT NULL,
    log_date         DATE         NOT NULL,
    steps            INTEGER      NOT NULL DEFAULT 0,
    walking_minutes  INTEGER      NOT NULL DEFAULT 0,
    exercise_type    VARCHAR(100) NOT NULL DEFAULT 'Walking',
    duration_minutes INTEGER      NOT NULL DEFAULT 0,
    notes            VARCHAR(500),
    created_at       TIMESTAMP    NOT NULL,
    CONSTRAINT fk_fitness_logs_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT ck_fitness_steps CHECK (steps >= 0),
    CONSTRAINT ck_fitness_dur CHECK (duration_minutes >= 0 AND duration_minutes <= 1440)
);
CREATE INDEX idx_fitness_logs_user_date ON fitness_logs (user_id, log_date);

CREATE TABLE sleep_logs (
    id             UUID          PRIMARY KEY,
    user_id        UUID          NOT NULL,
    sleep_date     DATE          NOT NULL,
    bedtime        VARCHAR(8)    NOT NULL,
    wake_time      VARCHAR(8)    NOT NULL,
    duration_hours NUMERIC(4,2)  NOT NULL,
    quality        VARCHAR(16)   NOT NULL DEFAULT 'GOOD',
    notes          VARCHAR(500),
    created_at     TIMESTAMP     NOT NULL,
    CONSTRAINT fk_sleep_logs_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT ck_sleep_quality CHECK (quality IN ('EXCELLENT', 'GOOD', 'FAIR', 'POOR'))
);
CREATE INDEX idx_sleep_logs_user_date ON sleep_logs (user_id, sleep_date);

CREATE TABLE weight_logs (
    id         UUID         PRIMARY KEY,
    user_id    UUID         NOT NULL,
    log_date   DATE         NOT NULL,
    weight_kg  NUMERIC(5,2) NOT NULL,
    notes      VARCHAR(300),
    created_at TIMESTAMP    NOT NULL,
    CONSTRAINT fk_weight_logs_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT ck_weight_range CHECK (weight_kg >= 20 AND weight_kg <= 350)
);
CREATE INDEX idx_weight_logs_user_date ON weight_logs (user_id, log_date);

CREATE TABLE meal_logs (
    id          UUID         PRIMARY KEY,
    user_id     UUID         NOT NULL,
    log_date    DATE         NOT NULL,
    meal_type   VARCHAR(16)  NOT NULL,
    description VARCHAR(500) NOT NULL,
    calories    INTEGER,
    notes       VARCHAR(300),
    created_at  TIMESTAMP    NOT NULL,
    CONSTRAINT fk_meal_logs_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT ck_meal_type CHECK (meal_type IN ('BREAKFAST', 'LUNCH', 'DINNER', 'SNACK'))
);
CREATE INDEX idx_meal_logs_user_date ON meal_logs (user_id, log_date);

CREATE TABLE mood_logs (
    id         UUID         PRIMARY KEY,
    user_id    UUID         NOT NULL,
    log_date   DATE         NOT NULL,
    mood       VARCHAR(16)  NOT NULL,
    notes      VARCHAR(500),
    created_at TIMESTAMP    NOT NULL,
    updated_at TIMESTAMP    NOT NULL,
    CONSTRAINT uk_mood_logs_user_date UNIQUE (user_id, log_date),
    CONSTRAINT fk_mood_logs_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT ck_mood_val CHECK (mood IN ('GREAT', 'GOOD', 'OKAY', 'TIRED', 'STRESSED', 'LOW'))
);
CREATE INDEX idx_mood_logs_user_date ON mood_logs (user_id, log_date);
