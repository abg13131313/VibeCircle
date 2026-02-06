
export interface UserInput {
  campaign_name?: string;
  brand_name?: string;  // Brand name for display
  brand_logo?: string;  // Brand logo URL
  product: {
    name: string;
    url: string;
    one_line_description: string;
  };
  business: {
    industry: string;
    stage: string;
    primary_goal: string;
    goal_details?: string;
  };
  target_market: {
    ideal_customer: string;
    pain_point: string;
    geography: string[];
    company_size?: string;
  };
  competitive: {
    known_competitors?: string[];
    differentiation: string;
  };
  brand_personality: {
    communication_style: string;
    content_creator: string;
    available_time?: string;
  };
  current_state: {
    active_channels?: string[];
    biggest_challenge?: string;
  };
}

export interface ProductSnapshot {
  product_name: string;
  category: string;
  key_features: string[];
  value_propositions: string[];
  target_audience_hints: string[];
  website_scraped_data?: any; // Scraped website content for enhanced context
}

export type AgentStatus = 'idle' | 'running' | 'completed' | 'error' | 'pending';

export interface AgentProgress {
  id: string;
  name: string;
  phase: number;
  status: AgentStatus;
  output?: any;
  error?: string;
}

export interface ChannelRecommendation {
  channel_name: string;
  icon: string;
  priority: 'high' | 'medium' | 'low';
  purpose: string;
  why_this_channel: string;
  content_suggestions: {
    type: string;
    topic: string;
    description: string;
  }[];
  estimated_time: string;
  status: 'not_started' | 'generating' | 'completed';
}

export interface Content360Roadmap {
  owned_media: ChannelRecommendation[];
  paid_media: ChannelRecommendation[];
  social_media: ChannelRecommendation[];
  lifecycle: ChannelRecommendation[];
  earned_media: ChannelRecommendation[];
  measurement: ChannelRecommendation;
}

export interface GeneratedChannelContent {
  channel_id: string;
  generated_at: string;
  content: any;
}

// Visual Design System Types
export interface BrandDesignSystem {
  color_palette: {
    primary: string;
    secondary: string;
    accent: string;
    background: string;
    text: string;
    rationale: string;
  };
  typography: {
    headline_font: string;
    headline_style: string;
    body_font: string;
    body_style: string;
    hierarchy: string;
  };
  visual_style: {
    industry_alignment: string;
    mood: string;
    trends: string[];
  };
}

export interface VisualElement {
  type: 'background' | 'image' | 'icon' | 'illustration' | 'shape' | 'texture' | 'gradient';
  description: string;
  placement: string;
  purpose: string;
}

export interface VisualConcept {
  post_id: string;
  layout_style: 'hero_image_with_text_overlay' | 'split_screen' | 'full_bleed_typography' | 'card_stack' | '3D_mockup' | 'illustrated_scene';
  color_palette: {
    primary: string;
    secondary: string;
    accent: string;
    background: string;
    text: string;
    rationale: string;
  };
  typography: {
    headline_font: string;
    headline_style: string;
    body_font: string;
    body_style: string;
    hierarchy: string;
  };
  visual_elements: VisualElement[];
  imagery: {
    style: 'photography' | 'illustration' | '3D_render' | 'abstract' | 'minimalist' | 'maximalist';
    subject: string;
    mood: string;
    treatment: string;
    context_alignment: string;
  };
  composition: {
    focal_point: string;
    white_space: string;
    balance: 'symmetric' | 'asymmetric' | 'radial';
    grid: string;
  };
  trend_application: {
    current_trends: string[];
    how_applied: string;
  };
  industry_alignment: {
    visual_cues: string;
    competitor_differentiation: string;
  };
  image_generation_prompt: string;
  implementation_guide: {
    dimensions: string;
    file_format: string;
    layers: string;
    effects: string;
  };
}

export interface IndustryContext {
  industry: string;
  stage: string;
  brand_voice: any;
  target_audience: string;
  competitors?: any;
  positioning?: any;
}

export interface SharedState {
  user_input: UserInput | null;
  product_snapshot: ProductSnapshot | null;
  phase_1_outputs: Record<string, any>;
  phase_2_outputs: Record<string, any>;
  phase_3_outputs: Record<string, any>;
  final_plan: any | null;
  brand_tone_options?: any;
  selected_tone?: any;
  execution_layer?: {
    daily_content?: any;
    visual_concepts?: any;
    final_package?: any;
  };
  rendered_html?: string;
  daily_content_progress?: {
    current_day: number;
    completed_days: any[];
    is_generating: boolean;
  };
  content_360_roadmap?: Content360Roadmap;
  generated_content?: {
    [channel_id: string]: GeneratedChannelContent;
  };
}

// ============================================
// CAMPAIGN MANAGEMENT TYPES
// ============================================

export interface CampaignObjective {
  objective: string;
  kpi: string;
  target: number | string;
}

export interface KPI {
  metric: string;
  target: number;
  current?: number;
  status?: 'not_started' | 'on_track' | 'exceeding' | 'at_risk' | 'behind';
}

export interface ContentPlanItem {
  channel: string;
  content_type: string;
  topic: string;
  goal: string;
  scheduled_date?: string;
  status?: 'planned' | 'draft' | 'generated' | 'published';
}

export interface PhaseMetrics {
  impressions?: number;
  engagement?: number;
  clicks?: number;
  conversions?: number;
  engagement_rate?: number;
  ctr?: number;
  [key: string]: any;
}

export interface StrategicFocus {
  theme: string;
  goals: string[];
  tactics: string[];
  kpis: KPI[];
}

export interface CampaignPhase {
  id: string;
  strategy_id: string;
  phase_number: number;
  phase_name: string;
  phase_description?: string;
  start_date: string;
  end_date: string;
  strategic_focus: StrategicFocus;
  status: 'pending' | 'active' | 'completed' | 'adjusted';
  content_plan?: ContentPlanItem[];
  content_generated?: number;
  content_published?: number;
  metrics?: PhaseMetrics;
  activated_at?: string;
  completed_at?: string;
  created_at: string;
  updated_at: string;
}

export interface Campaign {
  id: string;
  brand_id: string;
  strategy_name: string;
  campaign_description?: string;
  campaign_objectives?: CampaignObjective[];
  status: 'draft' | 'in_progress' | 'completed' | 'archived';
  current_phase: 'planning' | 'execution' | 'review' | 'paused' | 'completed';
  current_week: number;
  total_weeks: number;
  start_date?: string;
  end_date?: string;
  user_input: UserInput;
  phase_1_outputs?: any;
  phase_2_outputs?: any;
  phase_3_outputs?: any;
  final_plan?: any;
  brand_tone_options?: any;
  selected_tone?: any;
  execution_layer?: any;
  daily_content_progress?: any;
  content_360_roadmap?: Content360Roadmap;
  created_at: string;
  updated_at: string;
  completed_at?: string;
}

export interface Recommendation {
  action: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  rationale: string;
  expected_impact?: string;
  status?: 'pending' | 'approved' | 'rejected' | 'implemented';
}

export interface Adjustment {
  field: string;
  from: any;
  to: any;
  reason: string;
}

export interface PhaseFeedback {
  id: string;
  phase_id: string;
  strategy_id: string;
  feedback_type: 'weekly_review' | 'mid_phase_adjustment' | 'performance_alert' | 'manual_input';
  title: string;
  description?: string;
  feedback_data: {
    insights?: string[];
    recommendations?: Recommendation[];
    adjustments?: Adjustment[];
    [key: string]: any;
  };
  actions_required?: any[];
  adjustments_made?: any;
  impact_level?: 'low' | 'medium' | 'high' | 'critical';
  status: 'pending' | 'reviewed' | 'actioned' | 'dismissed';
  created_by?: string;
  created_at: string;
  reviewed_at?: string;
  actioned_at?: string;
}

export interface CampaignAdjustment {
  id: string;
  strategy_id: string;
  phase_id?: string;
  feedback_id?: string;
  adjustment_type: 'content_pivot' | 'timeline_shift' | 'goal_update' | 'resource_reallocation' | 'tactical_change';
  title: string;
  description: string;
  rationale?: string;
  before_state?: any;
  after_state?: any;
  estimated_impact?: 'minor' | 'moderate' | 'significant' | 'major';
  actual_impact?: any;
  status: 'pending' | 'approved' | 'rejected' | 'implemented';
  requested_by?: string;
  approved_by?: string;
  created_at: string;
  implemented_at?: string;
}

// ============================================
// AGENT IDs
// ============================================

export enum AgentID {
  ORCHESTRATOR = 'orchestrator',
  MARKET_INTEL = 'agent_1_market_intel',
  COMPETITOR_ANALYSIS = 'agent_2_competitor',
  AUDIENCE_DISCOVERY = 'agent_3_audience',
  CHANNEL_INTEL = 'agent_4_channel',
  TREND_DETECTION = 'agent_5_trend',
  POSITIONING = 'agent_6_positioning',
  MESSAGING = 'agent_7_messaging',
  NARRATIVE = 'agent_8_narrative',
  CAMPAIGN = 'agent_9_campaign',
  CONTENT = 'agent_10_content',
  COMMUNITY = 'agent_11_community',
  PERFORMANCE = 'agent_12_performance',
  BRAND_TONE_CURATOR = 'agent_17_tone_curator',
  DAILY_CONTENT_SCHEDULER = 'agent_18_content_scheduler',
  VISUAL_CONCEPTOR = 'agent_19_visual_conceptor',
  PACKAGE_ASSEMBLER = 'agent_20_package_assembler',
  UI_RENDERER = 'agent_ui_renderer'
}
