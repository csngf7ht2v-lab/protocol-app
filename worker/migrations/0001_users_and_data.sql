-- PROTOCOL: tables for the multi-user version (stage 1).
-- New names only: the production tables push_device, push_sent, ai_usage and config are not touched.
-- Times are Unix milliseconds (Date.now()), as in push_sent.

-- One row per person who signed in with Apple.
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  apple_sub TEXT NOT NULL UNIQUE,
  created_at INTEGER NOT NULL,
  deleted_at INTEGER
);

-- Signed-in devices. Only a hash of the session token is stored, never the token itself.
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  device_id TEXT,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_user_id ON sessions(user_id);
CREATE INDEX IF NOT EXISTS sessions_expires_at ON sessions(expires_at);

-- The whole diary of one user as a single JSON document.
-- version grows by one on every save, so two devices cannot silently overwrite each other.
CREATE TABLE IF NOT EXISTS user_state (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  state_json TEXT NOT NULL CHECK (json_valid(state_json)),
  version INTEGER NOT NULL DEFAULT 1,
  updated_at INTEGER NOT NULL
);

-- AI request counters per user and period, e.g. "day:2026-12-17" or "month:2026-12".
CREATE TABLE IF NOT EXISTS user_ai_usage (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  period TEXT NOT NULL,
  used INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, period)
);

-- Push subscriptions and reminders, one row per device.
CREATE TABLE IF NOT EXISTS user_push_devices (
  device_id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  subscription TEXT NOT NULL,
  timezone TEXT NOT NULL,
  reminders TEXT NOT NULL DEFAULT '[]',
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS user_push_devices_user_id ON user_push_devices(user_id);
