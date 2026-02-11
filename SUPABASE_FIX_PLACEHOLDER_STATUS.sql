-- ============================================
-- FIX: Placeholder Status Issue
-- ============================================
-- Problem: Placeholders are incorrectly marked as status='generated'
--          when they have no content (content IS NULL).
--
-- Root Cause: Database schema has DEFAULT 'generated' on status column
--
-- Solution:
--   1. Change DEFAULT from 'generated' to 'not_generated'
--   2. Add 'not_generated' to CHECK constraint
--   3. Clean up existing bad placeholder rows
-- ============================================

-- ============================================
-- STEP 1: Update CHECK constraint to include 'not_generated'
-- ============================================
-- Drop old constraint
ALTER TABLE public.generated_content
  DROP CONSTRAINT IF EXISTS generated_content_status_check;

-- Add new constraint with 'not_generated' option
ALTER TABLE public.generated_content
  ADD CONSTRAINT generated_content_status_check
  CHECK (status IN ('not_generated', 'generated', 'scheduled', 'published', 'archived'));

-- ============================================
-- STEP 2: Change DEFAULT from 'generated' to 'not_generated'
-- ============================================
-- This ensures new placeholder rows default to 'not_generated'
ALTER TABLE public.generated_content
  ALTER COLUMN status SET DEFAULT 'not_generated';

-- ============================================
-- STEP 3: Clean up existing bad placeholder data
-- ============================================
-- Fix rows where status='generated' but content is NULL
-- These are placeholders that should be marked 'not_generated'

-- Show what will be updated (for verification)
SELECT 
  id,
  channel_id,
  event_id,
  status,
  content IS NULL as is_null_content,
  metadata->>'is_placeholder' as is_placeholder
FROM public.generated_content
WHERE status = 'generated' 
  AND content IS NULL;

-- Perform the update
UPDATE public.generated_content
SET status = 'not_generated'
WHERE status = 'generated' 
  AND content IS NULL;

-- ============================================
-- STEP 4: Add helpful index for status queries
-- ============================================
-- Improve performance when filtering by status
CREATE INDEX IF NOT EXISTS idx_content_status_content 
  ON public.generated_content(status, (content IS NOT NULL));

-- ============================================
-- VERIFICATION QUERIES
-- ============================================

-- Count by status
SELECT 
  status,
  COUNT(*) as count,
  COUNT(CASE WHEN content IS NOT NULL THEN 1 END) as with_content,
  COUNT(CASE WHEN content IS NULL THEN 1 END) as without_content
FROM public.generated_content
GROUP BY status
ORDER BY status;

-- Verify no 'generated' rows have NULL content
SELECT 
  COUNT(*) as bad_rows
FROM public.generated_content
WHERE status = 'generated' AND content IS NULL;
-- Should return 0 after running this migration

-- ============================================
-- ROLLBACK (if needed)
-- ============================================
-- To rollback these changes:
-- 
-- ALTER TABLE public.generated_content ALTER COLUMN status SET DEFAULT 'generated';
-- 
-- ALTER TABLE public.generated_content DROP CONSTRAINT generated_content_status_check;
-- ALTER TABLE public.generated_content ADD CONSTRAINT generated_content_status_check
--   CHECK (status IN ('generated', 'scheduled', 'published', 'archived'));
--
-- DROP INDEX IF EXISTS idx_content_status_content;
