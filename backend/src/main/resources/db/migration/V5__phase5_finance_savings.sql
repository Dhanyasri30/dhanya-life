-- 365 MODE - Phase 5 Finance & Flexible Savings Schema
-- Compatible with both PostgreSQL 16+ and H2 (MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE)

CREATE TABLE finance_categories (
    id         UUID         PRIMARY KEY,
    user_id    UUID         NOT NULL,
    name       VARCHAR(60)  NOT NULL,
    kind       VARCHAR(16)  NOT NULL DEFAULT 'EXPENSE',
    color_hex  VARCHAR(16)  NOT NULL DEFAULT '#3B82F6',
    is_default BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP    NOT NULL,
    CONSTRAINT uk_fin_cat_user_name_kind UNIQUE (user_id, name, kind),
    CONSTRAINT fk_fin_cat_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT ck_fin_cat_kind CHECK (kind IN ('INCOME', 'EXPENSE'))
);
CREATE INDEX idx_fin_cat_user ON finance_categories (user_id);

CREATE TABLE transactions (
    id               UUID          PRIMARY KEY,
    user_id          UUID          NOT NULL,
    category_id      UUID,
    tx_type          VARCHAR(16)   NOT NULL,
    amount           NUMERIC(14,2) NOT NULL,
    tx_date          DATE          NOT NULL,
    description      VARCHAR(300)  NOT NULL,
    payment_method   VARCHAR(40),
    notes            VARCHAR(500),
    created_at       TIMESTAMP     NOT NULL,
    updated_at       TIMESTAMP     NOT NULL,
    CONSTRAINT fk_tx_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_tx_cat FOREIGN KEY (category_id) REFERENCES finance_categories (id) ON DELETE SET NULL,
    CONSTRAINT ck_tx_type CHECK (tx_type IN ('INCOME', 'EXPENSE')),
    CONSTRAINT ck_tx_amount CHECK (amount > 0)
);
CREATE INDEX idx_tx_user_date ON transactions (user_id, tx_date);

CREATE TABLE budgets (
    id             UUID          PRIMARY KEY,
    user_id        UUID          NOT NULL,
    budget_year    INTEGER       NOT NULL,
    budget_month   INTEGER       NOT NULL,
    category_id    UUID,
    budget_amount  NUMERIC(14,2) NOT NULL,
    created_at     TIMESTAMP     NOT NULL,
    updated_at     TIMESTAMP     NOT NULL,
    CONSTRAINT fk_budgets_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_budgets_cat FOREIGN KEY (category_id) REFERENCES finance_categories (id) ON DELETE CASCADE,
    CONSTRAINT ck_budget_month CHECK (budget_month >= 1 AND budget_month <= 12),
    CONSTRAINT ck_budget_amount CHECK (budget_amount >= 0)
);
CREATE INDEX idx_budgets_user_ym ON budgets (user_id, budget_year, budget_month);

-- Optional per-month target override for flexible savings (actual totals ALWAYS computed from savings_deposits!)
CREATE TABLE savings_goals (
    id                     UUID          PRIMARY KEY,
    user_id                UUID          NOT NULL,
    goal_year              INTEGER       NOT NULL,
    goal_month             INTEGER       NOT NULL,
    monthly_target_amount  NUMERIC(12,2) NOT NULL,
    notes                  VARCHAR(300),
    created_at             TIMESTAMP     NOT NULL,
    updated_at             TIMESTAMP     NOT NULL,
    CONSTRAINT uk_savings_goal_ym UNIQUE (user_id, goal_year, goal_month),
    CONSTRAINT fk_savings_goal_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT ck_sg_month CHECK (goal_month >= 1 AND goal_month <= 12),
    CONSTRAINT ck_sg_target CHECK (monthly_target_amount >= 0)
);

-- Individual real deposit records; no maximum limit on amount!
CREATE TABLE savings_deposits (
    id            UUID          PRIMARY KEY,
    user_id       UUID          NOT NULL,
    deposit_date  DATE          NOT NULL,
    deposit_year  INTEGER       NOT NULL,
    deposit_month INTEGER       NOT NULL,
    amount        NUMERIC(14,2) NOT NULL,
    notes         VARCHAR(300),
    created_at    TIMESTAMP     NOT NULL,
    updated_at    TIMESTAMP     NOT NULL,
    CONSTRAINT fk_sd_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT ck_sd_month CHECK (deposit_month >= 1 AND deposit_month <= 12),
    CONSTRAINT ck_sd_amount CHECK (amount > 0)
);
CREATE INDEX idx_sd_user_year_month ON savings_deposits (user_id, deposit_year, deposit_month);
