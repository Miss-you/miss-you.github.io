-- Reusable telemetry table for all YDD blog utilities (yousali.com/tools/*)
CREATE TABLE IF NOT EXISTS tool_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  tool TEXT NOT NULL,
  experiment TEXT NOT NULL DEFAULT '',
  variant TEXT NOT NULL DEFAULT '',
  event TEXT NOT NULL,
  session_id TEXT NOT NULL,
  device TEXT NOT NULL DEFAULT '',
  step INTEGER,
  duration_ms INTEGER,
  meta_json TEXT
);

CREATE INDEX IF NOT EXISTS idx_tool_exp_var ON tool_events (tool, experiment, variant, event);
CREATE INDEX IF NOT EXISTS idx_tool_session ON tool_events (session_id);
CREATE INDEX IF NOT EXISTS idx_tool_created ON tool_events (created_at);
