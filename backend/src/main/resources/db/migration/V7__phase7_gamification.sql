-- 365 MODE - Phase 7 Gamification Schema (Stars, XP, Streaks, Achievements)
-- Compatible with both PostgreSQL 16+ and H2 (MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE)

CREATE TABLE reward_transactions (
    id          UUID         PRIMARY KEY,
    user_id     UUID         NOT NULL,
    reward_key  VARCHAR(120) NOT NULL,
    source_type VARCHAR(40)  NOT NULL,
    stars_delta INTEGER      NOT NULL DEFAULT 0,
    xp_delta    INTEGER      NOT NULL DEFAULT 0,
    description VARCHAR(240) NOT NULL,
    created_at  TIMESTAMP    NOT NULL,
    CONSTRAINT uk_reward_user_key UNIQUE (user_id, reward_key),
    CONSTRAINT fk_reward_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);
CREATE INDEX idx_reward_user_created ON reward_transactions (user_id, created_at);

CREATE TABLE user_achievements (
    id              UUID         PRIMARY KEY,
    user_id         UUID         NOT NULL,
    achievement_key VARCHAR(64)  NOT NULL,
    unlocked_at     TIMESTAMP    NOT NULL,
    CONSTRAINT uk_user_ach_key UNIQUE (user_id, achievement_key),
    CONSTRAINT fk_user_ach_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);
CREATE INDEX idx_user_ach_user ON user_achievements (user_id);
