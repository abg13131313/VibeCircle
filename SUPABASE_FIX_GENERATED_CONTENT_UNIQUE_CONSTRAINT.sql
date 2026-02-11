-- ============================================
-- FIX: Remove UNIQUE constraint to allow multiple posts per channel
-- ============================================
-- Problem: Constraint UNIQUE(strategy_id, channel_id) prevents saving
--          multiple posts for the same channel (e.g., 28 Instagram posts)
--
-- Solution: Drop old constraint, add event_id column, create new constraint
--           UNIQUE(strategy_id, channel_id, event_id) to allow many posts
--           per channel while preventing duplicate events
-- ============================================

-- STEP 1: Drop the existing UNIQUE constraint
-- (This constraint may have been created manually in Supabase UI)
ALTER TABLE public.generated_content
  DROP CONSTRAINT IF EXISTS generated_content_strategy_channel_unique;

-- Also drop any other possible constraint names
ALTER TABLE public.generated_content
  DROP CONSTRAINT IF EXISTS generated_content_strategy_id_channel_id_key;

-- STEP 2: Add event_id column if it doesn't exist
-- This will uniquely identify each calendar event/post
ALTER TABLE public.generated_content
  ADD COLUMN IF NOT EXISTS event_id TEXT;

-- STEP 3: Add scheduled_date column if it doesn't exist (fallback identifier)
-- Some older schemas might already have this
ALTER TABLE public.generated_content
  ADD COLUMN IF NOT EXISTS scheduled_date DATE;

-- STEP 4: Backfill event_id for existing rows
-- Use channel_id as event_id for existing records (they're unique in old schema)
UPDATE public.generated_content
SET event_id = channel_id
WHERE event_id IS NULL;

-- STEP 5: Create new UNIQUE constraint that allows multiple posts per channel
-- Now we require BOTH channel_id AND event_id to be unique together
ALTER TABLE public.generated_content
  ADD CONSTRAINT generated_content_strategy_channel_event_unique
  UNIQUE(strategy_id, channel_id, event_id);

-- STEP 6: Create index for better query performance
CREATE INDEX IF NOT EXISTS idx_content_event ON public.generated_content(event_id);

-- STEP 7: Comment for documentation
COMMENT ON COLUMN public.generated_content.event_id IS 'Unique identifier for each calendar event (e.g., instagram_day_1_post_1)';

-- ============================================
-- VERIFICATION QUERIES
-- ============================================

-- Verify constraint was updated
SELECT conname, contype, pg_get_constraintdef(oid)
FROM pg_constraint
WHERE conrelid = 'public.generated_content'::regclass
  AND conname LIKE '%unique%';

-- Verify event_id column exists
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'generated_content'
  AND column_name IN ('event_id', 'scheduled_date');

-- Count existing content rows
SELECT
  COUNT(*) as total_rows,
  COUNT(DISTINCT strategy_id) as unique_strategies,
  COUNT(DISTINCT channel_id) as unique_channels,
  COUNT(DISTINCT event_id) as unique_events
FROM public.generated_content;

-- ============================================
-- ROLLBACK (if needed)
-- ============================================
-- To rollback these changes:
-- ALTER TABLE public.generated_content DROP CONSTRAINT generated_content_strategy_channel_event_unique;
-- ALTER TABLE public.generated_content DROP COLUMN event_id;
-- ALTER TABLE public.generated_content ADD CONSTRAINT generated_content_strategy_channel_unique UNIQUE(strategy_id, channel_id);
