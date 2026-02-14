-- Migration: Social Accounts for OAuth Integration
-- Week 4: Analytics & Monitoring, OAuth Authentication

-- Create social_accounts table
CREATE TABLE IF NOT EXISTS social_accounts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  brand_id UUID NOT NULL REFERENCES brands(id) ON DELETE CASCADE,
  platform VARCHAR(50) NOT NULL CHECK (platform IN ('instagram', 'linkedin', 'twitter', 'youtube', 'facebook')),
  account_name VARCHAR(255),
  account_id VARCHAR(255), -- Platform-specific user/page ID
  access_token TEXT NOT NULL,
  refresh_token TEXT,
  token_expires_at TIMESTAMP WITH TIME ZONE,
  scope TEXT[], -- Granted permissions
  profile_data JSONB DEFAULT '{}', -- Profile info (name, avatar, follower count, etc.)
  is_active BOOLEAN DEFAULT true,
  connected_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  last_used_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  -- Ensure only one active account per platform per brand
  CONSTRAINT unique_active_platform_per_brand UNIQUE (brand_id, platform, is_active)
);

-- Create indexes for performance
CREATE INDEX idx_social_accounts_brand_id ON social_accounts(brand_id);
CREATE INDEX idx_social_accounts_platform ON social_accounts(platform);
CREATE INDEX idx_social_accounts_is_active ON social_accounts(is_active) WHERE is_active = true;

-- Row Level Security (RLS)
ALTER TABLE social_accounts ENABLE ROW LEVEL SECURITY;

-- Policy: Users can only access social accounts for their own brands
CREATE POLICY social_accounts_select_policy ON social_accounts
  FOR SELECT USING (
    brand_id IN (
      SELECT id FROM brands WHERE owner_id = auth.uid()
    )
  );

CREATE POLICY social_accounts_insert_policy ON social_accounts
  FOR INSERT WITH CHECK (
    brand_id IN (
      SELECT id FROM brands WHERE owner_id = auth.uid()
    )
  );

CREATE POLICY social_accounts_update_policy ON social_accounts
  FOR UPDATE USING (
    brand_id IN (
      SELECT id FROM brands WHERE owner_id = auth.uid()
    )
  );

CREATE POLICY social_accounts_delete_policy ON social_accounts
  FOR DELETE USING (
    brand_id IN (
      SELECT id FROM brands WHERE owner_id = auth.uid()
    )
  );

-- Update generated_content table to track social publishing
ALTER TABLE generated_content
ADD COLUMN IF NOT EXISTS social_account_id UUID REFERENCES social_accounts(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS published_post_id VARCHAR(255), -- Platform-specific post ID
ADD COLUMN IF NOT EXISTS published_url TEXT, -- Direct link to published post
ADD COLUMN IF NOT EXISTS publish_error TEXT,
ADD COLUMN IF NOT EXISTS publish_attempts INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS last_publish_attempt_at TIMESTAMP WITH TIME ZONE;

-- Create engagement_metrics table for tracking post performance
CREATE TABLE IF NOT EXISTS engagement_metrics (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  content_id UUID NOT NULL REFERENCES generated_content(id) ON DELETE CASCADE,
  social_account_id UUID NOT NULL REFERENCES social_accounts(id) ON DELETE CASCADE,

  -- Engagement metrics
  impressions INTEGER DEFAULT 0,
  reach INTEGER DEFAULT 0,
  likes INTEGER DEFAULT 0,
  comments INTEGER DEFAULT 0,
  shares INTEGER DEFAULT 0,
  saves INTEGER DEFAULT 0,
  clicks INTEGER DEFAULT 0,

  -- Video-specific metrics
  video_views INTEGER DEFAULT 0,
  video_watch_time INTEGER DEFAULT 0, -- in seconds

  -- Platform-specific metrics (JSONB for flexibility)
  platform_metrics JSONB DEFAULT '{}',

  -- Timestamps
  fetched_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  -- Ensure unique metrics per content per account
  CONSTRAINT unique_content_account_metrics UNIQUE (content_id, social_account_id)
);

-- Create indexes
CREATE INDEX idx_engagement_metrics_content_id ON engagement_metrics(content_id);
CREATE INDEX idx_engagement_metrics_social_account_id ON engagement_metrics(social_account_id);
CREATE INDEX idx_engagement_metrics_fetched_at ON engagement_metrics(fetched_at DESC);

-- RLS for engagement_metrics
ALTER TABLE engagement_metrics ENABLE ROW LEVEL SECURITY;

CREATE POLICY engagement_metrics_select_policy ON engagement_metrics
  FOR SELECT USING (
    social_account_id IN (
      SELECT id FROM social_accounts WHERE brand_id IN (
        SELECT id FROM brands WHERE owner_id = auth.uid()
      )
    )
  );

CREATE POLICY engagement_metrics_insert_policy ON engagement_metrics
  FOR INSERT WITH CHECK (
    social_account_id IN (
      SELECT id FROM social_accounts WHERE brand_id IN (
        SELECT id FROM brands WHERE owner_id = auth.uid()
      )
    )
  );

CREATE POLICY engagement_metrics_update_policy ON engagement_metrics
  FOR UPDATE USING (
    social_account_id IN (
      SELECT id FROM social_accounts WHERE brand_id IN (
        SELECT id FROM brands WHERE owner_id = auth.uid()
      )
    )
  );

-- Create error_logs table for comprehensive error tracking
CREATE TABLE IF NOT EXISTS error_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  brand_id UUID REFERENCES brands(id) ON DELETE CASCADE,

  -- Error details
  error_type VARCHAR(100) NOT NULL, -- 'oauth_error', 'publish_error', 'api_error', 'validation_error', etc.
  error_message TEXT NOT NULL,
  error_stack TEXT,

  -- Context
  component VARCHAR(255), -- Component/service where error occurred
  operation VARCHAR(255), -- Operation being performed
  platform VARCHAR(50), -- Social platform if applicable

  -- Request/response data (sanitized)
  request_data JSONB DEFAULT '{}',
  response_data JSONB DEFAULT '{}',

  -- Metadata
  user_agent TEXT,
  ip_address INET,
  severity VARCHAR(20) DEFAULT 'error' CHECK (severity IN ('info', 'warning', 'error', 'critical')),

  -- Resolution
  is_resolved BOOLEAN DEFAULT false,
  resolved_at TIMESTAMP WITH TIME ZONE,
  resolution_notes TEXT,

  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes
CREATE INDEX idx_error_logs_user_id ON error_logs(user_id);
CREATE INDEX idx_error_logs_brand_id ON error_logs(brand_id);
CREATE INDEX idx_error_logs_error_type ON error_logs(error_type);
CREATE INDEX idx_error_logs_severity ON error_logs(severity);
CREATE INDEX idx_error_logs_created_at ON error_logs(created_at DESC);
CREATE INDEX idx_error_logs_is_resolved ON error_logs(is_resolved) WHERE is_resolved = false;

-- RLS for error_logs
ALTER TABLE error_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY error_logs_select_policy ON error_logs
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY error_logs_insert_policy ON error_logs
  FOR INSERT WITH CHECK (user_id = auth.uid());

-- Create publishing_history table for tracking all publishing attempts
CREATE TABLE IF NOT EXISTS publishing_history (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  content_id UUID NOT NULL REFERENCES generated_content(id) ON DELETE CASCADE,
  social_account_id UUID NOT NULL REFERENCES social_accounts(id) ON DELETE CASCADE,

  -- Publishing details
  status VARCHAR(50) NOT NULL CHECK (status IN ('pending', 'publishing', 'published', 'failed', 'scheduled')),
  scheduled_for TIMESTAMP WITH TIME ZONE,
  published_at TIMESTAMP WITH TIME ZONE,

  -- Platform response
  platform_post_id VARCHAR(255),
  platform_url TEXT,
  platform_response JSONB DEFAULT '{}',

  -- Error tracking
  error_message TEXT,
  retry_count INTEGER DEFAULT 0,

  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes
CREATE INDEX idx_publishing_history_content_id ON publishing_history(content_id);
CREATE INDEX idx_publishing_history_social_account_id ON publishing_history(social_account_id);
CREATE INDEX idx_publishing_history_status ON publishing_history(status);
CREATE INDEX idx_publishing_history_scheduled_for ON publishing_history(scheduled_for);

-- RLS for publishing_history
ALTER TABLE publishing_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY publishing_history_select_policy ON publishing_history
  FOR SELECT USING (
    social_account_id IN (
      SELECT id FROM social_accounts WHERE brand_id IN (
        SELECT id FROM brands WHERE owner_id = auth.uid()
      )
    )
  );

CREATE POLICY publishing_history_insert_policy ON publishing_history
  FOR INSERT WITH CHECK (
    social_account_id IN (
      SELECT id FROM social_accounts WHERE brand_id IN (
        SELECT id FROM brands WHERE owner_id = auth.uid()
      )
    )
  );

CREATE POLICY publishing_history_update_policy ON publishing_history
  FOR UPDATE USING (
    social_account_id IN (
      SELECT id FROM social_accounts WHERE brand_id IN (
        SELECT id FROM brands WHERE owner_id = auth.uid()
      )
    )
  );

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers for updated_at
CREATE TRIGGER update_social_accounts_updated_at
  BEFORE UPDATE ON social_accounts
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_engagement_metrics_updated_at
  BEFORE UPDATE ON engagement_metrics
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_publishing_history_updated_at
  BEFORE UPDATE ON publishing_history
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Add comments for documentation
COMMENT ON TABLE social_accounts IS 'Stores OAuth credentials for connected social media accounts';
COMMENT ON TABLE engagement_metrics IS 'Tracks post performance metrics from social platforms';
COMMENT ON TABLE error_logs IS 'Comprehensive error logging for debugging and monitoring';
COMMENT ON TABLE publishing_history IS 'Tracks all publishing attempts and their outcomes';
