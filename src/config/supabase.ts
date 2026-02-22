import { createClient } from '@supabase/supabase-js';

// Supabase configuration
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

// Create Supabase client
export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Type definitions for our database tables
export type Brand = {
  id: string;
  brand_name: string;
  brand_slug: string;
  logo_url?: string;
  website?: string;
  industry?: string;
  description?: string;
  owner_id?: string;
  created_at: string;
  updated_at: string;
  settings?: any;
};

export type Strategy = {
  id: string;
  brand_id: string;
  strategy_name: string;
  status: 'draft' | 'in_progress' | 'completed' | 'archived';
  user_input: any;
  phase_1_outputs?: any;
  phase_2_outputs?: any;
  phase_3_outputs?: any;
  final_plan?: any;
  brand_tone_options?: any;
  selected_tone?: any;
  execution_layer?: any;
  daily_content_progress?: any;
  content_360_roadmap?: any;
  // Sprint 0 fields
  scraped_website_data?: any;
  product_intelligence?: any;
  // Sprint 4 fields
  checkpoint_feedback?: any;   // CheckpointFeedbackCollection — starred posts, style reference, etc.
  psychological_profile?: any; // PsychologicalProfile — promoted from phase_1_outputs.psych_architecture
  feedback_memory?: any;       // FeedbackMemory — accumulated across weeks (Sprint 5)
  created_at: string;
  updated_at: string;
  completed_at?: string;
  created_by?: string;
};

export type GeneratedContent = {
  id: string;
  brand_id: string;
  strategy_id: string;
  channel_id: string;
  channel_type: string;
  channel_name: string;
  channel_data: any;
  content: any;
  status: 'generated' | 'not_generated' | 'scheduled' | 'published' | 'archived';
  event_id?: string;  // NEW: Unique identifier for each calendar event
  scheduled_date?: string;  // NEW: Date for scheduling
  scheduled_at?: string;
  published_at?: string;
  published_url?: string;
  generated_at: string;
  created_by?: string;
  metadata?: any;
};

// Test connection function
export const testConnection = async () => {
  try {
    const { data, error } = await supabase
      .from('brands')
      .select('id, brand_name')
      .limit(1);
    
    if (error) {
      console.error('❌ Supabase connection failed:', error);
      return false;
    }
    
    console.log('✅ Supabase connected successfully!');
    console.log('Sample data:', data);
    return true;
  } catch (err) {
    console.error('❌ Supabase connection error:', err);
    return false;
  }
};
