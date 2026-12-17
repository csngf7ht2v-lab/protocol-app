-- PROTOCOL: AI cost log (Worker 2.3.2). One row per OpenAI call.
-- Only numbers and short codes: no prompts, photos, texts, dish names or answers.
-- The Worker also runs exactly these statements itself once per start (and adds any
-- column missing from an older copy of this table), so applying this file by hand is
-- optional. Times are Unix milliseconds.
--
-- environment:    production, test (ENVIRONMENT variable in wrangler.jsonc, else by Worker address)
-- operation_type: label, dish_photo, dish_text, voice, menu_search, follow_up
-- call_kind:      main, menu_search, retry
-- attempt:        1, 2, 3... order of the call inside one operation (operation_id)
-- audio_seconds, audio_tokens: only if OpenAI reports them for a transcription, else NULL
-- cache_hit:      always 0 for now (reserved for a future restaurant cache)
-- status:         ok, error (error_code e.g. timeout, connection, http_429, status_incomplete, bad_json)
-- user_id:        NULL for the old ADMIN_TOKEN routes

CREATE TABLE IF NOT EXISTS ai_call_log (
  id TEXT PRIMARY KEY,
  created_at INTEGER NOT NULL,
  environment TEXT NOT NULL DEFAULT 'unknown',
  operation_id TEXT NOT NULL,
  operation_type TEXT NOT NULL,
  call_kind TEXT NOT NULL,
  attempt INTEGER NOT NULL DEFAULT 1,
  model TEXT,
  input_tokens INTEGER,
  output_tokens INTEGER,
  cached_input_tokens INTEGER,
  audio_seconds REAL,
  audio_tokens INTEGER,
  web_search_calls INTEGER NOT NULL DEFAULT 0,
  cache_hit INTEGER NOT NULL DEFAULT 0 CHECK (cache_hit IN (0, 1)),
  duration_ms INTEGER,
  status TEXT NOT NULL CHECK (status IN ('ok', 'error')),
  error_code TEXT,
  user_id TEXT
);
CREATE INDEX IF NOT EXISTS ai_call_log_created_at ON ai_call_log(created_at);
CREATE INDEX IF NOT EXISTS ai_call_log_type_created ON ai_call_log(operation_type, created_at);
CREATE INDEX IF NOT EXISTS ai_call_log_operation ON ai_call_log(operation_id);
CREATE INDEX IF NOT EXISTS ai_call_log_env_created ON ai_call_log(environment, created_at);
