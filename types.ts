
export interface UserInput {
  campaign_name?: string;
  brand_name?: string;  // Brand name for display
  brand_logo?: string;  // Brand logo URL
  product: {
    name: string;
    url: string;
    one_line_description: string;
    /** Owner's freeform business description — their own words, brain dump, pitch, or PDF extract.
     *  This is the highest-priority context source for the PRODUCT_INTELLIGENCE agent. */
    business_brief?: string;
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
  brand_identity: {
    brand_values: string[];
    brand_promise: string;
    brand_story: string;
    tone_keywords: string[];
    visual_style_preference: string;
  };
  brand_personality: {
    communication_style: string;
    content_creator: string;
    available_time?: string;
  };
  current_state: {
    active_channels: string[];
    biggest_challenge?: string;
    current_audience_size?: string;
    content_frequency?: string;
  };
  monthly_budget?: number;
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

// ============================================
// SPRINT 1 — STRATEGY QUALITY TYPES
// ============================================

/** Verbatim customer language mined by the Voice of Customer agent */
export interface VOCInsights {
  verbatim_quotes: string[];           // Exact phrases customers use to describe their problem
  outcome_language: string[];          // How customers describe success in their own words
  switch_triggers: string[];           // What made them switch from a competitor
  objections: string[];                // Exact wording of doubts/concerns
  frustration_language: string[];      // Words used to describe the pain of NOT having the solution
  top_phrases_for_content: string[];   // The 5 most content-ready verbatim phrases
  data_sources: string[];              // Which platforms were searched
}

/**
 * The Specificity Pack — injected into every Phase 2-3 content agent.
 * Forces agents to reference real customer language, real numbers, and real
 * competitor weaknesses instead of filling the vacuum with industry clichés.
 */
export interface SpecificityPack {
  verbatim_customer_quotes: string[];       // 5 real phrases from the VOC agent
  the_enemy: string;                        // The specific thing this product replaces / the villain
  the_before: string;                       // Exactly what life looks like BEFORE the product
  the_after: string;                        // Exactly what life looks like AFTER the product
  the_contrarian_claim: string;             // The one belief this brand holds that most competitors disagree with
  specific_numbers: string[];               // Stats / proof points with real numbers
  competitor_weakness: string;              // The specific gap in the top competitor that we exploit
  identity_transformation: string;          // "I'm going from [X] to [Y]"
  banned_angles: string[];                  // Messages flagged by user at Checkpoint 3 (Sprint 2)
}

export interface SharedState {
  user_input: UserInput | null;
  product_snapshot: ProductSnapshot | null;
  /** Sprint 0: structured scrape output from the upgraded 4-layer scraper */
  scraped_website_data?: ScrapedWebsiteData | null;
  /** Sprint 0: Phase 0 Product Intelligence dossier */
  product_intelligence?: ProductIntelligenceData | null;
  /** Sprint 1: Voice of Customer insights (populated after VOC agent runs) */
  voc_insights?: VOCInsights | null;
  /** Sprint 1: Specificity Pack (built from product_intelligence + voc_insights, injected into Phase 2-3 agents) */
  specificity_pack?: SpecificityPack | null;
  /** Sprint 2: All human checkpoint feedback collected across the session */
  checkpoint_feedback?: CheckpointFeedbackCollection | null;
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
    /**
     * Sprint 3: Cinematic briefs keyed by post_id.
     * Populated by generateCinematicBriefs() after daily_content is ready.
     * Each brief is a full director's brief for AI image generation.
     */
    cinematic_briefs?: Record<string, CinematicBrief>;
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
  /** Sprint 4: Deep psychological profile of the target customer (JTBD, villain, fear, moment of truth) */
  psychological_profile?: PsychologicalProfile | null;
  /** Sprint 4: Persisted feedback memory across the full 90-day generation cycle */
  feedback_memory?: FeedbackMemory | null;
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
// CONTENT EDITOR TYPES
// ============================================

export interface EditableContent {
  id: string;
  channel: string;
  channel_type: string;
  title: string;
  body: string;
  hashtags?: string[];
  cta?: string;
  media_description?: string;
  status: 'draft' | 'review' | 'approved' | 'scheduled' | 'published';
  variants?: ContentVariant[];
  edit_history?: ContentEdit[];
  seo_score?: number;
  scheduled_for?: string;
  published_at?: string;
  metrics?: ContentMetrics;
  created_at: string;
  updated_at: string;
}

export interface ContentVariant {
  id: string;
  variant_label: string; // "A", "B", "C"
  title: string;
  body: string;
  cta?: string;
  is_winner?: boolean;
  metrics?: ContentMetrics;
}

export interface ContentEdit {
  timestamp: string;
  field: string;
  old_value: string;
  new_value: string;
  edited_by: string;
}

export interface ContentMetrics {
  impressions: number;
  reach: number;
  engagement: number;
  clicks: number;
  shares: number;
  saves: number;
  comments: number;
  engagement_rate: number;
  ctr: number;
}

// ============================================
// ANALYTICS TYPES
// ============================================

export interface AnalyticsSnapshot {
  date: string;
  impressions: number;
  reach: number;
  engagement: number;
  clicks: number;
  conversions: number;
  followers_gained: number;
  engagement_rate: number;
  ctr: number;
  cost_per_click?: number;
  cost_per_conversion?: number;
}

export interface ChannelAnalytics {
  channel: string;
  followers: number;
  followers_growth: number;
  total_posts: number;
  avg_engagement_rate: number;
  top_performing_content?: string;
  trend: 'up' | 'down' | 'stable';
  daily_data: AnalyticsSnapshot[];
}

export interface CampaignAnalytics {
  campaign_id: string;
  overall_health: 'excellent' | 'good' | 'needs_attention' | 'critical';
  total_impressions: number;
  total_engagement: number;
  total_clicks: number;
  total_conversions: number;
  total_spend: number;
  roi: number;
  channels: ChannelAnalytics[];
  weekly_summaries: WeeklySummary[];
}

export interface WeeklySummary {
  week: number;
  start_date: string;
  end_date: string;
  highlights: string[];
  concerns: string[];
  recommendations: string[];
  metrics: PhaseMetrics;
}

// ============================================
// SEO TYPES
// ============================================

export interface SEOKeyword {
  keyword: string;
  search_volume: number;
  difficulty: number; // 0-100
  current_rank?: number;
  trend: 'rising' | 'stable' | 'declining';
  relevance_score: number; // 0-100
  suggested_content?: string;
}

export interface SEOAudit {
  url: string;
  score: number; // 0-100
  title_tag: { score: number; suggestion?: string };
  meta_description: { score: number; suggestion?: string };
  headings: { score: number; issues?: string[] };
  content_length: { score: number; word_count: number };
  keyword_density: { score: number; primary_keyword_count: number };
  readability: { score: number; grade_level: string };
  internal_links: number;
  external_links: number;
  images_with_alt: number;
  images_without_alt: number;
}

export interface ContentSEOScore {
  overall_score: number;
  keyword_usage: number;
  readability: number;
  title_quality: number;
  meta_description: number;
  content_structure: number;
  suggestions: string[];
}

// ============================================
// BUDGET TYPES
// ============================================

export interface BudgetAllocation {
  id: string;
  channel: string;
  allocated_amount: number;
  spent_amount: number;
  remaining: number;
  percentage_of_total: number;
  cpl?: number; // cost per lead
  cpa?: number; // cost per acquisition
  roas?: number; // return on ad spend
}

export interface BudgetPlan {
  id: string;
  campaign_id: string;
  total_budget: number;
  spent: number;
  remaining: number;
  currency: string;
  period: 'monthly' | 'quarterly' | 'campaign';
  allocations: BudgetAllocation[];
  monthly_breakdown: MonthlyBudget[];
}

export interface MonthlyBudget {
  month: string;
  planned: number;
  actual: number;
  variance: number;
  notes?: string;
}

export interface ExpenseEntry {
  id: string;
  date: string;
  channel: string;
  category: string;
  amount: number;
  description: string;
  receipt_url?: string;
  status: 'pending' | 'approved' | 'rejected';
}

// ============================================
// LEADS / CRM TYPES
// ============================================

export interface Lead {
  id: string;
  name: string;
  email: string;
  company?: string;
  source: string;
  source_detail?: string; // which post/page/ad
  score: number; // 0-100
  status: 'new' | 'contacted' | 'qualified' | 'proposal' | 'won' | 'lost';
  stage: 'awareness' | 'consideration' | 'decision';
  tags: string[];
  notes: string[];
  interactions: LeadInteraction[];
  estimated_value?: number;
  created_at: string;
  updated_at: string;
  converted_at?: string;
}

export interface LeadInteraction {
  id: string;
  type: 'page_view' | 'form_submit' | 'email_open' | 'email_click' | 'content_download' | 'social_engage' | 'meeting' | 'call';
  description: string;
  timestamp: string;
  metadata?: any;
}

export interface FunnelStage {
  stage: string;
  count: number;
  conversion_rate: number;
  avg_time_in_stage: number; // days
  value: number;
}

// ============================================
// COMPETITOR MONITORING TYPES
// ============================================

export interface CompetitorProfile {
  id: string;
  name: string;
  website: string;
  social_profiles: {
    instagram?: string;
    linkedin?: string;
    twitter?: string;
    youtube?: string;
  };
  description: string;
  strengths: string[];
  weaknesses: string[];
  recent_moves: CompetitorActivity[];
  social_stats: {
    instagram_followers?: number;
    linkedin_followers?: number;
    twitter_followers?: number;
    youtube_subscribers?: number;
  };
  content_frequency: {
    posts_per_week: number;
    platforms_active: string[];
  };
  last_updated: string;
}

export interface CompetitorActivity {
  id: string;
  competitor_id: string;
  type: 'new_feature' | 'campaign' | 'pricing_change' | 'content' | 'partnership' | 'hiring' | 'funding';
  title: string;
  description: string;
  impact: 'low' | 'medium' | 'high';
  source_url?: string;
  detected_at: string;
  action_needed?: string;
}

// ============================================
// SCHEDULING TYPES
// ============================================

export interface ScheduledPost {
  id: string;
  content_id: string;
  channel: string;
  scheduled_time: string;
  timezone: string;
  status: 'queued' | 'scheduled' | 'publishing' | 'published' | 'failed';
  content_preview: string;
  media_urls?: string[];
  auto_publish: boolean;
  published_url?: string;
  error_message?: string;
  engagement_prediction?: {
    estimated_reach: number;
    best_time_score: number;
    audience_overlap: number;
  };
}

export interface PublishingCalendar {
  date: string;
  posts: ScheduledPost[];
  is_optimal_day: boolean;
}

// ============================================
// COMMUNITY TYPES
// ============================================

export interface CommunityTask {
  id: string;
  platform: string;
  task_type: 'respond_comment' | 'engage_post' | 'share_content' | 'join_discussion' | 'dm_outreach' | 'review_mention';
  title: string;
  description: string;
  url?: string;
  priority: 'low' | 'medium' | 'high';
  suggested_response?: string;
  status: 'pending' | 'in_progress' | 'completed' | 'skipped';
  due_date?: string;
  completed_at?: string;
}

export interface InfluencerProfile {
  id: string;
  name: string;
  handle: string;
  platform: string;
  followers: number;
  engagement_rate: number;
  relevance_score: number;
  niche: string;
  contact_status: 'identified' | 'contacted' | 'responded' | 'collaborating' | 'declined';
  outreach_template?: string;
  notes?: string;
}

// ============================================
// APPROVAL WORKFLOW TYPES
// ============================================

export interface ApprovalRequest {
  id: string;
  content_id: string;
  content_type: string;
  content_preview: {
    title: string;
    body: string;
    channel: string;
    media_description?: string;
  };
  requested_by: string;
  assigned_to?: string;
  status: 'pending' | 'approved' | 'rejected' | 'revision_requested';
  priority: 'low' | 'normal' | 'high' | 'urgent';
  feedback?: string;
  revision_notes?: string;
  created_at: string;
  reviewed_at?: string;
}

// ============================================
// WEEKLY REVIEW TYPES
// ============================================

export interface WeeklyReviewData {
  week_number: number;
  date_range: string;
  overall_grade: 'A' | 'B' | 'C' | 'D' | 'F';
  executive_summary: string;
  wins: string[];
  challenges: string[];
  metrics_vs_targets: {
    metric: string;
    target: number;
    actual: number;
    status: 'exceeded' | 'met' | 'missed';
  }[];
  top_performing_content: {
    title: string;
    channel: string;
    engagement: number;
    why_it_worked: string;
  }[];
  recommendations_for_next_week: {
    action: string;
    priority: 'high' | 'medium' | 'low';
    expected_impact: string;
  }[];
  budget_status: {
    spent: number;
    budget: number;
    roi: number;
  };
  competitor_highlights: string[];
}

// ============================================
// SPRINT 0 — RESEARCH INFRASTRUCTURE TYPES
// ============================================

/** Confidence level attached to every scraped field */
export type ConfidenceLevel = 'high' | 'medium' | 'low' | 'missing';

/** How the scrape succeeded (or failed) */
export type ScrapeMethod = 'direct' | 'readability' | 'metadata_only' | 'failed';

/** A scraped value paired with a confidence score */
export interface ScoredField<T> {
  value: T;
  confidence: ConfidenceLevel;
}

/** Full structured output from the upgraded scraper (Sprint 0) */
export interface ScrapedWebsiteData {
  success: boolean;
  url: string;
  scrape_method: ScrapeMethod;
  requires_manual_input: boolean;
  product_name: ScoredField<string>;
  tagline: ScoredField<string>;
  headline: ScoredField<string>;
  key_features: ScoredField<string[]>;
  pricing_model: ScoredField<string>;
  target_customer_language: ScoredField<string[]>;
  value_propositions: ScoredField<string[]>;
  social_proof: ScoredField<{ testimonials: string[]; logos: string[]; numbers: string[] }>;
  brand_voice: ScoredField<string>;
  social_media_handles: ScoredField<Record<string, string>>;
  blog_topics: ScoredField<string[]>;
  ctas: ScoredField<string[]>;
  // Legacy fields (kept for backward compatibility)
  metadata: {
    title?: string;
    description?: string;
    keywords?: string[];
    og_title?: string;
    og_description?: string;
    og_image?: string;
  };
  content: {
    headings: { h1: string[]; h2: string[]; h3: string[] };
    paragraphs: string[];
    links: { internal: string[]; external: string[] };
  };
  structure: {
    hasNav: boolean;
    hasFooter: boolean;
    hasBlog: boolean;
    hasProducts: boolean;
    hasPricing: boolean;
    hasAbout: boolean;
    hasContact: boolean;
  };
  extracted_info: {
    product_features: string[];
    value_propositions: string[];
    target_audience_hints: string[];
    company_mission?: string;
    unique_selling_points: string[];
  };
  error?: string;
  warning?: string;
  scrape_layers_attempted?: string[];
  /** User-pasted homepage copy when scraping fails — feeds into Product Intelligence agent */
  manual_paste?: string;
}

/** Product Intelligence dossier — synthesized by Phase 0 agent */
export interface ProductIntelligenceData {
  product_name: string;
  tagline: string;
  headline: string;
  key_features: string[];
  pricing_model: string;
  target_customer_language: string[];
  value_propositions: string[];
  social_proof: { testimonials: string[]; logos: string[]; numbers: string[] };
  brand_voice: string;
  social_media_handles: Record<string, string>;
  blog_topics: string[];
  ctas: string[];
  /** Derived by Phase 0 synthesis */
  the_enemy: string;           // The thing the product replaces / the villain
  the_before: string;          // What life looks like before the product
  the_after: string;           // What life looks like after the product
  contrarian_claim: string;    // The one belief this brand holds that the category disagrees with
  specific_numbers: string[];  // Stats / proof points
  identity_transformation: string; // "I'm going from ___ to ___"
  /** Gap analysis: where the owner's narrative diverges from market reality */
  gap_analysis: {
    /** What the owner emphasises vs. what buyers actually search for / care about */
    owner_emphasis_vs_market: string;
    /** Language mismatches: "founder says X — customers say Y" */
    language_gaps: string[];
    /** Topics important to buyers that the owner's brief never mentions */
    missing_from_brief: string[];
    /** Things mentioned briefly that could be powerful differentiators if amplified */
    hidden_strengths: string[];
  };
  data_sources: {
    website_scraped: boolean;
    scrape_method: ScrapeMethod;
    manual_input: boolean;
    manual_paste: boolean;
    /** Whether the owner provided a freeform business brief */
    business_brief: boolean;
    overall_confidence: ConfidenceLevel;
  };
  confidence_summary: {
    high_confidence_fields: string[];
    low_confidence_fields: string[];
    missing_fields: string[];
  };
}

/**
 * A competitor entry from the upgraded competitor agent.
 * Every competitor must include a citation URL.
 * If no URL was found during research the entry is marked unverified.
 */
export interface VerifiedCompetitor {
  name: string;
  description: string;
  website_url: string;          // Required — empty string if not found
  unverified: boolean;          // true when website_url is missing
  strengths: string[];
  weaknesses: string[];
  market_position: string;
  specific_weakness_to_exploit?: string; // The one gap we can own
}

export interface VerifiedCompetitorAnalysis {
  direct_competitors: VerifiedCompetitor[];
  indirect_competitors: Array<{ name: string; description: string; website_url?: string; unverified?: boolean }>;
  competitive_advantages: string[];
  market_gaps: string[];
  pricing_landscape: string;
  differentiation_opportunities: string[];
  verification_note: string;    // Summary of what was and wasn't verified
}

// ============================================
// SPRINT 2 — HUMAN CHECKPOINT TYPES
// ============================================

/**
 * Checkpoint 1: Research Validation (after Phase 1)
 * User confirms competitor list accuracy and flags bad audience assumptions.
 */
export interface ResearchValidationFeedback {
  checkpoint_type: 'research_validation';
  confirmed_competitors: string[];           // Competitor names the user confirmed as accurate
  removed_competitors: string[];             // Competitor names the user deleted as wrong
  audience_corrections: string;             // Free-text corrections to audience assumptions
  additional_competitors: string;           // Any competitors the user adds manually
  approved: boolean;
}

/**
 * Checkpoint 2: Positioning Approval (after Positioning agent)
 * User approves or requests regeneration of the brand positioning.
 */
export interface PositioningApprovalFeedback {
  checkpoint_type: 'positioning_approval';
  approved: boolean;
  regeneration_note?: string;               // Why the user wants a new version
  approved_positioning_statement?: string;  // The exact statement the user approved
}

/**
 * Checkpoint 3: Message Approval (after Messaging agent)
 * User stars 2 favorites and flags messages they'd never say.
 */
export interface MessageApprovalFeedback {
  checkpoint_type: 'message_approval';
  starred_messages: string[];               // 2 favourite messages → become mandatory in Specificity Pack
  flagged_messages: string[];               // Messages to avoid → become banned_angles in Specificity Pack
  missing_message_note?: string;            // Free text for a message angle that's missing
}

/**
 * Checkpoint 4: First Content Batch Review (after Week 1 content generation)
 * User stars best posts (style reference for Weeks 2-4) and flags worst.
 */
export interface ContentBatchReviewFeedback {
  checkpoint_type: 'content_batch_review';
  starred_post_ids: string[];               // IDs of posts to use as style reference
  flagged_post_ids: string[];               // Posts to avoid replicating
  free_text_feedback: string;               // General direction notes
}

/**
 * Checkpoint 5: Visual Direction Approval (before image batch generation)
 * User picks one of 3 visual art direction concepts.
 */
export interface VisualDirectionFeedback {
  checkpoint_type: 'visual_direction';
  selected_concept_index: 0 | 1 | 2;
  selected_concept: VisualDirectionConcept;
}

/** One of 3 visual direction concepts presented at Checkpoint 5 */
export interface VisualDirectionConcept {
  name: string;                 // e.g. "Bold & Direct"
  description: string;          // One-sentence mood description
  hex_palette: string[];        // 3-4 hex codes
  mood_word: string;            // Single adjective
  photographer_reference?: string;  // e.g. "Annie Leibovitz" or "Wes Anderson film"
  sample_scene: string;         // One-sentence scene description
}

/**
 * Style reference built from starred posts at Checkpoint 4.
 * Injected into Weeks 2-4 content generation prompts.
 */
export interface StyleReference {
  starred_post_count: number;
  current_style_guide?: string;       // Synthesised style guide prose from AI analysis
  common_voice_patterns: string[];    // Extracted patterns from starred posts
  hook_style: string;                 // Dominant hook format from starred posts
  tone_descriptors: string[];         // Words describing the voice of starred posts
  avoid_patterns: string[];           // Patterns from flagged posts to avoid
  raw_feedback: string;               // User's free-text notes
}

/**
 * Result from the Content Quality Gate agent.
 * Score < 7 triggers an automatic rewrite.
 */
export interface ContentQualityScore {
  piece_id: string;
  original_content: string;
  score: number;                        // 1–10
  passed: boolean;                      // score >= 7
  banned_phrases_found: string[];       // Any BANNED_PHRASES detected
  specificity_test: 'pass' | 'fail';   // Could any competitor say this?
  hook_test: 'pass' | 'fail';          // Would this stop a scroll?
  eye_roll_test: 'pass' | 'fail';      // Does it sound like every other brand?
  rewrite_needed: boolean;
  rewritten_content?: string;           // Only present when rewrite_needed = true
  rewrite_notes: string;               // What was wrong and what was changed
}

/**
 * All checkpoint feedback collected across Sprint 2 checkpoints.
 * Stored on SharedState and persisted to Supabase.
 */
export interface CheckpointFeedbackCollection {
  checkpoint_1?: ResearchValidationFeedback;
  checkpoint_2?: PositioningApprovalFeedback;
  checkpoint_3?: MessageApprovalFeedback;
  checkpoint_4?: ContentBatchReviewFeedback;
  checkpoint_5?: VisualDirectionFeedback;
  style_reference?: StyleReference;      // Derived from checkpoint_4 starred posts
}

// ============================================
// SPRINT 3 — CINEMATIC VISUAL TYPES
// ============================================

/**
 * Platform-specific image specifications.
 * Ensures every brief is crop-safe for the intended platform.
 */
export interface PlatformImageSpec {
  platform: 'instagram_square' | 'instagram_portrait' | 'linkedin_banner' | 'twitter_header';
  dimensions: string;          // e.g. "1080x1080px"
  aspect_ratio: string;        // e.g. "1:1"
  safe_zone: string;           // Where text/logos can live safely
  text_placement_note: string; // Platform-specific cropping warning
}

/**
 * A cinematic image brief produced by the Image Art Director agent.
 * Replaces the generic VisualConcept / image_generation_prompt string.
 * Every field is mandatory — no placeholders accepted.
 */
export interface CinematicBrief {
  post_id: string;

  // Art direction
  composition_rule: string;          // e.g. "Rule of thirds — subject at left intersection, negative space right"
  lighting_setup: string;            // e.g. "Single Rembrandt key light from upper left, soft fill from right, no hard shadows"
  color_palette: {
    primary: string;                  // Hex code
    secondary: string;                // Hex code
    accent: string;                   // Hex code
    background: string;               // Hex code
    palette_rationale: string;        // Why these colors serve the brand and message
  };
  photographer_reference: string;    // e.g. "Annie Leibovitz environmental portraiture" or "Wes Anderson symmetrical compositions"
  film_reference?: string;           // e.g. "Blade Runner 2049 — isolated figures in vast spaces"

  // Subject
  subject_detail: {
    demographic: string;              // e.g. "Late-30s woman, South Asian, natural makeup, relaxed expression"
    expression: string;               // e.g. "Quiet confidence, slight upturn at corner of mouth — not a full smile"
    body_language: string;            // e.g. "Leaning forward, elbows on desk, engaged — ownership posture"
    environment: string;              // e.g. "Minimal home office, single potted plant, morning light from left window"
    wardrobe?: string;                // e.g. "Muted navy linen shirt, no logos, no watches"
  };

  // Mood & story
  mood_word: string;                 // Single adjective: e.g. "Determined"
  mood_sentence: string;             // e.g. "The moment before a decision that changes everything"
  story_the_image_tells: string;     // e.g. "She already knows the answer — she's just confirming it"

  // Text overlay
  text_overlay_zones: {
    safe_zones: string[];             // e.g. ["bottom-left third", "top strip above subject"]
    avoid_zones: string[];            // e.g. ["center of frame — subject's face", "right edge — crops on mobile"]
  };

  // What NOT to do
  avoid: string[];                   // e.g. ["stock-photo smile", "forced eye contact with camera", "generic office background", "laptop as prop"]

  // Platform specs
  platform_spec: PlatformImageSpec;

  // Negative prompt for AI image generation
  negative_prompt: string;

  // Final narrative prompt (200+ words) for AI image generation
  image_generation_prompt: string;
}

// ============================================
// SPRINT 4 — PLATFORM SPECIALISTS + FEEDBACK LOOP TYPES
// ============================================

/**
 * Psychological Architecture profile — built by the Psychological Architecture agent.
 * Maps the deep psychological forces driving customer behaviour: Jobs to Be Done,
 * identity transformation, the villain, fear, and moment of truth.
 * Injected into all platform-specialist content generators.
 */
export interface PsychologicalProfile {
  /** Jobs to Be Done framework — scalar strings, not arrays */
  jobs_to_be_done: {
    functional_job: string;       // "I need to [do the task]" — the practical outcome
    emotional_job: string;        // "I want to feel [emotion]" — the internal state
    social_job: string;           // "I want to be seen as [identity]" — the social signal
  };
  /** Identity transformation — who they go from/to */
  identity_transformation_map: {
    from_identity: string;        // Who they are before the product (the identity they're escaping)
    to_identity: string;          // Who they become after (the identity they aspire to)
    transformation_moment: string; // The exact moment they realise the change has happened
    identity_statement: string;   // "I went from ___ to ___" — one quotable sentence
  };
  /** Forces at play in the buying decision */
  the_villain: string;            // The enemy — the force, person, or system holding them back
  the_fear: string;               // The specific fear if they don't act (vivid, not generic)
  the_moment_of_truth: string;    // The trigger event that makes them finally buy
  /** Four Forces of Progress (JTBD theory) */
  push_forces: string[];          // Pain pushing them away from the status quo
  pull_forces: string[];          // Attraction pulling them toward this product
  anxiety_forces: string[];       // Doubts preventing purchase (what they worry will go wrong)
  habit_forces: string[];         // Status-quo habits pulling them back from change
  /** Platform content implications */
  content_frames: {
    for_awareness: string;        // Frame to open with in top-of-funnel content
    for_consideration: string;    // Frame for mid-funnel — why this product, not others
    for_decision: string;         // Frame for bottom-of-funnel — eliminate last objection
  };
}

/**
 * Feedback Memory — persists user constraint updates across the full 90-day generation cycle.
 * Grows with every checkpoint and starred/flagged post interaction.
 * Injected into every content generation call to ensure the strategy improves over time.
 */
export interface FeedbackMemory {
  version: number;              // Incremented each time constraints update
  last_updated: string;         // ISO date string
  mandatory_angles: string[];   // Accumulates starred messages across all checkpoints
  banned_angles: string[];      // Accumulates flagged messages + recurring banned-phrase violations
  starred_post_ids: string[];   // All post IDs the user has starred across all weeks
  style_patterns: string[];     // Voice patterns extracted from starred posts (e.g. "short punchy sentences")
  hook_style: string;           // Dominant hook format observed in starred posts
  tone_shifts: string[];        // Free-text notes about voice corrections made by the user
  week_feedback: {
    [week: number]: {
      starred_post_ids: string[];
      flagged_post_ids: string[];
      feedback_notes: string;
      style_patterns: string[];  // Patterns unique to that week's feedback
    };
  };
}

// ============================================
// AGENT IDs
// ============================================

export enum AgentID {
  PRODUCT_INTELLIGENCE = 'agent_0_product_intelligence',
  ORCHESTRATOR = 'orchestrator',
  MARKET_INTEL = 'agent_1_market_intel',
  COMPETITOR_ANALYSIS = 'agent_2_competitor',
  AUDIENCE_DISCOVERY = 'agent_3_audience',
  CHANNEL_INTEL = 'agent_4_channel',
  TREND_DETECTION = 'agent_5_trend',
  /** Sprint 1: Voice of Customer agent — runs after Phase 1, feeds Specificity Pack */
  VOICE_OF_CUSTOMER = 'agent_5b_voc',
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
  UI_RENDERER = 'agent_ui_renderer',
  /** Sprint 2: Content Quality Gate — post-generation filter, scores 1-10, auto-rewrites below 7 */
  CONTENT_QUALITY_GATE = 'agent_21_quality_gate',
  /**
   * Sprint 3: Image Art Director — replaces Visual Conceptor.
   * Wieden+Kennedy Creative Director persona. Produces a full CinematicBrief
   * per image: composition rule, lighting, palette, photographer reference,
   * subject detail, mood sentence, story, text placement zones, and what to avoid.
   */
  IMAGE_ART_DIRECTOR = 'agent_22_image_art_director',
  /**
   * Sprint 4: Psychological Architecture agent.
   * Maps JTBD (functional/emotional/social), identity transformation,
   * The Villain, The Fear, and Moment of Truth for the target customer.
   * Output feeds all platform-specialist content generators.
   */
  PSYCHOLOGICAL_ARCHITECTURE = 'agent_23_psychological_architecture',
}

