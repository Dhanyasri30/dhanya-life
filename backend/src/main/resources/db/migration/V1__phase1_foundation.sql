-- 365 MODE - Phase 1 Foundation Schema
-- Compatible with both PostgreSQL 16+ and H2 (MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE)

CREATE TABLE users (
    id              UUID PRIMARY KEY,
    display_name    VARCHAR(100) NOT NULL,
    email           VARCHAR(180) NOT NULL,
    password_hash   VARCHAR(255) NOT NULL,
    bio             VARCHAR(500),
    mission_2027    VARCHAR(500),
    role            VARCHAR(32)  NOT NULL DEFAULT 'ROLE_USER',
    account_active  BOOLEAN      NOT NULL DEFAULT TRUE,
    last_login_at   TIMESTAMP,
    created_at      TIMESTAMP    NOT NULL,
    updated_at      TIMESTAMP    NOT NULL,
    CONSTRAINT uk_users_email UNIQUE (email)
);

CREATE INDEX idx_users_email ON users (email);

CREATE TABLE user_settings (
    id                          UUID PRIMARY KEY,
    user_id                     UUID         NOT NULL,
    -- General Settings
    time_zone                   VARCHAR(64)  NOT NULL DEFAULT 'Asia/Kolkata',
    date_format                 VARCHAR(32)  NOT NULL DEFAULT 'DD/MM/YYYY',
    time_format                 VARCHAR(16)  NOT NULL DEFAULT '12H',
    currency_code               VARCHAR(8)   NOT NULL DEFAULT 'INR',
    currency_symbol             VARCHAR(8)   NOT NULL DEFAULT '₹',
    -- Theme Settings
    appearance_mode             VARCHAR(16)  NOT NULL DEFAULT 'DARK',
    accent_palette              VARCHAR(32)  NOT NULL DEFAULT 'electric-blue',
    custom_accent_hex           VARCHAR(16)  NOT NULL DEFAULT '#3B82F6',
    sidebar_style               VARCHAR(24)  NOT NULL DEFAULT 'default',
    background_style            VARCHAR(24)  NOT NULL DEFAULT 'subtle-mesh',
    card_style                  VARCHAR(24)  NOT NULL DEFAULT 'elevated',
    border_style                VARCHAR(24)  NOT NULL DEFAULT 'subtle',
    interface_density           VARCHAR(24)  NOT NULL DEFAULT 'comfortable',
    sidebar_collapsed           BOOLEAN      NOT NULL DEFAULT FALSE,
    reduced_motion              BOOLEAN      NOT NULL DEFAULT FALSE,
    -- Personal Targets
    water_target_ml             INTEGER      NOT NULL DEFAULT 4000,
    java_topic_daily_target     INTEGER      NOT NULL DEFAULT 2,
    coding_problem_daily_target INTEGER      NOT NULL DEFAULT 2,
    monthly_savings_target      NUMERIC(12,2) NOT NULL DEFAULT 500.00,
    annual_savings_target       NUMERIC(12,2) NOT NULL DEFAULT 6000.00,
    daily_steps_target          INTEGER      NOT NULL DEFAULT 8000,
    daily_exercise_minutes      INTEGER      NOT NULL DEFAULT 30,
    sleep_target_hours          NUMERIC(4,2) NOT NULL DEFAULT 7.75,
    target_weight_kg            NUMERIC(5,2),
    -- Routine & Reward Rules
    nightly_review_time         VARCHAR(8)   NOT NULL DEFAULT '21:40',
    rest_days_csv               VARCHAR(64)  NOT NULL DEFAULT '',
    grace_days_per_month        INTEGER      NOT NULL DEFAULT 2,
    stars_per_task              INTEGER      NOT NULL DEFAULT 5,
    stars_per_java_pair         INTEGER      NOT NULL DEFAULT 10,
    stars_per_coding_pair       INTEGER      NOT NULL DEFAULT 10,
    stars_per_daily_review      INTEGER      NOT NULL DEFAULT 5,
    stars_per_health_target     INTEGER      NOT NULL DEFAULT 5,
    stars_all_tasks_bonus       INTEGER      NOT NULL DEFAULT 10,
    stars_monthly_savings       INTEGER      NOT NULL DEFAULT 20,
    xp_level_multiplier         INTEGER      NOT NULL DEFAULT 100,
    created_at                  TIMESTAMP    NOT NULL,
    updated_at                  TIMESTAMP    NOT NULL,
    CONSTRAINT uk_user_settings_user UNIQUE (user_id),
    CONSTRAINT fk_user_settings_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT ck_water_target CHECK (water_target_ml >= 250 AND water_target_ml <= 20000),
    CONSTRAINT ck_monthly_savings CHECK (monthly_savings_target >= 0),
    CONSTRAINT ck_annual_savings CHECK (annual_savings_target >= 0)
);

CREATE TABLE notification_preferences (
    id                      UUID PRIMARY KEY,
    user_id                 UUID      NOT NULL,
    routine_reminders       BOOLEAN   NOT NULL DEFAULT TRUE,
    water_reminders         BOOLEAN   NOT NULL DEFAULT TRUE,
    nightly_review_reminder BOOLEAN   NOT NULL DEFAULT TRUE,
    learning_reminders      BOOLEAN   NOT NULL DEFAULT TRUE,
    savings_reminders       BOOLEAN   NOT NULL DEFAULT TRUE,
    streak_alerts           BOOLEAN   NOT NULL DEFAULT TRUE,
    daily_quote_alert       BOOLEAN   NOT NULL DEFAULT FALSE,
    email_digest            BOOLEAN   NOT NULL DEFAULT FALSE,
    quiet_hours_start       VARCHAR(8) NOT NULL DEFAULT '22:30',
    quiet_hours_end         VARCHAR(8) NOT NULL DEFAULT '06:15',
    created_at              TIMESTAMP NOT NULL,
    updated_at              TIMESTAMP NOT NULL,
    CONSTRAINT uk_notif_prefs_user UNIQUE (user_id),
    CONSTRAINT fk_notif_prefs_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE TABLE audit_logs (
    id          UUID PRIMARY KEY,
    user_id     UUID,
    event_type  VARCHAR(64)  NOT NULL,
    entity_type VARCHAR(64),
    entity_id   VARCHAR(64),
    details     VARCHAR(500),
    ip_address  VARCHAR(64),
    created_at  TIMESTAMP    NOT NULL,
    CONSTRAINT fk_audit_logs_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
);

CREATE INDEX idx_audit_logs_user_created ON audit_logs (user_id, created_at);
