-- ============================================
-- STRATEGIC CAMPAIGN MANAGEMENT SCHEMA
-- ============================================
-- This extends the existing schema to support:
-- 1. Named strategies (campaigns) with phases
-- 2. Week-by-week execution tracking
-- 3. Phase transitions with feedback
-- 4. Mid-campaign adjustments
-- ============================================

-- ============================================
-- 1. UPDATE STRATEGIES TABLE
-- ============================================
-- Add campaign-specific fields to existing strategies table

ALTER TABLE public.strategies 
  ADD COLUMN IF NOT EXISTS campaign_description TEXT,
  ADD COLUMN IF NOT EXISTS campaign_objectives JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS start_date DATE,
  ADD COLUMN IF NOT EXISTS end_date DATE,
  ADD COLUMN IF NOT EXISTS current_phase TEXT DEFAULT 'planning' 
    CHECK (current_phase IN ('planning', 'execution', 'review', 'paused', 'completed')),
  ADD COLUMN IF NOT EXISTS current_week INTEGER DEFAULT 1,
  ADD COLUMN IF NOT EXISTS total_weeks INTEGER DEFAULT 4;

COMMENT ON COLUMN public.strategies.campaign_description IS 'Human-readable description of the campaign goals';
COMMENT ON COLUMN public.strategies.campaign_objectives IS 'Array of specific objectives [{objective, kpi, target}]';
COMMENT ON COLUMN public.strategies.current_phase IS 'Current execution phase of the campaign';
COMMENT ON COLUMN public.strategies.current_week IS 'Current week number (1-based)';

-- ============================================
-- 2. CREATE CAMPAIGN_PHASES TABLE
-- ============================================
-- Tracks weekly phases within each strategy

-- Drop existing table if re-running migration
DROP TABLE IF EXISTS public.phase_feedback CASCADE;
DROP TABLE IF EXISTS public.campaign_adjustments CASCADE;
DROP TABLE IF EXISTS public.campaign_phases CASCADE;

CREATE TABLE IF NOT EXISTS public.campaign_phases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  strategy_id UUID REFERENCES public.strategies(id) ON DELETE CASCADE NOT NULL,
  
  -- Phase info
  phase_number INTEGER NOT NULL, -- Week number (1, 2, 3, 4...)
  phase_name TEXT NOT NULL, -- e.g., "Brand Awareness Week", "Engagement Push"
  phase_description TEXT,
  
  -- Timeline
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  
  -- Strategic focus for this phase
  strategic_focus JSONB NOT NULL DEFAULT '{}'::jsonb, -- {theme, goals, tactics, kpis}
  
  -- Status
  status TEXT NOT NULL DEFAULT 'pending' 
    CHECK (status IN ('pending', 'active', 'completed', 'adjusted')),
  
  -- Content plan for this phase
  content_plan JSONB DEFAULT '[]'::jsonb, -- Array of planned content [{channel, topic, goal}]
  
  -- Execution tracking
  content_generated INTEGER DEFAULT 0,
  content_published INTEGER DEFAULT 0,
  
  -- Performance data
  metrics JSONB DEFAULT '{}'::jsonb, -- {impressions, engagement, conversions, etc}
  
  -- Timestamps
  activated_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Constraints
  UNIQUE(strategy_id, phase_number)
);

CREATE INDEX idx_campaign_phases_strategy ON public.campaign_phases(strategy_id);
CREATE INDEX idx_campaign_phases_status ON public.campaign_phases(status);
CREATE INDEX idx_campaign_phases_dates ON public.campaign_phases(start_date, end_date);

COMMENT ON TABLE public.campaign_phases IS 'Week-by-week phases within each marketing campaign';

-- ============================================
-- 3. CREATE PHASE_FEEDBACK TABLE
-- ============================================
-- Captures feedback between phases for strategic adjustment

CREATE TABLE IF NOT EXISTS public.phase_feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phase_id UUID REFERENCES public.campaign_phases(id) ON DELETE CASCADE NOT NULL,
  strategy_id UUID REFERENCES public.strategies(id) ON DELETE CASCADE NOT NULL,
  
  -- Feedback type
  feedback_type TEXT NOT NULL 
    CHECK (feedback_type IN ('weekly_review', 'mid_phase_adjustment', 'performance_alert', 'manual_input')),
  
  -- Feedback content
  title TEXT NOT NULL,
  description TEXT,
  feedback_data JSONB NOT NULL, -- {insights, recommendations, adjustments}
  
  -- Actions taken
  actions_required JSONB DEFAULT '[]'::jsonb, -- [{action, priority, status}]
  adjustments_made JSONB DEFAULT '{}'::jsonb, -- What changed based on feedback
  
  -- Impact
  impact_level TEXT CHECK (impact_level IN ('low', 'medium', 'high', 'critical')),
  
  -- Status
  status TEXT DEFAULT 'pending' 
    CHECK (status IN ('pending', 'reviewed', 'actioned', 'dismissed')),
  
  -- Metadata
  created_by UUID,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  reviewed_at TIMESTAMPTZ,
  actioned_at TIMESTAMPTZ
);

CREATE INDEX idx_phase_feedback_phase ON public.phase_feedback(phase_id);
CREATE INDEX idx_phase_feedback_strategy ON public.phase_feedback(strategy_id);
CREATE INDEX idx_phase_feedback_status ON public.phase_feedback(status);

COMMENT ON TABLE public.phase_feedback IS 'Feedback loops for strategic adjustments during campaign execution';

-- ============================================
-- 4. UPDATE GENERATED_CONTENT TABLE
-- ============================================
-- Link content to specific campaign phases

ALTER TABLE public.generated_content 
  ADD COLUMN IF NOT EXISTS phase_id UUID REFERENCES public.campaign_phases(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS week_number INTEGER,
  ADD COLUMN IF NOT EXISTS strategic_alignment JSONB DEFAULT '{}'::jsonb; -- How this content aligns with phase goals

CREATE INDEX IF NOT EXISTS idx_content_phase ON public.generated_content(phase_id);
CREATE INDEX IF NOT EXISTS idx_content_week ON public.generated_content(week_number);

COMMENT ON COLUMN public.generated_content.phase_id IS 'Links content to specific campaign phase/week';
COMMENT ON COLUMN public.generated_content.strategic_alignment IS '{theme, objective, expected_outcome}';

-- ============================================
-- 5. CREATE CAMPAIGN_ADJUSTMENTS TABLE
-- ============================================
-- Tracks mid-campaign changes and their rationale

CREATE TABLE IF NOT EXISTS public.campaign_adjustments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  strategy_id UUID REFERENCES public.strategies(id) ON DELETE CASCADE NOT NULL,
  phase_id UUID REFERENCES public.campaign_phases(id) ON DELETE CASCADE,
  feedback_id UUID REFERENCES public.phase_feedback(id) ON DELETE SET NULL,
  
  -- Adjustment details
  adjustment_type TEXT NOT NULL 
    CHECK (adjustment_type IN ('content_pivot', 'timeline_shift', 'goal_update', 'resource_reallocation', 'tactical_change')),
  
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  rationale TEXT, -- Why this adjustment was made
  
  -- What changed
  before_state JSONB, -- State before adjustment
  after_state JSONB,  -- State after adjustment
  
  -- Impact assessment
  estimated_impact TEXT CHECK (estimated_impact IN ('minor', 'moderate', 'significant', 'major')),
  actual_impact JSONB, -- Measured after adjustment
  
  -- Approval workflow
  status TEXT DEFAULT 'pending' 
    CHECK (status IN ('pending', 'approved', 'rejected', 'implemented')),
  
  -- Metadata
  requested_by UUID,
  approved_by UUID,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  implemented_at TIMESTAMPTZ
);

CREATE INDEX idx_adjustments_strategy ON public.campaign_adjustments(strategy_id);
CREATE INDEX idx_adjustments_phase ON public.campaign_adjustments(phase_id);
CREATE INDEX idx_adjustments_status ON public.campaign_adjustments(status);

COMMENT ON TABLE public.campaign_adjustments IS 'Tracks strategic adjustments made during campaign execution';

-- ============================================
-- 6. ENABLE RLS ON NEW TABLES
-- ============================================

ALTER TABLE public.campaign_phases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.phase_feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaign_adjustments ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if re-running migration
DROP POLICY IF EXISTS "Users can view brand campaign phases" ON public.campaign_phases;
DROP POLICY IF EXISTS "Allow anon phase read" ON public.campaign_phases;
DROP POLICY IF EXISTS "Allow anon phase write" ON public.campaign_phases;

DROP POLICY IF EXISTS "Users can view feedback" ON public.phase_feedback;
DROP POLICY IF EXISTS "Allow anon feedback read" ON public.phase_feedback;
DROP POLICY IF EXISTS "Allow anon feedback write" ON public.phase_feedback;

DROP POLICY IF EXISTS "Users can view adjustments" ON public.campaign_adjustments;
DROP POLICY IF EXISTS "Allow anon adjustments read" ON public.campaign_adjustments;
DROP POLICY IF EXISTS "Allow anon adjustments write" ON public.campaign_adjustments;

-- RLS Policies for campaign_phases
CREATE POLICY "Users can view brand campaign phases" ON public.campaign_phases
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.strategies s
      INNER JOIN public.brands b ON s.brand_id = b.id
      WHERE s.id = campaign_phases.strategy_id
    )
  );

CREATE POLICY "Allow anon phase read" ON public.campaign_phases
  FOR SELECT USING (true);

CREATE POLICY "Allow anon phase write" ON public.campaign_phases
  FOR ALL USING (true) WITH CHECK (true);

-- RLS Policies for phase_feedback
CREATE POLICY "Users can view feedback" ON public.phase_feedback
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.strategies s
      INNER JOIN public.brands b ON s.brand_id = b.id
      WHERE s.id = phase_feedback.strategy_id
    )
  );

CREATE POLICY "Allow anon feedback read" ON public.phase_feedback
  FOR SELECT USING (true);

CREATE POLICY "Allow anon feedback write" ON public.phase_feedback
  FOR ALL USING (true) WITH CHECK (true);

-- RLS Policies for campaign_adjustments
CREATE POLICY "Users can view adjustments" ON public.campaign_adjustments
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.strategies s
      INNER JOIN public.brands b ON s.brand_id = b.id
      WHERE s.id = campaign_adjustments.strategy_id
    )
  );

CREATE POLICY "Allow anon adjustments read" ON public.campaign_adjustments
  FOR SELECT USING (true);

CREATE POLICY "Allow anon adjustments write" ON public.campaign_adjustments
  FOR ALL USING (true) WITH CHECK (true);

-- ============================================
-- 7. HELPER FUNCTIONS
-- ============================================

-- Drop existing function if re-running migration
DROP FUNCTION IF EXISTS advance_campaign_phase(UUID);

-- Function to auto-advance to next phase
CREATE OR REPLACE FUNCTION advance_campaign_phase(p_strategy_id UUID)
RETURNS JSONB AS $$
DECLARE
  current_phase_num INTEGER;
  next_phase_record RECORD;
  result JSONB;
BEGIN
  -- Get current phase
  SELECT current_week INTO current_phase_num
  FROM strategies
  WHERE id = p_strategy_id;
  
  -- Mark current phase as completed
  UPDATE campaign_phases
  SET status = 'completed', completed_at = NOW()
  WHERE strategy_id = p_strategy_id AND phase_number = current_phase_num;
  
  -- Get next phase
  SELECT * INTO next_phase_record
  FROM campaign_phases
  WHERE strategy_id = p_strategy_id 
    AND phase_number = current_phase_num + 1
  LIMIT 1;
  
  IF FOUND THEN
    -- Activate next phase
    UPDATE campaign_phases
    SET status = 'active', activated_at = NOW()
    WHERE id = next_phase_record.id;
    
    -- Update strategy
    UPDATE strategies
    SET current_week = current_phase_num + 1,
        current_phase = 'execution',
        updated_at = NOW()
    WHERE id = p_strategy_id;
    
    result := jsonb_build_object(
      'success', true,
      'message', 'Advanced to phase ' || (current_phase_num + 1),
      'new_phase', row_to_json(next_phase_record)
    );
  ELSE
    -- No more phases, mark campaign complete
    UPDATE strategies
    SET current_phase = 'completed',
        status = 'completed',
        completed_at = NOW()
    WHERE id = p_strategy_id;
    
    result := jsonb_build_object(
      'success', true,
      'message', 'Campaign completed',
      'campaign_complete', true
    );
  END IF;
  
  RETURN result;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION advance_campaign_phase IS 'Auto-advances campaign to next phase when current phase ends';

-- ============================================
-- 8. TRIGGERS FOR AUTO-UPDATES
-- ============================================

-- Trigger to update updated_at timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Drop existing triggers if they exist
DROP TRIGGER IF EXISTS update_campaign_phases_updated_at ON public.campaign_phases;
DROP TRIGGER IF EXISTS update_strategies_updated_at ON public.strategies;

CREATE TRIGGER update_campaign_phases_updated_at
  BEFORE UPDATE ON public.campaign_phases
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_strategies_updated_at
  BEFORE UPDATE ON public.strategies
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- 6. CREATE WEBSITE_SCRAPING_DATA TABLE
-- ============================================
-- Stores structured data from website scraping for audit and analysis

DROP TABLE IF EXISTS public.website_scraping_data CASCADE;

CREATE TABLE IF NOT EXISTS public.website_scraping_data (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  strategy_id UUID REFERENCES public.strategies(id) ON DELETE CASCADE NOT NULL,
  brand_id UUID REFERENCES public.brands(id) ON DELETE CASCADE NOT NULL,

  -- Scraping metadata
  url TEXT NOT NULL,
  scraped_at TIMESTAMPTZ DEFAULT NOW(),
  success BOOLEAN NOT NULL DEFAULT false,
  error TEXT,
  warning TEXT,

  -- Website metadata
  page_title TEXT,
  meta_description TEXT,
  meta_keywords TEXT,
  og_title TEXT,
  og_description TEXT,
  og_image TEXT,

  -- Content structure
  h1_headings TEXT[],
  h2_headings TEXT[],
  h3_headings TEXT[],
  paragraphs TEXT[],
  internal_links TEXT[],
  external_links TEXT[],
  images JSONB DEFAULT '[]'::jsonb, -- [{src, alt}]

  -- Site structure flags
  has_nav BOOLEAN DEFAULT false,
  has_footer BOOLEAN DEFAULT false,
  has_blog BOOLEAN DEFAULT false,
  has_products BOOLEAN DEFAULT false,
  has_pricing BOOLEAN DEFAULT false,
  has_about BOOLEAN DEFAULT false,
  has_contact BOOLEAN DEFAULT false,

  -- Extracted intelligence
  product_features TEXT[],
  value_propositions TEXT[],
  target_audience_hints TEXT[],
  company_mission TEXT,
  unique_selling_points TEXT[],

  -- Analysis flags
  used_in_orchestrator BOOLEAN DEFAULT false,
  used_in_phase_1 BOOLEAN DEFAULT false,
  used_in_phase_2 BOOLEAN DEFAULT false,
  used_in_phase_3 BOOLEAN DEFAULT false,
  used_in_content_generation BOOLEAN DEFAULT false,

  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_website_scraping_strategy ON public.website_scraping_data(strategy_id);
CREATE INDEX idx_website_scraping_brand ON public.website_scraping_data(brand_id);
CREATE INDEX idx_website_scraping_url ON public.website_scraping_data(url);
CREATE INDEX idx_website_scraping_success ON public.website_scraping_data(success);

COMMENT ON TABLE public.website_scraping_data IS 'Stores structured website scraping data for audit and analysis tracking';
COMMENT ON COLUMN public.website_scraping_data.used_in_orchestrator IS 'Tracks if data was used in orchestrator agent';
COMMENT ON COLUMN public.website_scraping_data.used_in_phase_1 IS 'Tracks if data was used in Phase 1 research agents';
COMMENT ON COLUMN public.website_scraping_data.used_in_phase_2 IS 'Tracks if data was used in Phase 2 strategy agents';
COMMENT ON COLUMN public.website_scraping_data.used_in_phase_3 IS 'Tracks if data was used in Phase 3 tactical agents';

-- Enable RLS
ALTER TABLE public.website_scraping_data ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if re-running migration
DROP POLICY IF EXISTS "Users can view brand website scraping data" ON public.website_scraping_data;
DROP POLICY IF EXISTS "Allow anon scraping read" ON public.website_scraping_data;
DROP POLICY IF EXISTS "Allow anon scraping write" ON public.website_scraping_data;

-- RLS Policies
CREATE POLICY "Users can view brand website scraping data" ON public.website_scraping_data
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.brands b
      WHERE b.id = website_scraping_data.brand_id
    )
  );

CREATE POLICY "Allow anon scraping read" ON public.website_scraping_data
  FOR SELECT USING (true);

CREATE POLICY "Allow anon scraping write" ON public.website_scraping_data
  FOR ALL USING (true) WITH CHECK (true);

-- Add trigger for updated_at
DROP TRIGGER IF EXISTS update_website_scraping_updated_at ON public.website_scraping_data;

CREATE TRIGGER update_website_scraping_updated_at
  BEFORE UPDATE ON public.website_scraping_data
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- VERIFICATION QUERIES
-- ============================================

-- View all campaigns with their current phase
COMMENT ON TABLE public.strategies IS '
Query Example:
SELECT
  s.id,
  s.strategy_name,
  s.current_phase,
  s.current_week,
  s.total_weeks,
  cp.phase_name,
  cp.status as phase_status,
  cp.content_generated,
  cp.content_published
FROM strategies s
LEFT JOIN campaign_phases cp ON s.id = cp.strategy_id AND s.current_week = cp.phase_number
WHERE s.brand_id = ''<brand_id>'';
';
