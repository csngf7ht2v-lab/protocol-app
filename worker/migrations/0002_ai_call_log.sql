-- PROTOCOL: AI cost log (Worker 2.3.2). One row per OpenAI call.
-- Only numbers and short codes: no prompts, photos, texts, dish names or answers.
-- The Worker also runs exactly these statements itself once per start, so applying
-- this file by hand is optional. Times are Unix milliseconds.
--
-- operation_type: label, dish_photo, dish_text, voice, menu_search, follow_up
-- call_kind:      main, menu_search, retry
-- status:         ok, error (error_code e.g. timeout, connection, http_429, status_incomplete, bad_json)
-- user_id:        NULL for the old ADMIN_TOKEN routes

CREATE TABLE IF NOT EXISTS ai_call_log (
  id TEXT PRIMARY KEY,
  created_at INTEGER NOT NULL,
  operation_id TEXT NOT NULL,
  operation_type TEXT NOT NULL,
  call_kind TEXT NOT NULL,
  model TEXT,
  input_tokens INTEGER,
  output_tokens INTEGER,
  cached_input_tokens INTEGER,
  web_search_calls INTEGER NOT NULL DEFAULT 0,
  duration_ms INTEGER,
  status TEXT NOT NULL CHECK (status IN ('ok', 'error')),
  error_code TEXT,
  user_id TEXT
);
CREATE INDEX IF NOT EXISTS ai_call_log_created_at ON ai_call_log(created_at);
CREATE INDEX IF NOT EXISTS ai_call_log_type_created ON ai_call_log(operation_type, created_at);
CREATE INDEX IF NOT EXISTS ai_call_log_operation ON ai_call_log(operation_id);
