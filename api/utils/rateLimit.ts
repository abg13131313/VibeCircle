/**
 * Rate Limiting Utility
 * Prevents API cost explosions and abuse
 */

import { createClient } from '@supabase/supabase-js';

// Server-side only: prefer non-VITE_ env vars (VITE_ vars are exposed to the browser bundle)
const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || ''; // Server-side only!

// Create admin client for quota checks (bypasses RLS)
const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

export interface QuotaCheckResult {
  allowed: boolean;
  limits: {
    monthly_budget_usd: number;
    daily_request_limit: number;
    hourly_request_limit: number;
  };
  current: {
    month_spend: number;
    day_requests: number;
    hour_requests: number;
  };
  remaining: {
    budget: number;
    daily_requests: number;
    hourly_requests: number;
  };
}

export interface UsageRecord {
  operationType: 'agent_generation' | 'content_creation' | 'image_generation' | 'scraping' | 'compilation';
  tokensUsed: number;
  costUsd: number;
  campaignId?: string;
  agentId?: string;
  modelUsed?: string;
  durationMs?: number;
  success: boolean;
  errorMessage?: string;
}

/**
 * Estimate cost for an AI operation
 * Based on Gemini pricing as of 2024
 */
export function estimateCost(
  model: string = 'gemini-2.0-flash-exp',
  estimatedTokens: number = 2000
): number {
  const pricing: Record<string, { input: number; output: number }> = {
    'gemini-2.0-flash-exp': { input: 0.00, output: 0.00 }, // Free during preview
    'gemini-1.5-flash': { input: 0.075 / 1000000, output: 0.30 / 1000000 },
    'gemini-1.5-pro': { input: 1.25 / 1000000, output: 5.00 / 1000000 },
    'gemini-imagen': { input: 0.00, output: 0.04 } // $0.04 per image
  };

  const modelPricing = pricing[model] || pricing['gemini-1.5-flash'];

  // Assume 50/50 split between input and output tokens
  const inputTokens = estimatedTokens * 0.5;
  const outputTokens = estimatedTokens * 0.5;

  const cost = (inputTokens * modelPricing.input) + (outputTokens * modelPricing.output);

  return Number(cost.toFixed(4));
}

/**
 * Check if user has remaining quota
 */
export async function checkQuota(
  userId: string,
  estimatedCost: number = 0.00
): Promise<QuotaCheckResult> {
  try {
    // Call database function to check quota
    const { data, error } = await supabaseAdmin.rpc('check_user_quota', {
      p_user_id: userId,
      p_estimated_cost: estimatedCost
    });

    if (error) {
      console.error('❌ Quota check error:', error);
      throw new Error(`Quota check failed: ${error.message}`);
    }

    return data as QuotaCheckResult;
  } catch (error) {
    console.error('❌ Quota check exception:', error);
    throw error;
  }
}

/**
 * Record API usage
 */
export async function recordUsage(
  userId: string,
  usage: UsageRecord
): Promise<string> {
  try {
    const { data, error } = await supabaseAdmin.rpc('record_api_usage', {
      p_user_id: userId,
      p_operation_type: usage.operationType,
      p_tokens_used: usage.tokensUsed,
      p_cost_usd: usage.costUsd,
      p_campaign_id: usage.campaignId || null,
      p_agent_id: usage.agentId || null,
      p_model_used: usage.modelUsed || null,
      p_duration_ms: usage.durationMs || null,
      p_success: usage.success,
      p_error_message: usage.errorMessage || null
    });

    if (error) {
      console.error('❌ Usage recording error:', error);
      throw new Error(`Usage recording failed: ${error.message}`);
    }

    return data as string; // Returns usage ID
  } catch (error) {
    console.error('❌ Usage recording exception:', error);
    throw error;
  }
}

/**
 * Middleware to check quota before expensive operations
 */
export async function withQuotaCheck<T>(
  userId: string,
  operation: string,
  estimatedCost: number,
  fn: () => Promise<T>
): Promise<T> {
  console.log(`🔒 Checking quota for user ${userId} (${operation}, ~$${estimatedCost})`);

  // Check quota
  const quotaCheck = await checkQuota(userId, estimatedCost);

  if (!quotaCheck.allowed) {
    const reasons: string[] = [];

    if (quotaCheck.remaining.budget <= 0) {
      reasons.push(`Monthly budget exceeded ($${quotaCheck.limits.monthly_budget_usd})`);
    }
    if (quotaCheck.remaining.daily_requests <= 0) {
      reasons.push(`Daily request limit exceeded (${quotaCheck.limits.daily_request_limit})`);
    }
    if (quotaCheck.remaining.hourly_requests <= 0) {
      reasons.push(`Hourly request limit exceeded (${quotaCheck.limits.hourly_request_limit})`);
    }

    throw new Error(`Quota exceeded: ${reasons.join(', ')}`);
  }

  console.log(`✅ Quota check passed. Remaining: $${quotaCheck.remaining.budget.toFixed(2)} budget, ${quotaCheck.remaining.hourly_requests} hourly requests`);

  // Execute operation
  const startTime = Date.now();
  let success = false;
  let result: T;
  let errorMessage: string | undefined;

  try {
    result = await fn();
    success = true;
    return result;
  } catch (error: any) {
    success = false;
    errorMessage = error.message || 'Unknown error';
    throw error;
  } finally {
    const durationMs = Date.now() - startTime;

    // Record usage (fire and forget - don't block on this)
    recordUsage(userId, {
      operationType: 'agent_generation',
      tokensUsed: 2000, // Estimate - replace with actual if available
      costUsd: estimatedCost,
      modelUsed: 'gemini-2.0-flash-exp',
      durationMs,
      success,
      errorMessage
    }).catch(err => {
      console.error('❌ Failed to record usage:', err);
    });
  }
}

/**
 * Get user's current usage stats
 */
export async function getUserUsageStats(userId: string): Promise<any> {
  const { data, error } = await supabaseAdmin
    .from('api_usage')
    .select('*')
    .eq('user_id', userId)
    .gte('created_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()) // Last 30 days
    .order('created_at', { ascending: false });

  if (error) throw error;

  const totalCost = data?.reduce((sum, record) => sum + parseFloat(String(record.cost_usd)), 0) || 0;
  const totalTokens = data?.reduce((sum, record) => sum + record.tokens_used, 0) || 0;

  return {
    total_requests: data?.length || 0,
    total_cost_usd: totalCost.toFixed(2),
    total_tokens: totalTokens,
    recent_usage: data?.slice(0, 10) || []
  };
}
