-- 365 MODE - Memories & Moments Module Schema
-- Compatible with both PostgreSQL 16+ and H2 (MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE)

CREATE TABLE memories (
    id              UUID          PRIMARY KEY,
    user_id         UUID          NOT NULL,
    title           VARCHAR(180)  NOT NULL,
    event_date      DATE          NOT NULL,
    description     VARCHAR(4000) NOT NULL,
    people_involved VARCHAR(400),
    location_text   VARCHAR(240),
    category        VARCHAR(60)   NOT NULL DEFAULT 'Personal',
    mood            VARCHAR(24),
    personal_notes  VARCHAR(4000),
    is_favorite     BOOLEAN       NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMP     NOT NULL,
    updated_at      TIMESTAMP     NOT NULL,
    CONSTRAINT fk_memories_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);
CREATE INDEX idx_memories_user_date ON memories (user_id, event_date);
CREATE INDEX idx_memories_user_cat ON memories (user_id, category);
CREATE INDEX idx_memories_user_fav ON memories (user_id, is_favorite);

CREATE TABLE memory_photos (
    id                UUID         PRIMARY KEY,
    user_id           UUID         NOT NULL,
    memory_id         UUID         NOT NULL,
    storage_provider  VARCHAR(32)  NOT NULL DEFAULT 'LOCAL',
    storage_key       VARCHAR(500) NOT NULL,
    photo_url         VARCHAR(600) NOT NULL,
    caption           VARCHAR(400),
    original_filename VARCHAR(255) NOT NULL,
    content_type      VARCHAR(64)  NOT NULL,
    file_size_bytes   BIGINT       NOT NULL,
    display_order     INTEGER      NOT NULL DEFAULT 0,
    uploaded_at       TIMESTAMP    NOT NULL,
    CONSTRAINT fk_mem_photos_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_mem_photos_mem FOREIGN KEY (memory_id) REFERENCES memories (id) ON DELETE CASCADE,
    CONSTRAINT ck_mem_photo_provider CHECK (storage_provider IN ('LOCAL', 'CLOUDINARY')),
    CONSTRAINT ck_mem_photo_type CHECK (content_type IN ('image/jpeg', 'image/png', 'image/webp'))
);
CREATE INDEX idx_mem_photos_mem ON memory_photos (memory_id, display_order);
CREATE INDEX idx_mem_photos_user ON memory_photos (user_id);

CREATE TABLE memory_albums (
    id             UUID         PRIMARY KEY,
    user_id        UUID         NOT NULL,
    name           VARCHAR(120) NOT NULL,
    description    VARCHAR(500),
    cover_photo_id UUID,
    created_at     TIMESTAMP    NOT NULL,
    updated_at     TIMESTAMP    NOT NULL,
    CONSTRAINT uk_mem_album_name UNIQUE (user_id, name),
    CONSTRAINT fk_mem_albums_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);
CREATE INDEX idx_mem_albums_user ON memory_albums (user_id);

CREATE TABLE memory_album_items (
    id         UUID      PRIMARY KEY,
    user_id    UUID      NOT NULL,
    album_id   UUID      NOT NULL,
    memory_id  UUID      NOT NULL,
    added_at   TIMESTAMP NOT NULL,
    CONSTRAINT uk_mem_album_item UNIQUE (album_id, memory_id),
    CONSTRAINT fk_mem_ai_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_mem_ai_album FOREIGN KEY (album_id) REFERENCES memory_albums (id) ON DELETE CASCADE,
    CONSTRAINT fk_mem_ai_mem FOREIGN KEY (memory_id) REFERENCES memories (id) ON DELETE CASCADE
);
CREATE INDEX idx_mem_ai_album ON memory_album_items (album_id);
CREATE INDEX idx_mem_ai_mem ON memory_album_items (memory_id);

CREATE TABLE memory_tags (
    id         UUID        PRIMARY KEY,
    user_id    UUID        NOT NULL,
    name       VARCHAR(60) NOT NULL,
    color_hex  VARCHAR(16) NOT NULL DEFAULT '#EC4899',
    created_at TIMESTAMP   NOT NULL,
    CONSTRAINT uk_mem_tag_name UNIQUE (user_id, name),
    CONSTRAINT fk_mem_tags_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);
CREATE INDEX idx_mem_tags_user ON memory_tags (user_id);

CREATE TABLE memory_tag_relations (
    id        UUID PRIMARY KEY,
    user_id   UUID NOT NULL,
    memory_id UUID NOT NULL,
    tag_id    UUID NOT NULL,
    CONSTRAINT uk_mem_tag_rel UNIQUE (memory_id, tag_id),
    CONSTRAINT fk_mem_tr_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_mem_tr_mem FOREIGN KEY (memory_id) REFERENCES memories (id) ON DELETE CASCADE,
    CONSTRAINT fk_mem_tr_tag FOREIGN KEY (tag_id) REFERENCES memory_tags (id) ON DELETE CASCADE
);
CREATE INDEX idx_mem_tr_mem ON memory_tag_relations (memory_id);
CREATE INDEX idx_mem_tr_tag ON memory_tag_relations (tag_id);
