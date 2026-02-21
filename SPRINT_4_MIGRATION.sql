-- ============================================================
-- SPRINT 4 MIGRATION
-- Run this in your Supabase SQL editor (Dashboard → SQL Editor)
-- ============================================================
-- This migration adds three columns to `strategies` that are
-- written by the app but were never formally added to the DB:
--
--   1. checkpoint_feedback     (introduced Sprint 2, no prior migration)
--   2. psychological_profile   (Sprint 4 — Psychological Architecture agent)
--   3. feedback_memory         (Sprint 4 — 90-day feedback loop accumulator)
--
-- All statements use ADD COLUMN IF NOT EXISTS — safe to re-run.
-- ============================================================

-- ─── STRATEGIES TABLE ─────────────────────────────────────────

ALTER TABLE public.strategies
  -- Sprint 2: Stores all five checkpoint feedback objects
  --   CP1 (research validation), CP2 (positioning approval),
  --   CP3 (message approval), CP4 (content batch review),
  --   CP5 (visual direction).
  --   Shape: CheckpointFeedbackCollection (see types.ts)
  ADD COLUMN IF NOT EXISTS checkpoint_feedback JSONB DEFAULT NULL,

  -- Sprint 4: Output of the Psychological Architecture agent.
  --   Contains JTBD (functional / emotional / social),
  --   identity_transformation_map, the_villain, the_fear,
  --   moment_of_truth, decision_drivers, content_triggers.
  --   Shape: PsychologicalProfile (see types.ts)
  ADD COLUMN IF NOT EXISTS psychological_profile JSONB DEFAULT NULL,

  -- Sprint 4: Accumulated feedback memory across the 90-day cycle.
  --   Versioned struct with mandatory_angles, banned_angles,
  --   style_patterns, hook_style, tone_shifts, week_feedback map.
  --   Auto-injected into every Phase 2-3 Specificity Pack.
  --   Shape: FeedbackMemory (see types.ts)
  ADD COLUMN IF NOT EXISTS feedback_memory JSONB DEFAULT NULL;

-- ─── COMMENTS ─────────────────────────────────────────────────

COMMENT ON COLUMN public.strategies.checkpoint_feedback IS
  'Sprint 2: CheckpointFeedbackCollection — all five CP review objects '
  '(research_validation, positioning_approval, message_approval, '
  'content_batch_review, visual_direction). Written after each checkpoint submit.';

COMMENT ON COLUMN public.strategies.psychological_profile IS
  'Sprint 4: PsychologicalProfile from the Psychological Architecture agent. '
  'Fields: jtbd (functional/emotional/social), identity_transformation_map, '
  'the_villain, the_fear, moment_of_truth, decision_drivers, content_triggers.';

COMMENT ON COLUMN public.strategies.feedback_memory IS
  'Sprint 4: FeedbackMemory accumulator — versioned, deduplicating struct '
  'built from CP3 stars/flags (v1) and CP4 AI analysis (v2+). '
  'Auto-injected via buildFeedbackMemoryBlock() into all Specificity Packs.';

-- ─── VERIFICATION ─────────────────────────────────────────────
-- Run these SELECTs after the migration to confirm all columns exist.

/*
SELECT
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'strategies'
  AND column_name IN (
    'checkpoint_feedback',
    'psychological_profile',
    'feedback_memory'
  )
ORDER BY column_name;

-- Expected: 3 rows, all data_type = 'jsonb', is_nullable = 'YES', column_default = NULL

-- Quick sanity check — view all JSONB columns on strategies:
SELECT column_name, data_type
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'strategies'
  AND data_type = 'jsonb'
ORDER BY column_name;

-- Should include (at minimum):
--   brand_tone_options, campaign_objectives, checkpoint_feedback,
--   content_360_roadmap, daily_content_progress, execution_layer,
--   feedback_memory, final_plan, phase_1_outputs, phase_2_outputs,
--   phase_3_outputs, product_intelligence, psychological_profile,
--   scraped_website_data, selected_tone, user_input
*/

-- ─── END ──────────────────────────────────────────────────────
