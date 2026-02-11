import { supabase } from '../config/supabase';
import type { Brand, Strategy, GeneratedContent } from '../config/supabase';
import type { CampaignPhase, PhaseFeedback, CampaignAdjustment } from '../../types';

// Brand operations
export const brandService = {
  async getAll(): Promise<Brand[]> {
    const { data, error } = await supabase
      .from('brands')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return data || [];
  },
  
  async getById(id: string): Promise<Brand | null> {
    const { data, error } = await supabase
      .from('brands')
      .select('*')
      .eq('id', id)
      .single();
    
    if (error) throw error;
    return data;
  },
  
  async create(brand: Partial<Brand>): Promise<Brand> {
    const { data, error } = await supabase
      .from('brands')
      .insert(brand)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  }
};

// Strategy operations
export const strategyService = {
  async getAll(brandId: string): Promise<Strategy[]> {
    const { data, error } = await supabase
      .from('strategies')
      .select('*')
      .eq('brand_id', brandId)
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return data || [];
  },
  
  async getById(id: string): Promise<Strategy | null> {
    const { data, error } = await supabase
      .from('strategies')
      .select('*')
      .eq('id', id)
      .single();
    
    if (error) throw error;
    return data;
  },
  
  async create(strategy: Partial<Strategy>): Promise<Strategy> {
    const { data, error } = await supabase
      .from('strategies')
      .insert(strategy)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },
  
  async update(id: string, updates: Partial<Strategy>): Promise<Strategy> {
    const { data, error } = await supabase
      .from('strategies')
      .update(updates)
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  }
};

// Generated content operations
export const contentService = {
  async getByStrategy(strategyId: string): Promise<GeneratedContent[]> {
    const { data, error } = await supabase
      .from('generated_content')
      .select('*')
      .eq('strategy_id', strategyId)
      .order('generated_at', { ascending: false });
    
    if (error) throw error;
    return data || [];
  },
  
  async create(content: Partial<GeneratedContent>): Promise<GeneratedContent> {
    const { data, error } = await supabase
      .from('generated_content')
      .insert(content)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  // NEW: Upsert method to insert or update based on unique constraint
  async upsert(content: Partial<GeneratedContent>): Promise<GeneratedContent> {
    console.log('[TERMINAL] 🔄 Upserting content with event_id:', content.event_id);
    
    const { data, error } = await supabase
      .from('generated_content')
      .upsert(content, {
        onConflict: 'strategy_id,channel_id,event_id',
        ignoreDuplicates: false // Update existing row if conflict
      })
      .select()
      .single();

    if (error) {
      console.error('[TERMINAL] ❌ Upsert failed:', error);
      throw error;
    }
    
    console.log('[TERMINAL] ✅ Content upserted successfully, id:', data.id);
    return data;
  },

  async update(id: string, updates: Partial<GeneratedContent>): Promise<GeneratedContent> {
    const { data, error } = await supabase
      .from('generated_content')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async getById(id: string): Promise<GeneratedContent | null> {
    const { data, error } = await supabase
      .from('generated_content')
      .select('*')
      .eq('id', id)
      .single();

    if (error) throw error;
    return data;
  }
};

// Campaign Phase operations
export const phaseService = {
  async getAllByStrategy(strategyId: string): Promise<CampaignPhase[]> {
    const { data, error } = await supabase
      .from('campaign_phases')
      .select('*')
      .eq('strategy_id', strategyId)
      .order('phase_number', { ascending: true });
    
    if (error) throw error;
    return data || [];
  },
  
  async getCurrentPhase(strategyId: string): Promise<CampaignPhase | null> {
    // Get current week from strategy
    const { data: strategy } = await supabase
      .from('strategies')
      .select('current_week')
      .eq('id', strategyId)
      .single();
    
    if (!strategy) return null;
    
    // Get phase for current week
    const { data, error } = await supabase
      .from('campaign_phases')
      .select('*')
      .eq('strategy_id', strategyId)
      .eq('phase_number', strategy.current_week)
      .single();
    
    if (error) return null;
    return data;
  },
  
  async getById(phaseId: string): Promise<CampaignPhase | null> {
    const { data, error } = await supabase
      .from('campaign_phases')
      .select('*')
      .eq('id', phaseId)
      .single();
    
    if (error) throw error;
    return data;
  },
  
  async create(phase: Partial<CampaignPhase>): Promise<CampaignPhase> {
    const { data, error } = await supabase
      .from('campaign_phases')
      .insert(phase)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },
  
  async createBulk(phases: Partial<CampaignPhase>[]): Promise<CampaignPhase[]> {
    const { data, error } = await supabase
      .from('campaign_phases')
      .insert(phases)
      .select();
    
    if (error) throw error;
    return data || [];
  },
  
  async update(phaseId: string, updates: Partial<CampaignPhase>): Promise<CampaignPhase> {
    const { data, error } = await supabase
      .from('campaign_phases')
      .update(updates)
      .eq('id', phaseId)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },
  
  async complete(phaseId: string): Promise<CampaignPhase> {
    const { data, error } = await supabase
      .from('campaign_phases')
      .update({ 
        status: 'completed', 
        completed_at: new Date().toISOString() 
      })
      .eq('id', phaseId)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },
  
  async activate(phaseId: string): Promise<CampaignPhase> {
    const { data, error } = await supabase
      .from('campaign_phases')
      .update({ 
        status: 'active', 
        activated_at: new Date().toISOString() 
      })
      .eq('id', phaseId)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  }
};

// Phase Feedback operations
export const feedbackService = {
  async getByPhase(phaseId: string): Promise<PhaseFeedback[]> {
    const { data, error } = await supabase
      .from('phase_feedback')
      .select('*')
      .eq('phase_id', phaseId)
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return data || [];
  },
  
  async getByStrategy(strategyId: string): Promise<PhaseFeedback[]> {
    const { data, error } = await supabase
      .from('phase_feedback')
      .select('*')
      .eq('strategy_id', strategyId)
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return data || [];
  },
  
  async create(feedback: Partial<PhaseFeedback>): Promise<PhaseFeedback> {
    const { data, error } = await supabase
      .from('phase_feedback')
      .insert(feedback)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },
  
  async update(feedbackId: string, updates: Partial<PhaseFeedback>): Promise<PhaseFeedback> {
    const { data, error } = await supabase
      .from('phase_feedback')
      .update(updates)
      .eq('id', feedbackId)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },
  
  async markActioned(feedbackId: string): Promise<PhaseFeedback> {
    const { data, error } = await supabase
      .from('phase_feedback')
      .update({ 
        status: 'actioned', 
        actioned_at: new Date().toISOString() 
      })
      .eq('id', feedbackId)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  }
};

// Campaign Adjustment operations
export const adjustmentService = {
  async getByStrategy(strategyId: string): Promise<CampaignAdjustment[]> {
    const { data, error } = await supabase
      .from('campaign_adjustments')
      .select('*')
      .eq('strategy_id', strategyId)
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return data || [];
  },
  
  async getByPhase(phaseId: string): Promise<CampaignAdjustment[]> {
    const { data, error } = await supabase
      .from('campaign_adjustments')
      .select('*')
      .eq('phase_id', phaseId)
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return data || [];
  },
  
  async create(adjustment: Partial<CampaignAdjustment>): Promise<CampaignAdjustment> {
    const { data, error } = await supabase
      .from('campaign_adjustments')
      .insert(adjustment)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },
  
  async implement(adjustmentId: string): Promise<CampaignAdjustment> {
    const { data, error } = await supabase
      .from('campaign_adjustments')
      .update({ 
        status: 'implemented', 
        implemented_at: new Date().toISOString() 
      })
      .eq('id', adjustmentId)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  }
};

// Website Scraping Data operations
export interface WebsiteScrapingData {
  id?: string;
  strategy_id: string;
  brand_id: string;
  url: string;
  scraped_at?: string;
  success: boolean;
  error?: string;
  warning?: string;
  page_title?: string;
  meta_description?: string;
  meta_keywords?: string;
  og_title?: string;
  og_description?: string;
  og_image?: string;
  h1_headings?: string[];
  h2_headings?: string[];
  h3_headings?: string[];
  paragraphs?: string[];
  internal_links?: string[];
  external_links?: string[];
  images?: any[];
  has_nav?: boolean;
  has_footer?: boolean;
  has_blog?: boolean;
  has_products?: boolean;
  has_pricing?: boolean;
  has_about?: boolean;
  has_contact?: boolean;
  product_features?: string[];
  value_propositions?: string[];
  target_audience_hints?: string[];
  company_mission?: string;
  unique_selling_points?: string[];
  used_in_orchestrator?: boolean;
  used_in_phase_1?: boolean;
  used_in_phase_2?: boolean;
  used_in_phase_3?: boolean;
  used_in_content_generation?: boolean;
  created_at?: string;
  updated_at?: string;
}

export const websiteScrapingService = {
  async getByStrategy(strategyId: string): Promise<WebsiteScrapingData | null> {
    const { data, error } = await supabase
      .from('website_scraping_data')
      .select('*')
      .eq('strategy_id', strategyId)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    if (error && error.code !== 'PGRST116') throw error; // PGRST116 = no rows
    return data;
  },

  async create(scrapingData: Partial<WebsiteScrapingData>): Promise<WebsiteScrapingData> {
    const { data, error } = await supabase
      .from('website_scraping_data')
      .insert(scrapingData)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async update(id: string, updates: Partial<WebsiteScrapingData>): Promise<WebsiteScrapingData> {
    const { data, error } = await supabase
      .from('website_scraping_data')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async markUsedInPhase(id: string, phase: 'orchestrator' | 'phase_1' | 'phase_2' | 'phase_3' | 'content_generation'): Promise<void> {
    const updateField = `used_in_${phase}`;
    await supabase
      .from('website_scraping_data')
      .update({ [updateField]: true })
      .eq('id', id);
  }
};

// Export all services
export const db = {
  brands: brandService,
  strategies: strategyService,
  content: contentService,
  phases: phaseService,
  feedback: feedbackService,
  adjustments: adjustmentService,
  websiteScraping: websiteScrapingService
};
