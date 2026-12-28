-- 365 MODE - Global Soft-Delete Trash Vault & Custom User Extras
-- Compatible with both PostgreSQL 16+ and H2 (MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE)

CREATE TABLE deleted_items_trash (
    id           UUID          PRIMARY KEY,
    user_id      UUID          NOT NULL,
    entity_type  VARCHAR(40)   NOT NULL,
    original_id  UUID          NOT NULL,
    title        VARCHAR(200)  NOT NULL,
    summary      VARCHAR(500),
    payload_json TEXT          NOT NULL,
    deleted_at   TIMESTAMP     NOT NULL,
    expires_at   TIMESTAMP     NOT NULL,
    CONSTRAINT fk_trash_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);
CREATE INDEX idx_trash_user_deleted ON deleted_items_trash (user_id, deleted_at);
CREATE INDEX idx_trash_user_type ON deleted_items_trash (user_id, entity_type);

CREATE TABLE custom_themes (
    id              UUID        PRIMARY KEY,
    user_id         UUID        NOT NULL,
    name            VARCHAR(80) NOT NULL,
    appearance_mode VARCHAR(16) NOT NULL DEFAULT 'DARK',
    accent_color    VARCHAR(16) NOT NULL DEFAULT '#3B82F6',
    background_style VARCHAR(32) NOT NULL DEFAULT 'subtle-mesh',
    card_style      VARCHAR(32) NOT NULL DEFAULT 'elevated',
    sidebar_style   VARCHAR(32) NOT NULL DEFAULT 'default',
    border_style    VARCHAR(32) NOT NULL DEFAULT 'subtle',
    created_at      TIMESTAMP   NOT NULL,
    updated_at      TIMESTAMP   NOT NULL,
    CONSTRAINT uk_custom_theme_name UNIQUE (user_id, name),
    CONSTRAINT fk_custom_themes_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);
CREATE INDEX idx_custom_themes_user ON custom_themes (user_id);

CREATE TABLE custom_reminders (
    id            UUID         PRIMARY KEY,
    user_id       UUID         NOT NULL,
    title         VARCHAR(160) NOT NULL,
    reminder_time VARCHAR(8)   NOT NULL,
    repeat_rule   VARCHAR(40)  NOT NULL DEFAULT 'DAILY',
    category      VARCHAR(40)  NOT NULL DEFAULT 'General',
    enabled       BOOLEAN      NOT NULL DEFAULT TRUE,
    notes         VARCHAR(400),
    created_at    TIMESTAMP    NOT NULL,
    updated_at    TIMESTAMP    NOT NULL,
    CONSTRAINT fk_reminders_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);
CREATE INDEX idx_reminders_user ON custom_reminders (user_id);

CREATE TABLE custom_achievements (
    id          UUID         PRIMARY KEY,
    user_id     UUID         NOT NULL,
    title       VARCHAR(140) NOT NULL,
    description VARCHAR(400),
    icon_name   VARCHAR(32)  NOT NULL DEFAULT 'trophy',
    category    VARCHAR(40)  NOT NULL DEFAULT 'Personal',
    unlocked    BOOLEAN      NOT NULL DEFAULT FALSE,
    unlocked_at TIMESTAMP,
    created_at  TIMESTAMP    NOT NULL,
    updated_at  TIMESTAMP    NOT NULL,
    CONSTRAINT fk_custom_ach_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);
CREATE INDEX idx_custom_ach_user ON custom_achievements (user_id);
