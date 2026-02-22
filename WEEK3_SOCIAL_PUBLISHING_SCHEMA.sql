-- ============================================================
-- WEEK 3: Social Publishing Schema
-- Run this in your Supabase SQL editor (Dashboard → SQL Editor)
-- ============================================================
--
-- Creates the tables required for the social media auto-posting feature:
--   1. social_accounts     — OAuth tokens per brand per platform
--   2. publishing_history  — Every publish attempt with result
--   3. engagement_metrics  — Likes, shares, impressions per post
--
-- Also adds the Week 3 columns to generated_content that track
-- publishing state (social_account_id, published_post_id, etc.)
--
-- Safe to run multiple times — uses CREATE TABLE IF NOT EXISTS
-- and ADD COLUMN IF NOT EXISTS throughout.
-- ============================================================


-- ------------------------------------------------------------
-- 1. social_accounts
-- ------------------------------------------------------------
-- Stores OAuth access tokens for each connected social platform.
-- One row per (brand × platform) connection.

CREATE TABLE IF NOT EXISTS public.social_accounts (
  id                UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_id          UUID        NOT NULL REFERENCES public.brands(id) ON DELETE CASCADE,
  platform          TEXT        NOT NULL CHECK (platform IN ('instagram', 'linkedin', 'twitter', 'youtube', 'facebook')),
  account_name      TEXT        NOT NULL,
  account_id        TEXT        NOT NULL,
  access_token      TEXT        NOT NULL,
  refresh_token     TEXT,
  token_expires_at  TIMESTAMPTZ,
  scope             TEXT[]      NOT NULL DEFAULT '{}',
  profile_data      JSONB       NOT NULL DEFAULT '{}',
  is_active         BOOLEAN     NOT NULL DEFAULT true,
  connected_at      TIMESTAMPTZ DEFAULT NOW(),
  created_at        TIMESTAMPTZ DEFAULT NOW(),
  updated_at        TIMESTAMPTZ DEFAULT NOW()
);

-- One active account per brand-platform combination
CREATE UNIQUE INDEX IF NOT EXISTS idx_social_accounts_brand_platform
  ON public.social_accounts (brand_id, platform)
  WHERE is_active = true;

CREATE INDEX IF NOT EXISTS idx_social_accounts_brand
  ON public.social_accounts (brand_id);

-- Enable RLS
ALTER TABLE public.social_accounts ENABLE ROW LEVEL SECURITY;

-- Users can only see accounts belonging to their own brands
CREATE POLICY IF NOT EXISTS "social_accounts_owner_access"
  ON public.social_accounts
  USING (
    brand_id IN (
      SELECT id FROM public.brands WHERE owner_id = auth.uid()
    )
  );

COMMENT ON TABLE public.social_accounts IS
  'Week 3: OAuth-connected social media accounts. One row per brand × platform.';


-- ------------------------------------------------------------
-- 2. publishing_history
-- ------------------------------------------------------------
-- Audit log of every publish attempt. Created when publishing starts,
-- updated when the platform API responds.

CREATE TABLE IF NOT EXISTS public.publishing_history (
  id                  UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  content_id          UUID        NOT NULL REFERENCES public.generated_content(id) ON DELETE CASCADE,
  social_account_id   UUID        NOT NULL REFERENCES public.social_accounts(id) ON DELETE CASCADE,
  status              TEXT        NOT NULL DEFAULT 'publishing'
                                  CHECK (status IN ('publishing', 'published', 'failed', 'scheduled')),
  scheduled_for       TIMESTAMPTZ,
  published_at        TIMESTAMPTZ,
  platform_post_id    TEXT,
  platform_url        TEXT,
  platform_response   JSONB,
  error_message       TEXT,
  created_at          TIMESTAMPTZ DEFAULT NOW(),
  updated_at          TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_publishing_history_content
  ON public.publishing_history (content_id);

CREATE INDEX IF NOT EXISTS idx_publishing_history_account
  ON public.publishing_history (social_account_id);

CREATE INDEX IF NOT EXISTS idx_publishing_history_status
  ON public.publishing_history (status);

ALTER TABLE public.publishing_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY IF NOT EXISTS "publishing_history_owner_access"
  ON public.publishing_history
  USING (
    social_account_id IN (
      SELECT sa.id FROM public.social_accounts sa
      JOIN public.brands b ON b.id = sa.brand_id
      WHERE b.owner_id = auth.uid()
    )
  );

COMMENT ON TABLE public.publishing_history IS
  'Week 3: Audit log of every social media publish attempt with platform response.';


-- ------------------------------------------------------------
-- 3. engagement_metrics
-- ------------------------------------------------------------
-- Stores fetched engagement data per post per social account.
-- Upserted on conflict (content_id, social_account_id) — fetched
-- periodically by the analytics service.

CREATE TABLE IF NOT EXISTS public.engagement_metrics (
  id                  UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  content_id          UUID        NOT NULL REFERENCES public.generated_content(id) ON DELETE CASCADE,
  social_account_id   UUID        NOT NULL REFERENCES public.social_accounts(id) ON DELETE CASCADE,
  impressions         INTEGER     NOT NULL DEFAULT 0,
  reach               INTEGER     NOT NULL DEFAULT 0,
  likes               INTEGER     NOT NULL DEFAULT 0,
  comments            INTEGER     NOT NULL DEFAULT 0,
  shares              INTEGER     NOT NULL DEFAULT 0,
  saves               INTEGER     NOT NULL DEFAULT 0,
  clicks              INTEGER     NOT NULL DEFAULT 0,
  video_views         INTEGER,
  video_watch_time    INTEGER,
  platform_metrics    JSONB,
  fetched_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (content_id, social_account_id)
);

CREATE INDEX IF NOT EXISTS idx_engagement_content
  ON public.engagement_metrics (content_id);

CREATE INDEX IF NOT EXISTS idx_engagement_account
  ON public.engagement_metrics (social_account_id);

ALTER TABLE public.engagement_metrics ENABLE ROW LEVEL SECURITY;

CREATE POLICY IF NOT EXISTS "engagement_metrics_owner_access"
  ON public.engagement_metrics
  USING (
    social_account_id IN (
      SELECT sa.id FROM public.social_accounts sa
      JOIN public.brands b ON b.id = sa.brand_id
      WHERE b.owner_id = auth.uid()
    )
  );

COMMENT ON TABLE public.engagement_metrics IS
  'Week 3: Per-post engagement data fetched from social platform APIs.';


-- ------------------------------------------------------------
-- 4. Add Week 3 publishing columns to generated_content
-- ------------------------------------------------------------
-- These columns track the publishing state of each content piece.
-- They are written by socialPublisher.ts → updateGeneratedContent().

ALTER TABLE public.generated_content
  ADD COLUMN IF NOT EXISTS social_account_id       UUID        REFERENCES public.social_accounts(id),
  ADD COLUMN IF NOT EXISTS published_post_id        TEXT,
  ADD COLUMN IF NOT EXISTS publish_error            TEXT,
  ADD COLUMN IF NOT EXISTS last_publish_attempt_at  TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_generated_content_social_account
  ON public.generated_content (social_account_id)
  WHERE social_account_id IS NOT NULL;

COMMENT ON COLUMN public.generated_content.social_account_id IS
  'Week 3: The social account this content was (or will be) published to.';

COMMENT ON COLUMN public.generated_content.published_post_id IS
  'Week 3: Platform-returned post ID after successful publish.';

COMMENT ON COLUMN public.generated_content.publish_error IS
  'Week 3: Last error message from a failed publish attempt.';

COMMENT ON COLUMN public.generated_content.last_publish_attempt_at IS
  'Week 3: Timestamp of the most recent publish attempt.';


-- ------------------------------------------------------------
-- 5. Updated_at trigger for social_accounts and publishing_history
-- ------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_social_accounts_updated_at ON public.social_accounts;
CREATE TRIGGER update_social_accounts_updated_at
  BEFORE UPDATE ON public.social_accounts
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_publishing_history_updated_at ON public.publishing_history;
CREATE TRIGGER update_publishing_history_updated_at
  BEFORE UPDATE ON public.publishing_history
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


-- ------------------------------------------------------------
-- Verification
-- ------------------------------------------------------------

SELECT table_name, (
  SELECT COUNT(*) FROM information_schema.columns c
  WHERE c.table_schema = 'public' AND c.table_name = t.table_name
) AS column_count
FROM information_schema.tables t
WHERE table_schema = 'public'
  AND table_name IN ('social_accounts', 'publishing_history', 'engagement_metrics')
ORDER BY table_name;
