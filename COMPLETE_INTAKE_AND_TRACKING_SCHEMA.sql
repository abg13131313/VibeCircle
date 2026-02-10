-- ============================================
-- COMPLETE INTAKE FORM & USER ACTION TRACKING SCHEMA
-- ============================================
-- This file documents the complete schema for intake form persistence
-- and user action tracking in the Strategic Marketing application.
--
-- NOTE: Most tables already exist! This file is for reference only.
-- Only run the optional tables at the end if you want enhanced tracking.
-- ============================================

-- ============================================
-- EXISTING TABLES (Already in your database)
-- ============================================

-- 1. STRATEGIES TABLE
-- This table already stores all intake form data and phase outputs
-- NO ACTION NEEDED - This table already exists and is working

/*
CREATE TABLE public.strategies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_id UUID REFERENCES public.brands(id) ON DELETE CASCADE NOT NULL,

  -- Strategy metadata
  strategy_name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'in_progress', 'completed', 'archived')),

  -- ✅ INTAKE FORM DATA (automatically saved when user completes form)
  user_input JSONB NOT NULL,

  -- ✅ PHASE OUTPUTS (automatically saved as each agent completes)
  phase_1_outputs JSONB,  -- Market research (5 agents)
  phase_2_outputs JSONB,  -- Positioning & Strategy (4 agents)
  phase_3_outputs JSONB,  -- Execution Planning (3 agents)

  -- ✅ FINAL OUTPUTS (automatically saved)
  final_plan JSONB,               -- Compiled strategy
  brand_tone_options JSONB,       -- Tone curator output
  selected_tone JSONB,            -- User's selected brand tone
  execution_layer JSONB,          -- Daily content, visual concepts
  daily_content_progress JSONB,   -- Day-by-day content tracking
  content_360_roadmap JSONB,      -- 360 content strategy

  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ,

  created_by UUID
);

CREATE INDEX idx_strategies_brand ON public.strategies(brand_id);
CREATE INDEX idx_strategies_status ON public.strategies(status);

-- Enable RLS
ALTER TABLE public.strategies ENABLE ROW LEVEL SECURITY;
*/

-- ============================================
-- HOW INTAKE FORM DATA IS STORED
-- ============================================

/*
When user completes the intake form, the data is stored in strategies.user_input as:

{
  "campaign_name": "Q1 2026 Brand Launch",
  "brand_name": "MyBrand",
  "brand_logo": "https://...",
  "product": {
    "name": "Product Name",
    "url": "https://website.com",
    "one_line_description": "We help X do Y..."
  },
  "business": {
    "industry": "B2B SaaS",
    "stage": "early_traction",
    "primary_goal": "leads",
    "goal_details": "Get 500 signups..."
  },
  "target_market": {
    "ideal_customer": "SaaS founders, 25-40...",
    "pain_point": "Marketing ROI is unclear...",
    "geography": ["United States", "Canada"],
    "company_size": "10-50 employees"
  },
  "competitive": {
    "known_competitors": ["Competitor A", "Competitor B"],
    "differentiation": "We're the only..."
  },
  "brand_identity": {
    "brand_values": ["Innovation", "Trust", "Speed"],
    "brand_promise": "We make X effortless...",
    "brand_story": "Why we started...",
    "tone_keywords": ["Friendly", "Direct", "Bold"],
    "visual_style_preference": "modern_minimal"
  },
  "brand_personality": {
    "communication_style": "founder_authentic",
    "content_creator": "founder",
    "available_time": "medium"
  },
  "current_state": {
    "active_channels": ["LinkedIn", "Twitter/X", "Blog"],
    "biggest_challenge": "Don't know what to post...",
    "current_audience_size": "1000-10000",
    "content_frequency": "few_per_week"
  },
  "monthly_budget": 2000
}
*/

-- ============================================
-- HOW PHASE PROGRESS IS TRACKED
-- ============================================

/*
Phase progress is tracked through JSONB fields in strategies table:

1. PHASE 1 (Market Research) - strategies.phase_1_outputs
   {
     "market_intel": {...},      // Market Intelligence Agent
     "competitor": {...},         // Competitor Analysis Agent
     "audience": {...},           // Audience Discovery Agent
     "channel": {...},            // Channel Intelligence Agent
     "trend": {...}              // Trend Detection Agent
   }

2. PHASE 2 (Strategy) - strategies.phase_2_outputs
   {
     "positioning": {...},        // Positioning Strategy Agent
     "messaging": {...},          // Messaging Architect Agent
     "narrative": {...},          // Narrative Designer Agent
     "campaign": {...}           // Campaign Planner Agent
   }

3. PHASE 3 (Execution) - strategies.phase_3_outputs
   {
     "content": {...},            // Content Strategy Agent
     "community": {...},          // Community Outreach Agent
     "performance": {...}        // Performance Framework Agent
   }

4. PHASE 4 (Compilation) - strategies.final_plan
   Contains the compiled strategic marketing plan

5. PHASE 5 (Execution Layer)
   - strategies.selected_tone: User's chosen brand tone
   - strategies.execution_layer.daily_content: Week 1 content calendar
   - strategies.content_360_roadmap: 360° content strategy
*/

-- ============================================
-- AGENT STATUS RESTORATION LOGIC
-- ============================================

/*
When a campaign is loaded, the app restores agent statuses based on:

1. If phase_1_outputs.market_intel exists → Market Intelligence agent status = 'completed'
2. If phase_1_outputs.competitor exists → Competitor Analysis agent status = 'completed'
3. If phase_1_outputs.audience exists → Audience Discovery agent status = 'completed'
4. If phase_1_outputs.channel exists → Channel Intelligence agent status = 'completed'
5. If phase_1_outputs.trend exists → Trend Detection agent status = 'completed'

Same logic applies for Phase 2 and Phase 3 agents.

This ensures that when users restart the app, they see:
✅ Green checkmarks for completed agents
✅ Correct phase progress
✅ Ability to continue where they left off
*/

-- ============================================
-- USEFUL QUERIES FOR DEBUGGING
-- ============================================

-- Check intake form persistence for a brand
-- USAGE: Replace 'YOUR_BRAND_ID' with actual brand UUID

/*
SELECT
  id,
  strategy_name,
  status,
  user_input->'campaign_name' as campaign_name,
  user_input->'brand_name' as brand_name,
  user_input->'business'->>'industry' as industry,
  jsonb_object_keys(phase_1_outputs) as phase1_completed_agents,
  created_at
FROM strategies
WHERE brand_id = 'YOUR_BRAND_ID'
ORDER BY created_at DESC;
*/

-- View complete intake form data for a campaign

/*
SELECT
  strategy_name,
  jsonb_pretty(user_input) as intake_form_data
FROM strategies
WHERE id = 'YOUR_CAMPAIGN_ID';
*/

-- Check which agents have completed for a campaign

/*
SELECT
  strategy_name,
  CASE
    WHEN phase_1_outputs IS NOT NULL THEN jsonb_object_keys(phase_1_outputs)
    ELSE 'No Phase 1 data'
  END as phase1_agents
FROM strategies
WHERE id = 'YOUR_CAMPAIGN_ID';
*/

-- See all campaigns with their completion status

/*
SELECT
  s.id,
  s.strategy_name,
  s.status,
  b.brand_name,
  s.user_input IS NOT NULL as has_intake,
  s.phase_1_outputs IS NOT NULL as phase1_done,
  s.phase_2_outputs IS NOT NULL as phase2_done,
  s.phase_3_outputs IS NOT NULL as phase3_done,
  s.final_plan IS NOT NULL as compiled,
  s.selected_tone IS NOT NULL as tone_selected,
  s.content_360_roadmap IS NOT NULL as has_roadmap,
  s.created_at,
  s.completed_at
FROM strategies s
JOIN brands b ON s.brand_id = b.id
ORDER BY s.created_at DESC
LIMIT 20;
*/

-- ============================================
-- OPTIONAL: ENHANCED USER ACTION TRACKING
-- ============================================
-- Only create these tables if you want detailed user action logging
-- They are NOT required for basic intake form persistence

-- User Action Log (tracks every significant user action)
CREATE TABLE IF NOT EXISTS public.user_actions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_id UUID REFERENCES public.brands(id) ON DELETE CASCADE,
  strategy_id UUID REFERENCES public.strategies(id) ON DELETE CASCADE,
  user_id UUID,

  -- Action details
  action_type TEXT NOT NULL,
    -- Possible values:
    -- 'intake_form_submitted'
    -- 'phase_1_started'
    -- 'phase_1_completed'
    -- 'phase_2_started'
    -- 'phase_2_completed'
    -- 'phase_3_started'
    -- 'phase_3_completed'
    -- 'tone_selected'
    -- 'content_generated'
    -- 'campaign_viewed'
    -- 'intake_form_viewed'

  action_data JSONB DEFAULT '{}'::jsonb,
    -- Stores action-specific data
    -- Example: {"agent_id": "market_intel", "success": true}

  -- Client info
  user_agent TEXT,
  ip_address TEXT,

  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_user_actions_strategy ON public.user_actions(strategy_id);
CREATE INDEX idx_user_actions_type ON public.user_actions(action_type);
CREATE INDEX idx_user_actions_created ON public.user_actions(created_at DESC);

-- Enable RLS
ALTER TABLE public.user_actions ENABLE ROW LEVEL SECURITY;

-- RLS Policy
CREATE POLICY "Allow anon user_actions read" ON public.user_actions
  FOR SELECT USING (true);

CREATE POLICY "Allow anon user_actions write" ON public.user_actions
  FOR ALL USING (true) WITH CHECK (true);

COMMENT ON TABLE public.user_actions IS 'Tracks all significant user actions for analytics and debugging';

-- ============================================

-- Session Resume Tracking (tracks when users resume campaigns)
CREATE TABLE IF NOT EXISTS public.session_resumes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  strategy_id UUID REFERENCES public.strategies(id) ON DELETE CASCADE,
  user_id UUID,

  -- Resume details
  resumed_from_phase TEXT,
    -- 'phase_1', 'phase_2', 'phase_3', 'checkpoint', 'command_center', etc.

  -- What was restored
  restored_data JSONB DEFAULT '{}'::jsonb,
    -- Example: {
    --   "agents_restored": ["market_intel", "competitor", "audience"],
    --   "phases_completed": ["phase_1"],
    --   "last_completed_agent": "trend_detection"
    -- }

  -- Timestamps
  resumed_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_session_resumes_strategy ON public.session_resumes(strategy_id);
CREATE INDEX idx_session_resumes_resumed_at ON public.session_resumes(resumed_at DESC);

-- Enable RLS
ALTER TABLE public.session_resumes ENABLE ROW LEVEL SECURITY;

-- RLS Policy
CREATE POLICY "Allow anon session_resumes read" ON public.session_resumes
  FOR SELECT USING (true);

CREATE POLICY "Allow anon session_resumes write" ON public.session_resumes
  FOR ALL USING (true) WITH CHECK (true);

COMMENT ON TABLE public.session_resumes IS 'Tracks when users resume existing campaigns';

-- ============================================
-- EXAMPLE: How to log user actions (Optional)
-- ============================================

/*
-- Log when user submits intake form
INSERT INTO public.user_actions (brand_id, strategy_id, action_type, action_data)
VALUES (
  'brand-uuid',
  'strategy-uuid',
  'intake_form_submitted',
  jsonb_build_object(
    'campaign_name', 'Q1 2026 Launch',
    'industry', 'B2B SaaS',
    'fields_filled', 12
  )
);

-- Log when Phase 1 completes
INSERT INTO public.user_actions (brand_id, strategy_id, action_type, action_data)
VALUES (
  'brand-uuid',
  'strategy-uuid',
  'phase_1_completed',
  jsonb_build_object(
    'agents_completed', ARRAY['market_intel', 'competitor', 'audience', 'channel', 'trend'],
    'duration_seconds', 180
  )
);

-- Log when user resumes a campaign
INSERT INTO public.session_resumes (strategy_id, resumed_from_phase, restored_data)
VALUES (
  'strategy-uuid',
  'phase_2',
  jsonb_build_object(
    'agents_restored', ARRAY['market_intel', 'competitor', 'audience', 'channel', 'trend', 'positioning'],
    'phases_completed', ARRAY['phase_1'],
    'intake_form_restored', true
  )
);
*/

-- ============================================
-- VERIFICATION SCRIPT
-- ============================================
-- Run this to verify your setup is working

/*
-- 1. Verify strategies table exists and has required fields
SELECT
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'strategies'
  AND column_name IN ('user_input', 'phase_1_outputs', 'phase_2_outputs', 'phase_3_outputs', 'final_plan', 'selected_tone')
ORDER BY column_name;

-- Expected result: All 6 columns should exist with data_type = 'jsonb'

-- 2. Test intake form data retrieval
SELECT
  id,
  strategy_name,
  user_input->'campaign_name' as has_campaign_name,
  user_input->'product' as has_product_info,
  user_input->'business' as has_business_info
FROM strategies
LIMIT 1;

-- 3. Check RLS policies
SELECT
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename = 'strategies';

-- Should show policies like "Allow anon strategies read/write"
*/

-- ============================================
-- SUMMARY
-- ============================================

/*
✅ INTAKE FORM PERSISTENCE:
   - Automatically saved to strategies.user_input (JSONB)
   - Restored when loading campaign
   - Viewable via "📋 View Intake Form" button

✅ AGENT STATUS TRACKING:
   - Tracked via phase_X_outputs (JSONB)
   - Each agent's output stored with unique key
   - Statuses restored on campaign load

✅ PHASE PROGRESS TRACKING:
   - Phase 1: phase_1_outputs has 5 agent results
   - Phase 2: phase_2_outputs has 4 agent results
   - Phase 3: phase_3_outputs has 3 agent results
   - Final: final_plan, selected_tone, execution_layer

✅ RATE LIMITING PREVENTION:
   - Sequential execution (no parallel agents)
   - 5-second delays between agents
   - Exponential backoff on 429 errors
   - Automatic retries (up to 5 attempts)

✅ STATE RESTORATION:
   - Full state loaded from database
   - Agent statuses restored
   - Intake form accessible
   - Phase progress preserved

NO ADDITIONAL SCHEMAS REQUIRED!
Everything uses existing strategies table.
Optional tables above are only for enhanced analytics.
*/

-- ============================================
-- END OF SCHEMA
-- ============================================
