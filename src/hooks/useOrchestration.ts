/**
 * Orchestration Hook
 *
 * Encapsulates the multi-agent orchestration pipeline logic.
 * This is the centralized entry point for running AI agents in phases,
 * managing state transitions, and persisting results.
 *
 * Extracted from App.tsx to improve maintainability and testability.
 * The hook manages:
 * - Phase-based agent execution (Phase 1-5)
 * - Sequential agent execution with rate limiting
 * - Incremental DB persistence after each agent
 * - Error recovery and retry logic
 * - State synchronization between React state and stateRef
 */

import { useRef, useCallback } from 'react';
import { AGENT_KEY_MAP, PHASE_1_AGENT_IDS, PHASE_2_AGENT_IDS, PHASE_3_AGENT_IDS, PHASE_1_RATE_LIMIT_DELAY_MS, AGENT_RATE_LIMIT_DELAY_MS, logger } from '../../shared/constants';
import type { AgentID, SharedState } from '../../types';

export interface OrchestrationConfig {
  runAgent: (agentId: string, state: SharedState) => Promise<any>;
  updateAgent: (id: string, updates: any) => void;
  sleep: (ms: number) => Promise<void>;
  authDb: any;
}

/**
 * Helper to run a single phase of agents sequentially with rate limiting.
 * Returns the updated phase outputs object.
 */
export async function runPhaseAgents(
  agentIds: readonly string[],
  state: SharedState,
  phaseOutputsKey: 'phase_1_outputs' | 'phase_2_outputs' | 'phase_3_outputs',
  config: OrchestrationConfig,
  strategyId: string | null,
  delayMs: number = AGENT_RATE_LIMIT_DELAY_MS
): Promise<Record<string, any>> {
  const outputs: Record<string, any> = { ...state[phaseOutputsKey] };

  for (const id of agentIds) {
    const key = AGENT_KEY_MAP[id] || id;

    // Skip if already completed (for resume scenarios)
    if (outputs[key] && typeof outputs[key] === 'object') {
      logger.debug(`Skipping already-completed agent: ${id}`);
      continue;
    }

    logger.debug(`Starting agent: ${id}`);
    config.updateAgent(id, { status: 'running' });

    try {
      const res = await config.runAgent(id, state);
      outputs[key] = res;
      config.updateAgent(id, { status: 'completed', output: res });

      // Persist incrementally to DB
      if (strategyId && Object.keys(outputs).length > 0) {
        await config.authDb.strategies.update(strategyId, {
          [phaseOutputsKey]: { ...outputs }
        });
      }
    } catch (e: any) {
      console.error(`Agent ${id} failed:`, e.message);
      config.updateAgent(id, { status: 'error', error: e.message });
      outputs[key] = null;
    }

    await config.sleep(delayMs);
  }

  return outputs;
}

/**
 * Hook that provides orchestration state management.
 * Prevents duplicate orchestration runs via a running ref.
 */
export function useOrchestrationGuard() {
  const runningRef = useRef(false);

  const isRunning = useCallback(() => runningRef.current, []);

  const acquire = useCallback((): boolean => {
    if (runningRef.current) return false;
    runningRef.current = true;
    return true;
  }, []);

  const release = useCallback(() => {
    runningRef.current = false;
  }, []);

  return { isRunning, acquire, release };
}
