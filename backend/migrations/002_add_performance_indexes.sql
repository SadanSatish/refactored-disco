-- Migration: Add performance indexes
-- Purpose: Fix N+1 queries and full table scans
-- Date: 2026-04-20

-- Add missing indexes for query optimization
CREATE INDEX IF NOT EXISTS idx_pd_completed_at ON plan_days(completed_at DESC);
CREATE INDEX IF NOT EXISTS idx_reminders_remind_at ON reminders(remind_at);

-- Verify indexes were created
SELECT schemaname, tablename, indexname FROM pg_indexes 
WHERE tablename IN ('plan_days', 'reminders', 'quiz_questions', 'practice_questions')
ORDER BY tablename, indexname;
