-- 365 MODE - Profile Picture & Advanced Theme Studio Schema
-- Compatible with both PostgreSQL 16+ and H2 (MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE)

ALTER TABLE users ADD COLUMN profile_picture_url VARCHAR(500);
ALTER TABLE users ADD COLUMN profile_picture_storage_key VARCHAR(500);
ALTER TABLE users ADD COLUMN avatar_preset VARCHAR(40);

ALTER TABLE user_settings ADD COLUMN selected_theme VARCHAR(40) NOT NULL DEFAULT 'ocean-blue';
ALTER TABLE user_settings ADD COLUMN interface_style VARCHAR(40) NOT NULL DEFAULT 'minimal';
ALTER TABLE user_settings ADD COLUMN custom_theme_config TEXT;
ALTER TABLE user_settings ADD COLUMN default_theme_id UUID;

ALTER TABLE custom_themes ADD COLUMN interface_style VARCHAR(40) NOT NULL DEFAULT 'minimal';
ALTER TABLE custom_themes ADD COLUMN config_json TEXT;
ALTER TABLE custom_themes ADD COLUMN is_default BOOLEAN NOT NULL DEFAULT FALSE;
