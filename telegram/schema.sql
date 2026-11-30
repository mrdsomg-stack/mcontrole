CREATE TABLE IF NOT EXISTS telegram_pending (id INTEGER NOT NULL, telegram_user_id TEXT NOT NULL, link_id TEXT NOT NULL, payload TEXT NOT NULL, status TEXT NOT NULL CHECK(status IN ('pending','saving','done','cancelled')), expires INTEGER NOT NULL, PRIMARY KEY(id,telegram_user_id,link_id));
CREATE INDEX IF NOT EXISTS telegram_pending_expiry ON telegram_pending(expires);
