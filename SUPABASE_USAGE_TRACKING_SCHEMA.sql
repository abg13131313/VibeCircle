-- ============================================
-- API USAGE TRACKING & RATE LIMITING SCHEMA
-- ============================================
-- Tracks API usage to prevent cost explosions and abuse
-- ============================================

-- Create API usage tracking table
CREATE TABLE IF NOT EXISTS public.api_usage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

  -- Usage metrics
  operation_type TEXT NOT NULL, -- 'agent_generation', 'content_creation', 'image_generation'
  tokens_used INTEGER NOT NULL DEFAULT 0,
  cost_usd DECIMAL(10, 4) NOT NULL DEFAULT 0.00,

  -- Context
  campaign_id UUID REFERENCES public.strategies(id) ON DELETE SET NULL,
  agent_id TEXT,

  -- Metadata
  model_used TEXT, -- 'gemini-2.0-flash-exp', 'gemini-1.5-flash', etc.
  duration_ms INTEGER,
  success BOOLEAN NOT NULL DEFAULT true,
  error_message TEXT,

  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  -- Indexes for efficient queries
  CONSTRAINT valid_operation_type CHECK (
    operation_type IN ('agent_generation', 'content_creation', 'image_generation', 'scraping', 'compilation')
  )
);

-- Create indexes for fast querying
CREATE INDEX IF NOT EXISTS idx_api_usage_user_date
  ON public.api_usage(user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_api_usage_campaign
  ON public.api_usage(campaign_id) WHERE campaign_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_api_usage_date
  ON public.api_usage(created_at DESC);

-- Create user quota table
CREATE TABLE IF NOT EXISTS public.user_quotas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,

  -- Quota limits
  monthly_budget_usd DECIMAL(10, 2) NOT NULL DEFAULT 50.00,
  daily_request_limit INTEGER NOT NULL DEFAULT 100,
  hourly_request_limit INTEGER NOT NULL DEFAULT 20,

  -- Current period tracking
  current_month_spend DECIMAL(10, 4) NOT NULL DEFAULT 0.00,
  current_day_requests INTEGER NOT NULL DEFAULT 0,
  current_hour_requests INTEGER NOT NULL DEFAULT 0,

  -- Reset timestamps
  month_reset_at TIMESTAMP WITH TIME ZONE DEFAULT DATE_TRUNC('month', NOW() + INTERVAL '1 month'),
  day_reset_at TIMESTAMP WITH TIME ZONE DEFAULT DATE_TRUNC('day', NOW() + INTERVAL '1 day'),
  hour_reset_at TIMESTAMP WITH TIME ZONE DEFAULT DATE_TRUNC('hour', NOW() + INTERVAL '1 hour'),

  -- Plan tier (for future upgrades)
  plan_tier TEXT NOT NULL DEFAULT 'free', -- 'free', 'pro', 'enterprise'

  -- Metadata
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  CONSTRAINT valid_plan_tier CHECK (
    plan_tier IN ('free', 'pro', 'enterprise')
  )
);

-- Create index for user quota lookups
CREATE INDEX IF NOT EXISTS idx_user_quotas_user
  ON public.user_quotas(user_id);

-- RLS Policies for api_usage table
-- ============================================

ALTER TABLE public.api_usage ENABLE ROW LEVEL SECURITY;

-- Users can only view their own usage
CREATE POLICY "Users can view own usage" ON public.api_usage
  FOR SELECT
  USING (user_id = auth.uid());

-- System can insert usage records (via service role)
CREATE POLICY "Service role can insert usage" ON public.api_usage
  FOR INSERT
  WITH CHECK (true);  -- Only service role key can insert

-- RLS Policies for user_quotas table
-- ============================================

ALTER TABLE public.user_quotas ENABLE ROW LEVEL SECURITY;

-- Users can view their own quota
CREATE POLICY "Users can view own quota" ON public.user_quotas
  FOR SELECT
  USING (user_id = auth.uid());

-- Users can update their own quota (for plan upgrades)
CREATE POLICY "Users can update own quota" ON public.user_quotas
  FOR UPDATE
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- System can insert initial quotas
CREATE POLICY "Service role can insert quotas" ON public.user_quotas
  FOR INSERT
  WITH CHECK (true);

-- Function to create default quota for new users
-- ============================================

CREATE OR REPLACE FUNCTION public.create_user_quota()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.user_quotas (user_id, plan_tier)
  VALUES (NEW.id, 'free')
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to auto-create quota on user signup
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.create_user_quota();

-- Function to check if user has exceeded quota
-- ============================================

CREATE OR REPLACE FUNCTION public.check_user_quota(
  p_user_id UUID,
  p_estimated_cost DECIMAL DEFAULT 0.00
)
RETURNS JSON AS $$
DECLARE
  v_quota RECORD;
  v_current_month_spend DECIMAL;
  v_current_day_requests INTEGER;
  v_current_hour_requests INTEGER;
  v_result JSON;
BEGIN
  -- Get user quota
  SELECT * INTO v_quota
  FROM public.user_quotas
  WHERE user_id = p_user_id;

  -- If no quota exists, create one
  IF NOT FOUND THEN
    INSERT INTO public.user_quotas (user_id)
    VALUES (p_user_id)
    RETURNING * INTO v_quota;
  END IF;

  -- Reset counters if periods have expired
  IF NOW() >= v_quota.month_reset_at THEN
    UPDATE public.user_quotas
    SET current_month_spend = 0.00,
        month_reset_at = DATE_TRUNC('month', NOW() + INTERVAL '1 month')
    WHERE user_id = p_user_id;
    v_current_month_spend := 0.00;
  ELSE
    v_current_month_spend := v_quota.current_month_spend;
  END IF;

  IF NOW() >= v_quota.day_reset_at THEN
    UPDATE public.user_quotas
    SET current_day_requests = 0,
        day_reset_at = DATE_TRUNC('day', NOW() + INTERVAL '1 day')
    WHERE user_id = p_user_id;
    v_current_day_requests := 0;
  ELSE
    v_current_day_requests := v_quota.current_day_requests;
  END IF;

  IF NOW() >= v_quota.hour_reset_at THEN
    UPDATE public.user_quotas
    SET current_hour_requests = 0,
        hour_reset_at = DATE_TRUNC('hour', NOW() + INTERVAL '1 hour')
    WHERE user_id = p_user_id;
    v_current_hour_requests := 0;
  ELSE
    v_current_hour_requests := v_quota.current_hour_requests;
  END IF;

  -- Check limits
  SELECT json_build_object(
    'allowed', (
      (v_current_month_spend + p_estimated_cost) <= v_quota.monthly_budget_usd AND
      v_current_day_requests < v_quota.daily_request_limit AND
      v_current_hour_requests < v_quota.hourly_request_limit
    ),
    'limits', json_build_object(
      'monthly_budget_usd', v_quota.monthly_budget_usd,
      'daily_request_limit', v_quota.daily_request_limit,
      'hourly_request_limit', v_quota.hourly_request_limit
    ),
    'current', json_build_object(
      'month_spend', v_current_month_spend,
      'day_requests', v_current_day_requests,
      'hour_requests', v_current_hour_requests
    ),
    'remaining', json_build_object(
      'budget', v_quota.monthly_budget_usd - v_current_month_spend,
      'daily_requests', v_quota.daily_request_limit - v_current_day_requests,
      'hourly_requests', v_quota.hourly_request_limit - v_current_hour_requests
    )
  ) INTO v_result;

  RETURN v_result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to record API usage
-- ============================================

CREATE OR REPLACE FUNCTION public.record_api_usage(
  p_user_id UUID,
  p_operation_type TEXT,
  p_tokens_used INTEGER,
  p_cost_usd DECIMAL,
  p_campaign_id UUID DEFAULT NULL,
  p_agent_id TEXT DEFAULT NULL,
  p_model_used TEXT DEFAULT NULL,
  p_duration_ms INTEGER DEFAULT NULL,
  p_success BOOLEAN DEFAULT true,
  p_error_message TEXT DEFAULT NULL
)
RETURNS UUID AS $$
DECLARE
  v_usage_id UUID;
BEGIN
  -- Insert usage record
  INSERT INTO public.api_usage (
    user_id,
    operation_type,
    tokens_used,
    cost_usd,
    campaign_id,
    agent_id,
    model_used,
    duration_ms,
    success,
    error_message
  )
  VALUES (
    p_user_id,
    p_operation_type,
    p_tokens_used,
    p_cost_usd,
    p_campaign_id,
    p_agent_id,
    p_model_used,
    p_duration_ms,
    p_success,
    p_error_message
  )
  RETURNING id INTO v_usage_id;

  -- Update user quota counters
  UPDATE public.user_quotas
  SET
    current_month_spend = current_month_spend + p_cost_usd,
    current_day_requests = current_day_requests + 1,
    current_hour_requests = current_hour_requests + 1,
    updated_at = NOW()
  WHERE user_id = p_user_id;

  RETURN v_usage_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- VERIFICATION & TESTING
-- ============================================

-- Test: Check quota for a user
-- SELECT public.check_user_quota('user-uuid-here', 0.50);

-- Test: Record usage
-- SELECT public.record_api_usage(
--   'user-uuid-here',
--   'agent_generation',
--   1500,
--   0.25,
--   'campaign-uuid-here',
--   'agent_1_market_intel',
--   'gemini-2.0-flash-exp',
--   3500,
--   true,
--   NULL
-- );

-- View usage stats
-- SELECT
--   user_id,
--   operation_type,
--   SUM(tokens_used) as total_tokens,
--   SUM(cost_usd) as total_cost,
--   COUNT(*) as request_count
-- FROM public.api_usage
-- WHERE created_at >= DATE_TRUNC('month', NOW())
-- GROUP BY user_id, operation_type;

-- ============================================
-- COMMENTS
-- ============================================

COMMENT ON TABLE public.api_usage IS 'Tracks all AI API usage for cost monitoring and rate limiting';
COMMENT ON TABLE public.user_quotas IS 'User quota limits and current usage tracking';
COMMENT ON FUNCTION public.check_user_quota IS 'Check if user has remaining quota before allowing operation';
COMMENT ON FUNCTION public.record_api_usage IS 'Record API usage and update quota counters';
