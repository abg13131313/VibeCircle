-- ============================================================
-- SPRINT 0 MIGRATION
-- Run this in your Supabase SQL editor (Dashboard → SQL Editor)
-- ============================================================
-- This migration adds:
--   1. Two new columns to `strategies` for Sprint 0 data persistence
--   2. Five new columns to `website_scraping_data` for the
--      upgraded 4-layer scraper output (ScoredField format)
-- ============================================================

-- ─── 1. STRATEGIES TABLE ────────────────────────────────────
-- Add the two Sprint 0 fields that are currently stored only
-- in memory (SharedState) but never written to the DB.

ALTER TABLE public.strategies
  ADD COLUMN IF NOT EXISTS scraped_website_data JSONB,
  ADD COLUMN IF NOT EXISTS product_intelligence  JSONB;

COMMENT ON COLUMN public.strategies.scraped_website_data IS
  'Sprint 0: Full ScrapedWebsiteData object (ScoredField<T> format from 4-layer scraper)';
COMMENT ON COLUMN public.strategies.product_intelligence IS
  'Sprint 0: ProductIntelligenceData dossier synthesised by Phase 0 agent';

-- ─── 2. WEBSITE_SCRAPING_DATA TABLE ─────────────────────────
-- The legacy table only stored the old flat-field format.
-- Add columns for the Sprint 0 upgraded scraper output.

ALTER TABLE public.website_scraping_data
  ADD COLUMN IF NOT EXISTS scrape_method           TEXT
    CHECK (scrape_method IN ('direct','readability','metadata_only','failed')),
  ADD COLUMN IF NOT EXISTS requires_manual_input   BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS manual_paste            TEXT,
  ADD COLUMN IF NOT EXISTS scrape_layers_attempted TEXT[],
  ADD COLUMN IF NOT EXISTS scored_fields           JSONB DEFAULT '{}'::jsonb;

COMMENT ON COLUMN public.website_scraping_data.scrape_method IS
  'Which of the 4 scrape layers ultimately succeeded';
COMMENT ON COLUMN public.website_scraping_data.requires_manual_input IS
  'True when scraping failed and user needs to paste homepage copy manually';
COMMENT ON COLUMN public.website_scraping_data.manual_paste IS
  'Homepage copy pasted manually by user when scraping failed';
COMMENT ON COLUMN public.website_scraping_data.scrape_layers_attempted IS
  'Array of layer names attempted before a result was found';
COMMENT ON COLUMN public.website_scraping_data.scored_fields IS
  'Sprint 0 ScoredField<T> outputs: product_name, tagline, headline, key_features, '
  'pricing_model, target_customer_language, value_propositions, social_proof, '
  'brand_voice, social_media_handles, blog_topics, ctas — each with a confidence score';

-- ─── VERIFICATION ────────────────────────────────────────────
-- Run these SELECTs after the migration to confirm the columns
-- were added correctly.

/*
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'strategies'
  AND column_name IN ('scraped_website_data', 'product_intelligence')
ORDER BY column_name;

-- Expected: 2 rows, both data_type = 'jsonb', is_nullable = 'YES'

SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'website_scraping_data'
  AND column_name IN (
    'scrape_method', 'requires_manual_input',
    'manual_paste', 'scrape_layers_attempted', 'scored_fields'
  )
ORDER BY column_name;

-- Expected: 5 rows with the correct types
*/

-- ─── END ─────────────────────────────────────────────────────
