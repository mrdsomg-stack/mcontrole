-- Apply only to the confirmed MCloud auth database, NOT the Telegram D1.
-- Additive migration. No existing tables are modified.
CREATE TABLE IF NOT EXISTS mc_passkey_users (
  user_id TEXT PRIMARY KEY, handle TEXT NOT NULL UNIQUE
);
CREATE TABLE IF NOT EXISTS mc_passkeys (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES mc_passkey_users(user_id) ON DELETE CASCADE,
  name TEXT NOT NULL, public_key TEXT NOT NULL, counter INTEGER NOT NULL CHECK(counter>=0),
  transports TEXT NOT NULL DEFAULT '[]', created_at INTEGER NOT NULL, last_used_at INTEGER
);
CREATE INDEX IF NOT EXISTS mc_passkeys_user ON mc_passkeys(user_id);
CREATE TABLE IF NOT EXISTS mc_passkey_challenges (
  id TEXT PRIMARY KEY, kind TEXT NOT NULL CHECK(kind IN ('login','register')),
  challenge TEXT NOT NULL, user_id TEXT NOT NULL, session_id TEXT NOT NULL, name TEXT NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS mc_passkey_challenges_expiry ON mc_passkey_challenges(expires_at);
