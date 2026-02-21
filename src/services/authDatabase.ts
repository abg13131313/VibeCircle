/**
 * Authenticated Database Service
 * All database operations use the authenticated user's ID
 */

import { supabase } from '../config/supabase';
import type { Brand, Strategy, GeneratedContent } from '../config/supabase';
import type { CampaignPhase, PhaseFeedback, CampaignAdjustment } from '../../types';

/**
 * Get current authenticated user ID
 * Throws error if not authenticated
 */
async function getAuthUserId(): Promise<string> {
  const { data: { user }, error } = await supabase.auth.getUser();

  if (error || !user) {
    throw new Error('User not authenticated. Please log in.');
  }

  return user.id;
}

// Brand operations (authenticated)
export const authBrandService = {
  async getAll(): Promise<Brand[]> {
    const userId = await getAuthUserId();

    const { data, error } = await supabase
      .from('brands')
      .select('*')
      .eq('owner_id', userId)  // ✅ Filter by authenticated user
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  },

  async getById(id: string): Promise<Brand | null> {
    const userId = await getAuthUserId();

    const { data, error } = await supabase
      .from('brands')
      .select('*')
      .eq('id', id)
      .eq('owner_id', userId)  // ✅ Ensure user owns this brand
      .single();

    if (error) throw error;
    return data;
  },

  async create(brand: Omit<Brand, 'id' | 'owner_id' | 'created_at' | 'updated_at'>): Promise<Brand> {
    const userId = await getAuthUserId();

    const { data, error } = await supabase
      .from('brands')
      .insert({
        ...brand,
        owner_id: userId  // ✅ Set authenticated user as owner
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async update(id: string, updates: Partial<Brand>): Promise<Brand> {
    const userId = await getAuthUserId();

    const { data, error } = await supabase
      .from('brands')
      .update(updates)
      .eq('id', id)
      .eq('owner_id', userId)  // ✅ Ensure user owns this brand
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async delete(id: string): Promise<void> {
    const userId = await getAuthUserId();

    const { error } = await supabase
      .from('brands')
      .delete()
      .eq('id', id)
      .eq('owner_id', userId);  // ✅ Ensure user owns this brand

    if (error) throw error;
  }
};

// Strategy operations (authenticated)
export const authStrategyService = {
  async getAll(brandId: string): Promise<Strategy[]> {
    const userId = await getAuthUserId();

    // First verify user owns the brand
    const { data: brand } = await supabase
      .from('brands')
      .select('id')
      .eq('id', brandId)
      .eq('owner_id', userId)
      .single();

    if (!brand) {
      throw new Error('Brand not found or unauthorized');
    }

    const { data, error } = await supabase
      .from('strategies')
      .select('*')
      .eq('brand_id', brandId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  },

  async getById(id: string): Promise<Strategy | null> {
    const userId = await getAuthUserId();

    const { data, error } = await supabase
      .from('strategies')
      .select(`
        *,
        brands!inner (
          id,
          owner_id
        )
      `)
      .eq('id', id)
      .eq('brands.owner_id', userId)  // ✅ Ensure user owns parent brand
      .single();

    if (error) throw error;
    return data;
  },

  async create(strategy: Omit<Strategy, 'id' | 'created_at' | 'updated_at' | 'created_by'>): Promise<Strategy> {
    const userId = await getAuthUserId();

    // Verify user owns the brand
    const { data: brand } = await supabase
      .from('brands')
      .select('id')
      .eq('id', strategy.brand_id)
      .eq('owner_id', userId)
      .single();

    if (!brand) {
      throw new Error('Brand not found or unauthorized');
    }

    const { data, error } = await supabase
      .from('strategies')
      .insert({
        ...strategy,
        created_by: userId  // ✅ Set authenticated user as creator
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async update(id: string, updates: Partial<Strategy>): Promise<Strategy> {
    const userId = await getAuthUserId();

    // Verify ownership through brand
    const { data: existing } = await supabase
      .from('strategies')
      .select(`
        id,
        brands!inner (
          owner_id
        )
      `)
      .eq('id', id)
      .eq('brands.owner_id', userId)
      .single();

    if (!existing) {
      throw new Error('Strategy not found or unauthorized');
    }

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

// Generated content operations (authenticated)
export const authContentService = {
  async getByStrategy(strategyId: string): Promise<GeneratedContent[]> {
    const userId = await getAuthUserId();

    // Verify ownership
    const { data: strategy } = await supabase
      .from('strategies')
      .select(`
        id,
        brands!inner (
          owner_id
        )
      `)
      .eq('id', strategyId)
      .eq('brands.owner_id', userId)
      .single();

    if (!strategy) {
      throw new Error('Strategy not found or unauthorized');
    }

    const { data, error } = await supabase
      .from('generated_content')
      .select('*')
      .eq('strategy_id', strategyId)
      .order('generated_at', { ascending: false });

    if (error) throw error;
    return data || [];
  },

  async create(content: Omit<GeneratedContent, 'id' | 'generated_at' | 'created_by'>): Promise<GeneratedContent> {
    const userId = await getAuthUserId();

    // Verify ownership
    const { data: strategy } = await supabase
      .from('strategies')
      .select(`
        id,
        brand_id,
        brands!inner (
          owner_id
        )
      `)
      .eq('id', content.strategy_id)
      .eq('brands.owner_id', userId)
      .single();

    if (!strategy) {
      throw new Error('Strategy not found or unauthorized');
    }

    const { data, error } = await supabase
      .from('generated_content')
      .insert({
        ...content,
        brand_id: strategy.brand_id,
        created_by: userId  // ✅ Set authenticated user as creator
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async upsert(content: Partial<GeneratedContent>): Promise<GeneratedContent> {
    const userId = await getAuthUserId();

    if (!content.strategy_id) {
      throw new Error('strategy_id is required');
    }

    // Verify ownership
    const { data: strategy } = await supabase
      .from('strategies')
      .select(`
        id,
        brand_id,
        brands!inner (
          owner_id
        )
      `)
      .eq('id', content.strategy_id)
      .eq('brands.owner_id', userId)
      .single();

    if (!strategy) {
      throw new Error('Strategy not found or unauthorized');
    }

    const { data, error } = await supabase
      .from('generated_content')
      .upsert({
        ...content,
        brand_id: strategy.brand_id,
        created_by: userId
      }, {
        onConflict: 'strategy_id,channel_id,event_id',
        ignoreDuplicates: false
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async update(id: string, updates: Partial<GeneratedContent>): Promise<GeneratedContent> {
    const userId = await getAuthUserId();

    // Verify ownership
    const { data: existing } = await supabase
      .from('generated_content')
      .select(`
        id,
        strategies!inner (
          id,
          brands!inner (
            owner_id
          )
        )
      `)
      .eq('id', id)
      .eq('strategies.brands.owner_id', userId)
      .single();

    if (!existing) {
      throw new Error('Content not found or unauthorized');
    }

    const { data, error } = await supabase
      .from('generated_content')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data;
  }
};

// Website scraping data operations (authenticated)
export const authWebsiteScrapingService = {
  async create(data: Record<string, any>): Promise<any> {
    const userId = await getAuthUserId();

    // Verify user owns the strategy's brand before inserting
    const { data: strategy } = await supabase
      .from('strategies')
      .select(`id, brands!inner (owner_id)`)
      .eq('id', data.strategy_id)
      .eq('brands.owner_id', userId)
      .single();

    if (!strategy) {
      throw new Error('Strategy not found or unauthorized');
    }

    const { data: row, error } = await supabase
      .from('website_scraping_data')
      .insert(data)
      .select()
      .single();

    if (error) throw error;
    return row;
  }
};

// Campaign phase operations (authenticated)
export const authPhaseService = {
  async getAllByStrategy(strategyId: string): Promise<CampaignPhase[]> {
    const userId = await getAuthUserId();

    // Verify user owns the parent brand through strategy
    const { data: strategy } = await supabase
      .from('strategies')
      .select(`
        id,
        brands!inner (
          owner_id
        )
      `)
      .eq('id', strategyId)
      .eq('brands.owner_id', userId)
      .single();

    if (!strategy) {
      throw new Error('Strategy not found or unauthorized');
    }

    const { data, error } = await supabase
      .from('campaign_phases')
      .select('*')
      .eq('strategy_id', strategyId)
      .order('phase_number', { ascending: true });

    if (error) throw error;
    return (data || []) as CampaignPhase[];
  },

  async getById(phaseId: string): Promise<CampaignPhase | null> {
    const userId = await getAuthUserId();

    const { data, error } = await supabase
      .from('campaign_phases')
      .select(`
        *,
        strategies!inner (
          id,
          brands!inner (
            owner_id
          )
        )
      `)
      .eq('id', phaseId)
      .eq('strategies.brands.owner_id', userId)
      .single();

    if (error) throw error;
    return data as CampaignPhase | null;
  }
};

// Export authenticated database service
export const authDb = {
  brands: authBrandService,
  strategies: authStrategyService,
  content: authContentService,
  phases: authPhaseService,
  websiteScraping: authWebsiteScrapingService
};
