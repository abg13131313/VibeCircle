# Supabase Database Schema
## Strategic Marketing Intelligence System

This document contains the complete database structure for the multi-tenant Strategic Marketing Intelligence System with brand-based data isolation.

---

## Table of Contents
1. [Database Overview](#database-overview)
2. [Table Structures](#table-structures)
3. [Security Policies](#security-policies)
4. [Helper Functions](#helper-functions)
5. [Example Queries](#example-queries)
6. [Entity Relationships](#entity-relationships)

---

## Database Overview

### Architecture
- **Multi-tenant**: Each user can own multiple brands
- **Team Collaboration**: Brand owners can invite team members with roles
- **Row Level Security (RLS)**: All tables use RLS for data isolation
- **Brand-Centric**: All content is linked to brands via `brand_id`

### Security Model
- Users can only access data for brands they own or have been granted access to
- Role-based permissions: `owner`, `admin`, `editor`, `viewer`
- All queries automatically filtered by accessible brands

---

## Table Structures

### 1. Profiles Table
Extends Supabase Auth with user profile data.

```sql
-- This extends the default auth.users table
CREATE TABLE public.profiles (
  id UUID REFERENCES auth.users(id) PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Users can only see their own profile
CREATE POLICY "Users can view own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);
```

---

### 2. Brands Table
Core table for brand management. Each brand is owned by a user.

```sql
CREATE TABLE public.brands (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_name TEXT UNIQUE NOT NULL,
  brand_slug TEXT UNIQUE NOT NULL, -- URL-friendly version
  logo_url TEXT,
  website TEXT,
  industry TEXT,
  description TEXT,
  
  -- Owner info
  owner_id UUID REFERENCES auth.users(id) NOT NULL,
  
  -- Metadata
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Brand settings
  settings JSONB DEFAULT '{}'::jsonb
);

-- Indexes
CREATE INDEX idx_brands_owner ON public.brands(owner_id);
CREATE INDEX idx_brands_slug ON public.brands(brand_slug);

-- Enable RLS
ALTER TABLE public.brands ENABLE ROW LEVEL SECURITY;

-- Users can see brands they own or have access to
CREATE POLICY "Users can view own brands" ON public.brands
  FOR SELECT USING (
    owner_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM public.brand_members
      WHERE brand_id = brands.id AND user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create brands" ON public.brands
  FOR INSERT WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "Owners can update brands" ON public.brands
  FOR UPDATE USING (owner_id = auth.uid());

CREATE POLICY "Owners can delete brands" ON public.brands
  FOR DELETE USING (owner_id = auth.uid());
```

**Fields:**
- `id` - Unique brand identifier
- `brand_name` - Display name (must be unique)
- `brand_slug` - URL-friendly identifier (e.g., "acme-corp")
- `logo_url` - Brand logo image URL
- `website` - Brand website URL
- `industry` - Industry/category
- `description` - Brand description
- `owner_id` - User who owns this brand
- `settings` - JSON for brand-specific settings

---

### 3. Brand Members Table
Enables team collaboration on brands with role-based access.

```sql
CREATE TABLE public.brand_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_id UUID REFERENCES public.brands(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('owner', 'admin', 'editor', 'viewer')),
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(brand_id, user_id)
);

-- Indexes
CREATE INDEX idx_brand_members_brand ON public.brand_members(brand_id);
CREATE INDEX idx_brand_members_user ON public.brand_members(user_id);

-- Enable RLS
ALTER TABLE public.brand_members ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view brand members" ON public.brand_members
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.brands
      WHERE id = brand_members.brand_id AND owner_id = auth.uid()
    ) OR user_id = auth.uid()
  );
```

**Roles:**
- `owner` - Full control (automatically assigned to brand creator)
- `admin` - Can manage strategies, content, and team members
- `editor` - Can create and edit strategies and content
- `viewer` - Read-only access

---

### 4. Strategies Table
Stores complete marketing strategies including all phases.

```sql
CREATE TABLE public.strategies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_id UUID REFERENCES public.brands(id) ON DELETE CASCADE NOT NULL,
  
  -- Strategy metadata
  strategy_name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'in_progress', 'completed', 'archived')),
  
  -- User input from Phase 0
  user_input JSONB NOT NULL,
  
  -- Phase outputs
  phase_1_outputs JSONB, -- Market research
  phase_2_outputs JSONB, -- Positioning
  phase_3_outputs JSONB, -- Messaging
  
  -- Compiled strategy
  final_plan JSONB,
  
  -- Brand tone
  brand_tone_options JSONB,
  selected_tone JSONB,
  
  -- Execution layer
  execution_layer JSONB,
  
  -- Daily content progress
  daily_content_progress JSONB,
  
  -- 360 roadmap
  content_360_roadmap JSONB,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  
  -- Metadata
  created_by UUID REFERENCES auth.users(id) NOT NULL
);

-- Indexes
CREATE INDEX idx_strategies_brand ON public.strategies(brand_id);
CREATE INDEX idx_strategies_created_by ON public.strategies(created_by);
CREATE INDEX idx_strategies_status ON public.strategies(status);
CREATE INDEX idx_strategies_created_at ON public.strategies(created_at DESC);

-- Enable RLS
ALTER TABLE public.strategies ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view brand strategies" ON public.strategies
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.brands
      WHERE id = strategies.brand_id AND (
        owner_id = auth.uid() OR
        EXISTS (
          SELECT 1 FROM public.brand_members
          WHERE brand_id = brands.id AND user_id = auth.uid()
        )
      )
    )
  );

CREATE POLICY "Users can create strategies for their brands" ON public.strategies
  FOR INSERT WITH CHECK (
    auth.uid() = created_by AND
    EXISTS (
      SELECT 1 FROM public.brands
      WHERE id = strategies.brand_id AND (
        owner_id = auth.uid() OR
        EXISTS (
          SELECT 1 FROM public.brand_members
          WHERE brand_id = brands.id AND user_id = auth.uid() AND role IN ('owner', 'admin', 'editor')
        )
      )
    )
  );

CREATE POLICY "Users can update brand strategies" ON public.strategies
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.brands
      WHERE id = strategies.brand_id AND (
        owner_id = auth.uid() OR
        EXISTS (
          SELECT 1 FROM public.brand_members
          WHERE brand_id = brands.id AND user_id = auth.uid() AND role IN ('owner', 'admin', 'editor')
        )
      )
    )
  );
```

**Key Fields:**
- `user_input` - Original product/business description
- `phase_1_outputs` - Market research results
- `phase_2_outputs` - Positioning strategy
- `phase_3_outputs` - Messaging framework
- `final_plan` - Compiled strategic plan
- `selected_tone` - Chosen brand voice/tone
- `execution_layer` - Daily content calendar (Week 1)
- `content_360_roadmap` - 360° multi-channel recommendations

---

### 5. Generated Content Table
Stores all platform-specific generated content.

```sql
CREATE TABLE public.generated_content (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_id UUID REFERENCES public.brands(id) ON DELETE CASCADE NOT NULL,
  strategy_id UUID REFERENCES public.strategies(id) ON DELETE CASCADE NOT NULL,
  
  -- Channel info
  channel_id TEXT NOT NULL, -- e.g., "instagram_day_1"
  channel_type TEXT NOT NULL, -- e.g., "Instagram", "LinkedIn"
  channel_name TEXT NOT NULL, -- e.g., "Instagram", "Email Marketing"
  
  -- Content data
  channel_data JSONB NOT NULL, -- Original recommendation from roadmap
  content JSONB NOT NULL, -- Generated content (platform-specific structure)
  
  -- Status
  status TEXT NOT NULL DEFAULT 'generated' CHECK (status IN ('generated', 'scheduled', 'published', 'archived')),
  
  -- Publishing
  scheduled_at TIMESTAMPTZ,
  published_at TIMESTAMPTZ,
  published_url TEXT,
  
  -- Timestamps
  generated_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id) NOT NULL,
  
  -- Metadata
  metadata JSONB DEFAULT '{}'::jsonb -- For platform-specific metadata
);

-- Indexes
CREATE INDEX idx_content_brand ON public.generated_content(brand_id);
CREATE INDEX idx_content_strategy ON public.generated_content(strategy_id);
CREATE INDEX idx_content_channel_type ON public.generated_content(channel_type);
CREATE INDEX idx_content_status ON public.generated_content(status);
CREATE INDEX idx_content_scheduled ON public.generated_content(scheduled_at) WHERE scheduled_at IS NOT NULL;
CREATE INDEX idx_content_generated_at ON public.generated_content(generated_at DESC);

-- Enable RLS
ALTER TABLE public.generated_content ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view brand content" ON public.generated_content
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.brands
      WHERE id = generated_content.brand_id AND (
        owner_id = auth.uid() OR
        EXISTS (
          SELECT 1 FROM public.brand_members
          WHERE brand_id = brands.id AND user_id = auth.uid()
        )
      )
    )
  );

CREATE POLICY "Users can create content for their brands" ON public.generated_content
  FOR INSERT WITH CHECK (
    auth.uid() = created_by AND
    EXISTS (
      SELECT 1 FROM public.brands
      WHERE id = generated_content.brand_id AND (
        owner_id = auth.uid() OR
        EXISTS (
          SELECT 1 FROM public.brand_members
          WHERE brand_id = brands.id AND user_id = auth.uid() AND role IN ('owner', 'admin', 'editor')
        )
      )
    )
  );

CREATE POLICY "Users can update brand content" ON public.generated_content
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.brands
      WHERE id = generated_content.brand_id AND (
        owner_id = auth.uid() OR
        EXISTS (
          SELECT 1 FROM public.brand_members
          WHERE brand_id = brands.id AND user_id = auth.uid() AND role IN ('owner', 'admin', 'editor')
        )
      )
    )
  );
```

**Content Structure Examples:**

**Instagram:**
```json
{
  "platform": "Instagram",
  "content_type": "Feed Post",
  "caption": "Full caption text...",
  "hook": "First line hook",
  "hashtags": ["tag1", "tag2"],
  "character_count": 1234
}
```

**LinkedIn:**
```json
{
  "platform": "LinkedIn",
  "content_type": "Thought Leadership Post",
  "post_text": "Full post...",
  "hashtags": ["ProfessionalTag"],
  "character_count": 2100
}
```

---

### 6. Content Calendar Table
Manages publishing schedule across all channels.

```sql
CREATE TABLE public.content_calendar (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_id UUID REFERENCES public.brands(id) ON DELETE CASCADE NOT NULL,
  strategy_id UUID REFERENCES public.strategies(id) ON DELETE CASCADE,
  content_id UUID REFERENCES public.generated_content(id) ON DELETE CASCADE,
  
  -- Calendar entry
  title TEXT NOT NULL,
  description TEXT,
  channel_type TEXT NOT NULL,
  
  -- Scheduling
  scheduled_date DATE NOT NULL,
  scheduled_time TIME,
  timezone TEXT DEFAULT 'UTC',
  
  -- Status
  status TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'published', 'cancelled', 'failed')),
  
  -- Publishing results
  published_at TIMESTAMPTZ,
  published_url TEXT,
  error_message TEXT,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id) NOT NULL
);

-- Indexes
CREATE INDEX idx_calendar_brand ON public.content_calendar(brand_id);
CREATE INDEX idx_calendar_strategy ON public.content_calendar(strategy_id);
CREATE INDEX idx_calendar_content ON public.content_calendar(content_id);
CREATE INDEX idx_calendar_date ON public.content_calendar(scheduled_date);
CREATE INDEX idx_calendar_status ON public.content_calendar(status);

-- Enable RLS
ALTER TABLE public.content_calendar ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view brand calendar" ON public.content_calendar
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.brands
      WHERE id = content_calendar.brand_id AND (
        owner_id = auth.uid() OR
        EXISTS (
          SELECT 1 FROM public.brand_members
          WHERE brand_id = brands.id AND user_id = auth.uid()
        )
      )
    )
  );

CREATE POLICY "Users can manage brand calendar" ON public.content_calendar
  FOR ALL USING (
    auth.uid() = created_by AND
    EXISTS (
      SELECT 1 FROM public.brands
      WHERE id = content_calendar.brand_id AND (
        owner_id = auth.uid() OR
        EXISTS (
          SELECT 1 FROM public.brand_members
          WHERE brand_id = brands.id AND user_id = auth.uid() AND role IN ('owner', 'admin', 'editor')
        )
      )
    )
  );
```

---

### 7. Content Analytics Table
Tracks content performance metrics.

```sql
CREATE TABLE public.content_analytics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_id UUID REFERENCES public.brands(id) ON DELETE CASCADE NOT NULL,
  content_id UUID REFERENCES public.generated_content(id) ON DELETE CASCADE NOT NULL,
  
  -- Platform metrics
  platform TEXT NOT NULL,
  
  -- Engagement metrics
  impressions INTEGER DEFAULT 0,
  reach INTEGER DEFAULT 0,
  likes INTEGER DEFAULT 0,
  comments INTEGER DEFAULT 0,
  shares INTEGER DEFAULT 0,
  saves INTEGER DEFAULT 0,
  clicks INTEGER DEFAULT 0,
  
  -- Calculated metrics
  engagement_rate DECIMAL(5,2),
  ctr DECIMAL(5,2), -- Click-through rate
  
  -- Timestamps
  recorded_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Raw data from platform API
  raw_data JSONB
);

-- Indexes
CREATE INDEX idx_analytics_brand ON public.content_analytics(brand_id);
CREATE INDEX idx_analytics_content ON public.content_analytics(content_id);
CREATE INDEX idx_analytics_platform ON public.content_analytics(platform);
CREATE INDEX idx_analytics_recorded ON public.content_analytics(recorded_at DESC);

-- Enable RLS
ALTER TABLE public.content_analytics ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view brand analytics" ON public.content_analytics
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.brands
      WHERE id = content_analytics.brand_id AND (
        owner_id = auth.uid() OR
        EXISTS (
          SELECT 1 FROM public.brand_members
          WHERE brand_id = brands.id AND user_id = auth.uid()
        )
      )
    )
  );
```

---

## Security Policies

### Row Level Security (RLS) Overview

All tables implement RLS to ensure users can only access data for brands they own or have been granted access to.

### Policy Types

1. **SELECT Policies**: Control what data users can view
2. **INSERT Policies**: Control what data users can create
3. **UPDATE Policies**: Control what data users can modify
4. **DELETE Policies**: Control what data users can remove

### Brand Access Check Pattern

Most policies use this pattern to check brand access:

```sql
EXISTS (
  SELECT 1 FROM public.brands
  WHERE id = [table].brand_id AND (
    owner_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM public.brand_members
      WHERE brand_id = brands.id AND user_id = auth.uid()
    )
  )
)
```

This ensures users can only access records for brands they:
- Own directly (via `owner_id`)
- Have been granted access to (via `brand_members`)

### Role-Based Permissions

Some operations require specific roles:

```sql
AND role IN ('owner', 'admin', 'editor')
```

This allows fine-grained control:
- `viewer` - Read-only
- `editor` - Can create and edit
- `admin` - Can manage team
- `owner` - Full control

---

## Helper Functions

### Auto-Update Timestamp Function

```sql
-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply to relevant tables
CREATE TRIGGER update_brands_updated_at BEFORE UPDATE ON public.brands
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_strategies_updated_at BEFORE UPDATE ON public.strategies
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_calendar_updated_at BEFORE UPDATE ON public.content_calendar
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
```

### Get User's Accessible Brands

```sql
-- Function to get user's accessible brands
CREATE OR REPLACE FUNCTION get_user_brands(user_id UUID)
RETURNS TABLE (
  brand_id UUID,
  brand_name TEXT,
  brand_slug TEXT,
  role TEXT
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    b.id AS brand_id,
    b.brand_name,
    b.brand_slug,
    CASE 
      WHEN b.owner_id = user_id THEN 'owner'
      ELSE bm.role
    END AS role
  FROM public.brands b
  LEFT JOIN public.brand_members bm ON b.id = bm.brand_id AND bm.user_id = user_id
  WHERE b.owner_id = user_id OR bm.user_id = user_id
  ORDER BY b.created_at DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

**Usage:**
```sql
SELECT * FROM get_user_brands(auth.uid());
```

### Create Brand Slug Function

```sql
-- Function to generate URL-friendly slug from brand name
CREATE OR REPLACE FUNCTION generate_brand_slug(brand_name TEXT)
RETURNS TEXT AS $$
BEGIN
  RETURN lower(
    regexp_replace(
      regexp_replace(brand_name, '[^a-zA-Z0-9\s-]', '', 'g'),
      '\s+',
      '-',
      'g'
    )
  );
END;
$$ LANGUAGE plpgsql;
```

**Usage:**
```sql
SELECT generate_brand_slug('Acme Corporation'); -- Returns: 'acme-corporation'
```

---

## Example Queries

### Brand Management

#### Create a New Brand
```sql
INSERT INTO public.brands (brand_name, brand_slug, owner_id, industry, description)
VALUES (
  'Acme Corporation',
  'acme-corporation',
  auth.uid(),
  'Technology',
  'Innovative SaaS solutions'
)
RETURNING *;
```

#### Get All Brands for Current User
```sql
SELECT * FROM get_user_brands(auth.uid());
```

#### Invite Team Member to Brand
```sql
INSERT INTO public.brand_members (brand_id, user_id, role)
VALUES (
  'brand-uuid-here',
  'user-uuid-here',
  'editor'
);
```

---

### Strategy Management

#### Create New Strategy
```sql
INSERT INTO public.strategies (
  brand_id,
  strategy_name,
  status,
  user_input,
  created_by
)
VALUES (
  'brand-uuid-here',
  'Q1 2025 Launch Strategy',
  'draft',
  '{"product_description": "AI-powered analytics platform", "target_market": "B2B SaaS"}'::jsonb,
  auth.uid()
)
RETURNING *;
```

#### Get All Strategies for a Brand
```sql
SELECT 
  s.*,
  p.full_name as creator_name
FROM public.strategies s
LEFT JOIN public.profiles p ON s.created_by = p.id
WHERE s.brand_id = 'brand-uuid-here'
ORDER BY s.created_at DESC;
```

#### Update Strategy Phase Outputs
```sql
UPDATE public.strategies
SET 
  phase_1_outputs = '{"market_size": "5B", "competitors": ["CompanyA", "CompanyB"]}'::jsonb,
  status = 'in_progress',
  updated_at = NOW()
WHERE id = 'strategy-uuid-here';
```

#### Complete a Strategy
```sql
UPDATE public.strategies
SET 
  status = 'completed',
  completed_at = NOW()
WHERE id = 'strategy-uuid-here';
```

---

### Content Management

#### Save Generated Content
```sql
INSERT INTO public.generated_content (
  brand_id,
  strategy_id,
  channel_id,
  channel_type,
  channel_name,
  channel_data,
  content,
  status,
  created_by
)
VALUES (
  'brand-uuid-here',
  'strategy-uuid-here',
  'instagram_day_1',
  'Instagram',
  'Instagram',
  '{"channel_name": "Instagram", "priority": "high"}'::jsonb,
  '{"platform": "Instagram", "caption": "...", "hashtags": ["tag1"]}'::jsonb,
  'generated',
  auth.uid()
)
RETURNING *;
```

#### Get All Generated Content for a Strategy
```sql
SELECT 
  gc.*,
  cc.scheduled_date,
  cc.scheduled_time
FROM public.generated_content gc
LEFT JOIN public.content_calendar cc ON gc.id = cc.content_id
WHERE gc.strategy_id = 'strategy-uuid-here'
ORDER BY gc.generated_at DESC;
```

#### Get Content by Channel Type
```sql
SELECT * FROM public.generated_content
WHERE brand_id = 'brand-uuid-here'
  AND channel_type = 'Instagram'
  AND status = 'generated'
ORDER BY generated_at DESC;
```

---

### Calendar Management

#### Get Master Calendar for a Brand (Next 30 Days)
```sql
SELECT 
  cc.*,
  gc.content,
  gc.channel_type,
  gc.channel_name,
  s.strategy_name
FROM public.content_calendar cc
LEFT JOIN public.generated_content gc ON cc.content_id = gc.id
LEFT JOIN public.strategies s ON cc.strategy_id = s.id
WHERE cc.brand_id = 'brand-uuid-here'
  AND cc.scheduled_date BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '30 days'
  AND cc.status != 'cancelled'
ORDER BY cc.scheduled_date, cc.scheduled_time;
```

#### Schedule Content for Publishing
```sql
INSERT INTO public.content_calendar (
  brand_id,
  strategy_id,
  content_id,
  title,
  channel_type,
  scheduled_date,
  scheduled_time,
  timezone,
  created_by
)
VALUES (
  'brand-uuid-here',
  'strategy-uuid-here',
  'content-uuid-here',
  'Instagram Post - Product Launch',
  'Instagram',
  '2025-02-15',
  '10:00:00',
  'America/Los_Angeles',
  auth.uid()
)
RETURNING *;
```

#### Get Today's Scheduled Content
```sql
SELECT 
  cc.*,
  gc.content,
  b.brand_name
FROM public.content_calendar cc
JOIN public.generated_content gc ON cc.content_id = gc.id
JOIN public.brands b ON cc.brand_id = b.id
WHERE cc.scheduled_date = CURRENT_DATE
  AND cc.status = 'scheduled'
ORDER BY cc.scheduled_time;
```

#### Mark Content as Published
```sql
UPDATE public.content_calendar
SET 
  status = 'published',
  published_at = NOW(),
  published_url = 'https://instagram.com/p/xyz123'
WHERE id = 'calendar-entry-uuid-here';

UPDATE public.generated_content
SET status = 'published'
WHERE id = (
  SELECT content_id FROM public.content_calendar 
  WHERE id = 'calendar-entry-uuid-here'
);
```

---

### Analytics Queries

#### Record Content Performance
```sql
INSERT INTO public.content_analytics (
  brand_id,
  content_id,
  platform,
  impressions,
  reach,
  likes,
  comments,
  shares,
  engagement_rate
)
VALUES (
  'brand-uuid-here',
  'content-uuid-here',
  'Instagram',
  5000,
  4200,
  320,
  45,
  18,
  7.66
);
```

#### Get Performance Summary by Platform
```sql
SELECT 
  platform,
  COUNT(*) as total_posts,
  SUM(impressions) as total_impressions,
  SUM(likes) as total_likes,
  SUM(comments) as total_comments,
  AVG(engagement_rate) as avg_engagement_rate
FROM public.content_analytics
WHERE brand_id = 'brand-uuid-here'
  AND recorded_at >= CURRENT_DATE - INTERVAL '30 days'
GROUP BY platform
ORDER BY total_impressions DESC;
```

#### Get Top Performing Content
```sql
SELECT 
  gc.channel_type,
  gc.content->>'caption' as caption_preview,
  ca.impressions,
  ca.likes,
  ca.comments,
  ca.engagement_rate
FROM public.content_analytics ca
JOIN public.generated_content gc ON ca.content_id = gc.id
WHERE ca.brand_id = 'brand-uuid-here'
ORDER BY ca.engagement_rate DESC
LIMIT 10;
```

---

### Dashboard Queries

#### Brand Overview Dashboard
```sql
SELECT 
  b.brand_name,
  COUNT(DISTINCT s.id) as total_strategies,
  COUNT(DISTINCT gc.id) as total_content,
  COUNT(DISTINCT CASE WHEN gc.status = 'published' THEN gc.id END) as published_content,
  COUNT(DISTINCT cc.id) as scheduled_posts
FROM public.brands b
LEFT JOIN public.strategies s ON b.id = s.brand_id
LEFT JOIN public.generated_content gc ON b.id = gc.brand_id
LEFT JOIN public.content_calendar cc ON b.id = cc.brand_id 
  AND cc.status = 'scheduled'
WHERE b.id = 'brand-uuid-here'
GROUP BY b.brand_name;
```

#### Recent Activity Feed
```sql
SELECT 
  'strategy_created' as activity_type,
  s.strategy_name as title,
  s.created_at as timestamp,
  p.full_name as user_name
FROM public.strategies s
JOIN public.profiles p ON s.created_by = p.id
WHERE s.brand_id = 'brand-uuid-here'

UNION ALL

SELECT 
  'content_generated' as activity_type,
  gc.channel_type || ' content generated' as title,
  gc.generated_at as timestamp,
  p.full_name as user_name
FROM public.generated_content gc
JOIN public.profiles p ON gc.created_by = p.id
WHERE gc.brand_id = 'brand-uuid-here'

UNION ALL

SELECT 
  'content_published' as activity_type,
  cc.title as title,
  cc.published_at as timestamp,
  p.full_name as user_name
FROM public.content_calendar cc
JOIN public.profiles p ON cc.created_by = p.id
WHERE cc.brand_id = 'brand-uuid-here' AND cc.status = 'published'

ORDER BY timestamp DESC
LIMIT 20;
```

---

## Entity Relationships

### Relationship Diagram

```
auth.users (Supabase Auth)
  │
  ├─→ profiles (1:1)
  │     └─→ full_name, avatar_url
  │
  └─→ brands (1:many via owner_id)
        │
        ├─→ brand_members (many:many with users)
        │     └─→ role-based access
        │
        ├─→ strategies (1:many)
        │     │
        │     ├─→ user_input
        │     ├─→ phase_1_outputs (Market Research)
        │     ├─→ phase_2_outputs (Positioning)
        │     ├─→ phase_3_outputs (Messaging)
        │     ├─→ final_plan
        │     ├─→ execution_layer
        │     └─→ content_360_roadmap
        │     │
        │     └─→ generated_content (1:many)
        │           │
        │           ├─→ Instagram content
        │           ├─→ LinkedIn content
        │           ├─→ Twitter content
        │           ├─→ YouTube content
        │           ├─→ Blog content
        │           └─→ Email content
        │           │
        │           ├─→ content_calendar (1:1)
        │           │     └─→ scheduled_date, status
        │           │
        │           └─→ content_analytics (1:many)
        │                 └─→ impressions, engagement
        │
        └─→ content_calendar (1:many)
              └─→ publishing schedule
```

### Key Relationships

1. **User → Brand**: One-to-many (a user can own multiple brands)
2. **User ↔ Brand**: Many-to-many via `brand_members` (team collaboration)
3. **Brand → Strategy**: One-to-many (multiple strategies per brand)
4. **Strategy → Generated Content**: One-to-many (multiple pieces of content)
5. **Generated Content → Calendar Entry**: One-to-one (each content can be scheduled once)
6. **Generated Content → Analytics**: One-to-many (performance tracked over time)

### Cascade Behaviors

- Deleting a **brand** cascades to all strategies, content, and calendar entries
- Deleting a **strategy** cascades to generated content
- Deleting **generated content** cascades to calendar entries and analytics
- Deleting a **user** from auth cascades to their profile and brand memberships

---

## Database Setup Instructions

### 1. Initial Setup

Run these SQL commands in your Supabase SQL Editor in order:

```sql
-- 1. Create profiles table
-- 2. Create brands table
-- 3. Create brand_members table
-- 4. Create strategies table
-- 5. Create generated_content table
-- 6. Create content_calendar table
-- 7. Create content_analytics table
-- 8. Create helper functions
-- 9. Create triggers
```

### 2. Enable Realtime (Optional)

Enable realtime updates for key tables:

```sql
ALTER PUBLICATION supabase_realtime ADD TABLE public.brands;
ALTER PUBLICATION supabase_realtime ADD TABLE public.strategies;
ALTER PUBLICATION supabase_realtime ADD TABLE public.generated_content;
ALTER PUBLICATION supabase_realtime ADD TABLE public.content_calendar;
```

### 3. Create Storage Buckets (Optional)

For brand logos and media assets:

```sql
-- Create storage bucket for brand logos
INSERT INTO storage.buckets (id, name, public)
VALUES ('brand-logos', 'brand-logos', true);

-- Create storage bucket for content media
INSERT INTO storage.buckets (id, name, public)
VALUES ('content-media', 'content-media', true);
```

### 4. Verify RLS

Check that RLS is enabled on all tables:

```sql
SELECT schemaname, tablename, rowsecurity 
FROM pg_tables 
WHERE schemaname = 'public'
ORDER BY tablename;
```

All tables should show `rowsecurity = true`.

---

## Data Migration

### Migrate Existing localStorage Data

If you have existing strategies in localStorage, use this approach:

```typescript
// Example migration script
const migrateLocalStorageToSupabase = async (brandId: string) => {
  const strategies = JSON.parse(localStorage.getItem('marketmind_strategies') || '[]');
  
  for (const strategy of strategies) {
    const { data, error } = await supabase
      .from('strategies')
      .insert({
        brand_id: brandId,
        strategy_name: `Migrated Strategy ${strategy.id}`,
        status: 'completed',
        user_input: strategy.userInput,
        phase_1_outputs: strategy.phase_1_outputs,
        phase_2_outputs: strategy.phase_2_outputs,
        phase_3_outputs: strategy.phase_3_outputs,
        final_plan: strategy.finalPlan,
        selected_tone: strategy.selectedTone,
        execution_layer: strategy.executionLayer,
        created_by: (await supabase.auth.getUser()).data.user?.id
      });
    
    if (error) console.error('Migration error:', error);
  }
};
```

---

## Performance Optimization

### Recommended Indexes

All critical indexes are already included in the schema above. Key indexes:

- **Foreign keys**: All FK columns are indexed
- **Lookup fields**: `brand_slug`, `status`, `channel_type`
- **Date ranges**: `scheduled_date`, `created_at`
- **Common filters**: `owner_id`, `brand_id`, `strategy_id`

### Query Optimization Tips

1. **Use indexes**: Always filter by indexed columns first
2. **Limit results**: Use `LIMIT` for paginated queries
3. **Select specific columns**: Avoid `SELECT *` in production
4. **Use JOINs wisely**: Only join tables you need
5. **Cache frequently accessed data**: Use Redis/Supabase cache for hot data

---

## Security Best Practices

### 1. Never Disable RLS
Always keep RLS enabled on all tables containing user data.

### 2. Use Service Role Key Carefully
The service role key bypasses RLS. Only use it in secure backend environments.

### 3. Validate Input
Always validate user input before inserting into JSONB fields.

### 4. Audit Logs
Consider adding audit trails for sensitive operations:

```sql
CREATE TABLE public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id),
  action TEXT NOT NULL,
  table_name TEXT NOT NULL,
  record_id UUID,
  old_data JSONB,
  new_data JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

### 5. Rate Limiting
Implement rate limiting for content generation to prevent abuse.

---

## Backup and Recovery

### Automated Backups
Supabase provides automated daily backups. Ensure they're enabled in your project settings.

### Manual Backup
Export critical data regularly:

```bash
# Using pg_dump
pg_dump -h db.xxx.supabase.co -U postgres -d postgres --schema=public > backup.sql
```

### Point-in-Time Recovery
Supabase Pro and above supports PITR for disaster recovery.

---

## Next Steps

1. ✅ Create Supabase project
2. ✅ Run SQL schema in SQL Editor
3. ✅ Enable RLS on all tables
4. ✅ Create storage buckets for media
5. ✅ Set up authentication in your app
6. ✅ Implement Supabase client in React
7. ✅ Migrate localStorage data (if applicable)
8. ✅ Test RLS policies thoroughly
9. ✅ Set up realtime subscriptions (optional)
10. ✅ Configure backup strategy

---

## Support and Resources

- [Supabase Documentation](https://supabase.com/docs)
- [Row Level Security Guide](https://supabase.com/docs/guides/auth/row-level-security)
- [Supabase JavaScript Client](https://supabase.com/docs/reference/javascript/introduction)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)

---

**Last Updated**: February 2, 2025  
**Schema Version**: 1.0.0  
**Compatible with**: Supabase (PostgreSQL 15+)
