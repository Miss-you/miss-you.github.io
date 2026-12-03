-- ============================================================
-- Workstyle Quiz AB Report (copy_v1: full vs short)
-- Run via:
--   npx wrangler d1 execute ydd-tool-metrics --remote --file=queries/ab-report.sql
-- ============================================================

-- 1. 核心漏斗总览：曝光 -> 开始 -> 完答 -> 分享（排除 URL 强制 ?v= 的自测流量）
WITH base AS (
  SELECT *
  FROM tool_events
  WHERE tool = 'workstyle-quiz'
    AND experiment = 'copy_v1'
    AND COALESCE(json_extract(meta_json, '$.forced'), 0) = 0
),
per_session AS (
  SELECT
    variant,
    session_id,
    MAX(CASE WHEN event = 'quiz_view' THEN 1 ELSE 0 END) AS viewed,
    MAX(CASE WHEN event = 'quiz_start' THEN 1 ELSE 0 END) AS started,
    MAX(CASE WHEN event = 'quiz_complete' THEN 1 ELSE 0 END) AS completed,
    MAX(CASE WHEN event = 'quiz_share' THEN 1 ELSE 0 END) AS shared,
    MAX(CASE WHEN event = 'quiz_complete' THEN duration_ms END) AS total_ms
  FROM base
  GROUP BY variant, session_id
)
SELECT
  variant,
  COUNT(*) AS sessions,
  SUM(started) AS starts,
  SUM(completed) AS completes,
  ROUND(100.0 * SUM(completed) / NULLIF(SUM(started), 0), 1) AS completion_rate_pct,
  SUM(shared) AS shares,
  ROUND(100.0 * SUM(shared) / NULLIF(SUM(completed), 0), 1) AS share_rate_pct,
  ROUND(AVG(total_ms) / 1000.0, 1) AS avg_total_sec
FROM per_session
GROUP BY variant
ORDER BY variant;

-- 2. 逐题流失 & 单题平均耗时（定位哪道题最累、掉人最多）
SELECT
  variant,
  step AS question_num,
  COUNT(DISTINCT session_id) AS reached_sessions,
  ROUND(AVG(duration_ms) / 1000.0, 1) AS avg_prev_step_sec
FROM tool_events
WHERE tool = 'workstyle-quiz'
  AND experiment = 'copy_v1'
  AND event = 'quiz_step'
  AND COALESCE(json_extract(meta_json, '$.forced'), 0) = 0
GROUP BY variant, step
ORDER BY question_num, variant;

-- 3. 结果页 1 秒主观反馈对比（顺手 vs 有点累；挺准 vs 不太像）
SELECT
  variant,
  json_extract(meta_json, '$.kind') AS feedback_kind,
  json_extract(meta_json, '$.value') AS feedback_value,
  COUNT(DISTINCT session_id) AS votes
FROM tool_events
WHERE tool = 'workstyle-quiz'
  AND experiment = 'copy_v1'
  AND event = 'quiz_feedback'
  AND COALESCE(json_extract(meta_json, '$.forced'), 0) = 0
GROUP BY variant, feedback_kind, feedback_value
ORDER BY feedback_kind, variant, feedback_value;

-- 4. 六大军种分布（验证真实用户落点是否均衡）
SELECT
  variant,
  json_extract(meta_json, '$.archetype') AS archetype,
  COUNT(DISTINCT session_id) AS users
FROM tool_events
WHERE tool = 'workstyle-quiz'
  AND experiment = 'copy_v1'
  AND event = 'quiz_complete'
  AND COALESCE(json_extract(meta_json, '$.forced'), 0) = 0
GROUP BY variant, archetype
ORDER BY variant, users DESC;
