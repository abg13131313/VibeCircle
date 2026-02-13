/**
 * Secure Gemini Service
 * Calls backend API instead of exposing API key in frontend
 */

import type { SharedState } from '../types';

const API_BASE_URL = process.env.NODE_ENV === 'production'
  ? '/api'  // Production: same domain
  : 'http://localhost:3000/api';  // Development: local serverless

export const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Run an AI agent securely through backend API
 */
export async function runAgentSecure(
  agentId: string,
  state: SharedState,
  sessionId?: string
): Promise<any> {
  console.log(`🔒 Running agent securely via API: ${agentId}`);

  try {
    const response = await fetch(`${API_BASE_URL}/generate-agent`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        agentId,
        state,
        sessionId
      })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || `API returned ${response.status}`);
    }

    const data = await response.json();

    if (!data.success) {
      throw new Error('API returned unsuccessful response');
    }

    console.log(`✅ Agent ${agentId} completed via secure API`);
    return data.result;

  } catch (error: any) {
    console.error(`❌ Secure agent execution failed:`, error);
    throw error;
  }
}

/**
 * Run agent with automatic retry logic
 * Uses centralized retry utility with exponential backoff
 */
export async function runAgentWithRetry(
  agentId: string,
  state: SharedState,
  sessionId?: string,
  maxRetries: number = 5
): Promise<any> {
  // Import retry utility
  const { withRetry } = await import('../utils/retry');

  return withRetry(
    () => runAgentSecure(agentId, state, sessionId),
    {
      maxRetries,
      initialDelayMs: 1000,
      maxDelayMs: 30000,
      backoffMultiplier: 2,
      retryableErrors: ['429', '500', '502', '503', 'timeout', 'network', 'fetch failed'],
      onRetry: (attempt, error) => {
        console.log(`🔄 Agent ${agentId} retry attempt ${attempt} (${error.message})`);
      }
    }
  );
}

/**
 * Generate single day content securely
 */
export async function generateSingleDayContentSecure(
  dayNumber: number,
  previousDays: any[],
  selectedTone: any,
  strategyContext: any,
  sessionId?: string
): Promise<any> {
  const response = await fetch(`${API_BASE_URL}/generate-day-content`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      dayNumber,
      previousDays,
      selectedTone,
      strategyContext,
      sessionId
    })
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Day content generation failed');
  }

  const data = await response.json();
  return data.result;
}

/**
 * Compile final plan securely
 */
export async function compileFinalPlanSecure(
  state: SharedState,
  sessionId?: string
): Promise<any> {
  const response = await fetch(`${API_BASE_URL}/compile-plan`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      state,
      sessionId
    })
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Plan compilation failed');
  }

  const data = await response.json();
  return data.result;
}
