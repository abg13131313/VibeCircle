
import React, { useState, useEffect, useRef } from 'react';
import { AgentProgress, AgentStatus } from '../types';

interface Props {
  agents: AgentProgress[];
  onRetry?: () => void;
  onRestartPhase?: (phaseNum: number) => void;
}

const PHASE_INFO: Record<number, { title: string; description: string; color: string; bgColor: string; borderColor: string }> = {
  0: {
    title: 'Intake & Preparation',
    description: 'Scraping your website and building a product snapshot from all inputs',
    color: 'text-slate-700',
    bgColor: 'bg-slate-50',
    borderColor: 'border-slate-200',
  },
  1: {
    title: 'Phase 1: Market Research',
    description: '5 agents analyzing market trends, competitors, audience, channels, and emerging trends in parallel',
    color: 'text-blue-700',
    bgColor: 'bg-blue-50',
    borderColor: 'border-blue-200',
  },
  2: {
    title: 'Phase 2: Strategy Synthesis',
    description: '4 agents crafting your brand positioning, messaging architecture, narrative frameworks, and 90-day campaign plan',
    color: 'text-violet-700',
    bgColor: 'bg-violet-50',
    borderColor: 'border-violet-200',
  },
  3: {
    title: 'Phase 3: Execution Planning',
    description: '3 agents building your content strategy, community playbook, and performance measurement framework',
    color: 'text-emerald-700',
    bgColor: 'bg-emerald-50',
    borderColor: 'border-emerald-200',
  },
  4: {
    title: 'Final Compilation',
    description: 'Consolidating all research and strategy into your unified marketing plan',
    color: 'text-amber-700',
    bgColor: 'bg-amber-50',
    borderColor: 'border-amber-200',
  },
  5: {
    title: 'Content Generation',
    description: 'Generating brand tone options, daily content schedule, and visual concepts',
    color: 'text-rose-700',
    bgColor: 'bg-rose-50',
    borderColor: 'border-rose-200',
  },
};

const AGENT_DESCRIPTIONS: Record<string, string> = {
  'orchestrator': 'Analyzing product data, website content, and building unified snapshot',
  'agent_1_market_intel': 'Researching market size, growth trends, and industry dynamics',
  'agent_2_competitor': 'Analyzing competitor strategies, strengths, and gaps',
  'agent_3_audience': 'Mapping ideal customer segments, behaviors, and motivations',
  'agent_4_channel': 'Evaluating marketing channels for reach and ROI potential',
  'agent_5_trend': 'Identifying emerging trends and content opportunities',
  'agent_6_positioning': 'Crafting unique brand positioning and market differentiation',
  'agent_7_messaging': 'Building messaging hierarchy, taglines, and value propositions',
  'agent_8_narrative': 'Designing story frameworks and brand narrative arcs',
  'agent_9_campaign': 'Planning 90-day campaign roadmap with milestones',
  'agent_10_content': 'Creating content pillars, topics, and editorial calendar',
  'agent_11_community': 'Building community engagement strategy and outreach plan',
  'agent_12_performance': 'Setting KPIs, tracking framework, and success metrics',
  'final_compilation': 'Merging all outputs into a cohesive strategic plan',
  'agent_17_tone_curator': 'Generating brand tone options based on your identity',
  'agent_18_content_scheduler': 'Creating Week 1 daily content calendar',
  'agent_19_visual_conceptor': 'Designing visual concepts for content',
  'agent_20_package_assembler': 'Assembling final strategy package',
};

const getStatusIcon = (status: AgentStatus) => {
  switch (status) {
    case 'running': return <i className="fas fa-circle-notch fa-spin text-indigo-500"></i>;
    case 'completed': return <i className="fas fa-check-circle text-emerald-500"></i>;
    case 'error': return <i className="fas fa-exclamation-circle text-rose-500"></i>;
    case 'pending': return <i className="far fa-clock text-slate-300"></i>;
    default: return <i className="far fa-circle text-slate-200"></i>;
  }
};

const getStatusLabel = (status: AgentStatus) => {
  switch (status) {
    case 'running': return 'Working...';
    case 'completed': return 'Done';
    case 'error': return 'Failed';
    case 'pending': return 'Queued';
    default: return 'Waiting';
  }
};

function formatElapsed(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  if (minutes === 0) return `${seconds}s`;
  return `${minutes}m ${seconds}s`;
}

const ProgressTracker: React.FC<Props> = ({ agents, onRetry, onRestartPhase }) => {
  // Track when each agent transitioned to 'running', and elapsed time
  const startTimesRef = useRef<Record<string, number>>({});
  const [elapsedTimes, setElapsedTimes] = useState<Record<string, number>>({});
  const [expandedErrors, setExpandedErrors] = useState<Set<string>>(new Set());
  const [tick, setTick] = useState(0);

  // Tick every second to update elapsed time display
  useEffect(() => {
    const id = setInterval(() => setTick(t => t + 1), 1000);
    return () => clearInterval(id);
  }, []);

  // Record start times for newly running agents
  useEffect(() => {
    const now = Date.now();
    agents.forEach(agent => {
      if (agent.status === 'running' && !startTimesRef.current[agent.id]) {
        startTimesRef.current[agent.id] = now;
      }
      // Clear start time if agent is no longer running (completed/error)
      if ((agent.status === 'completed' || agent.status === 'error') && startTimesRef.current[agent.id]) {
        // Keep start time so we can show final elapsed on completed agents if needed
      }
    });

    // Compute elapsed for all running agents
    const elapsed: Record<string, number> = {};
    agents.forEach(agent => {
      if (agent.status === 'running' && startTimesRef.current[agent.id]) {
        elapsed[agent.id] = now - startTimesRef.current[agent.id];
      }
    });
    setElapsedTimes(elapsed);
  }, [agents, tick]);

  const toggleErrorExpanded = (agentId: string) => {
    setExpandedErrors(prev => {
      const next = new Set(prev);
      if (next.has(agentId)) {
        next.delete(agentId);
      } else {
        next.add(agentId);
      }
      return next;
    });
  };

  const phases = [0, 1, 2, 3, 4, 5].map(phaseNum => ({
    ...PHASE_INFO[phaseNum],
    agents: agents.filter(a => a.phase === phaseNum),
    phaseNum,
  })).filter(p => p.agents.length > 0);

  const total = agents.length;
  const completed = agents.filter(a => a.status === 'completed').length;
  const running = agents.filter(a => a.status === 'running').length;
  const errored = agents.filter(a => a.status === 'error').length;
  const progressPercent = Math.round((completed / total) * 100);
  const hasErrors = errored > 0;
  const isStuck = progressPercent === 0 && agents.every(a => a.status === 'idle' || a.status === 'pending');

  const activePhase = phases.find(p => p.agents.some(a => a.status === 'running'));

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Overall Progress Header */}
      <div className="bg-white rounded-2xl shadow-xl p-6 border border-indigo-50">
        <div className="flex justify-between items-center mb-2">
          <div>
            <h3 className="text-xl font-bold text-slate-900">Agent Network Active</h3>
            <p className="text-sm text-slate-500 mt-0.5">
              {running > 0 && `${running} agent${running > 1 ? 's' : ''} working`}
              {running > 0 && completed > 0 && ' · '}
              {completed > 0 && `${completed}/${total} completed`}
              {errored > 0 && ` · ${errored} failed`}
              {running === 0 && completed === 0 && 'Initializing pipeline...'}
            </p>
          </div>
          <span className="text-2xl font-black text-indigo-600">{progressPercent}%</span>
        </div>
        <div className="w-full bg-slate-100 rounded-full h-3">
          <div
            className={`h-3 rounded-full transition-all duration-700 ${hasErrors ? 'bg-amber-500' : 'bg-indigo-600'}`}
            style={{ width: `${Math.max(progressPercent, 2)}%` }}
          />
        </div>

        {/* Heartbeat / connection indicator */}
        {running > 0 && (
          <div className="mt-3 flex items-center gap-2 text-sm">
            <span style={{ display: 'inline-block', width: '8px', height: '8px', borderRadius: '50%', background: '#10B981', animation: 'pulse 1.5s infinite' }} />
            <span className="text-emerald-700 font-medium">Connected — AI is working…</span>
            {activePhase && (
              <>
                <span className="text-slate-400">·</span>
                <span className="text-slate-500">{activePhase.title}</span>
              </>
            )}
          </div>
        )}

        {/* Current activity indicator when no heartbeat */}
        {!running && activePhase && (
          <div className="mt-3 flex items-center gap-2 text-sm text-indigo-600">
            <i className="fas fa-circle-notch fa-spin text-xs"></i>
            <span className="font-medium">{activePhase.title}</span>
            <span className="text-slate-400">- {activePhase.description}</span>
          </div>
        )}
      </div>

      {/* Retry Banner */}
      {(isStuck || hasErrors) && onRetry && (
        <div className="bg-amber-50 border-2 border-amber-200 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <i className="fas fa-exclamation-triangle text-amber-500 text-xl"></i>
              <div>
                <p className="font-semibold text-slate-900">{hasErrors ? 'Some agents encountered errors' : 'Pipeline not started'}</p>
                <p className="text-sm text-slate-600">
                  {hasErrors ? 'Failed agents can be retried. Your completed work is preserved.' : 'Click to begin the analysis.'}
                </p>
              </div>
            </div>
            <button onClick={onRetry}
              className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl shadow-md transition flex items-center space-x-2">
              <i className="fas fa-redo"></i>
              <span>Restart</span>
            </button>
          </div>
        </div>
      )}

      {/* Phase Cards */}
      <div className="space-y-4">
        {phases.map((phase) => {
          const phaseCompleted = phase.agents.filter(a => a.status === 'completed').length;
          const phaseTotal = phase.agents.length;
          const phaseRunning = phase.agents.some(a => a.status === 'running');
          const phaseDone = phaseCompleted === phaseTotal;
          const phasePercent = Math.round((phaseCompleted / phaseTotal) * 100);
          const phaseHasErrors = phase.agents.some(a => a.status === 'error');
          const phaseStuck = !phaseRunning && !phaseDone && phase.agents.every(a => a.status === 'idle' || a.status === 'pending');
          const previousPhaseDone = phase.phaseNum === 0 ? true : phases.find(p => p.phaseNum === phase.phaseNum - 1)?.agents.every(a => a.status === 'completed');
          const showPhaseRestart = onRestartPhase && (phaseHasErrors || (phaseStuck && previousPhaseDone && phase.phaseNum > 0));

          return (
            <div key={phase.phaseNum}
              className={`rounded-2xl border-2 overflow-hidden transition-all duration-300 ${
                phaseRunning ? `${phase.borderColor} shadow-lg` :
                phaseDone ? 'border-emerald-200 bg-emerald-50/30' :
                'border-slate-100 bg-white'
              }`}>
              {/* Phase Header */}
              <div className={`px-5 py-4 flex items-center justify-between ${phaseRunning ? phase.bgColor : ''}`}>
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                    phaseDone ? 'bg-emerald-500 text-white' :
                    phaseRunning ? 'bg-indigo-500 text-white animate-pulse' :
                    'bg-slate-200 text-slate-500'
                  }`}>
                    {phaseDone ? '\u2713' : phase.phaseNum}
                  </div>
                  <div>
                    <h4 className={`text-sm font-bold uppercase tracking-wider ${phase.color}`}>{phase.title}</h4>
                    <p className="text-xs text-slate-500 mt-0.5">{phase.description}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {showPhaseRestart && (
                    <button
                      onClick={(e) => { e.stopPropagation(); onRestartPhase!(phase.phaseNum); }}
                      className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold rounded-lg shadow-sm transition flex items-center gap-1.5"
                    >
                      <i className="fas fa-redo text-[10px]"></i>
                      Restart Phase
                    </button>
                  )}
                  <div className="text-right">
                    <span className={`text-sm font-bold ${phaseDone ? 'text-emerald-600' : phaseRunning ? 'text-indigo-600' : phaseHasErrors ? 'text-rose-500' : 'text-slate-400'}`}>
                      {phasePercent}%
                    </span>
                    <div className="w-24 bg-slate-100 rounded-full h-1.5 mt-1">
                      <div className={`h-1.5 rounded-full transition-all duration-500 ${phaseDone ? 'bg-emerald-500' : phaseHasErrors ? 'bg-rose-500' : 'bg-indigo-500'}`}
                        style={{ width: `${phasePercent}%` }} />
                    </div>
                  </div>
                </div>
              </div>

              {/* Agent List */}
              <div className="px-5 pb-4 pt-1">
                <div className="space-y-2">
                  {phase.agents.map(agent => {
                    const isErrorExpanded = expandedErrors.has(agent.id);
                    const elapsed = elapsedTimes[agent.id];

                    return (
                      <div key={agent.id}
                        className={`flex items-start gap-3 p-2 rounded-lg transition ${
                          agent.status === 'running' ? 'bg-indigo-50' :
                          agent.status === 'error' ? 'bg-rose-50' : ''
                        }`}>
                        <div className="flex-shrink-0 w-5 h-5 flex items-center justify-center mt-0.5">
                          {getStatusIcon(agent.status)}
                        </div>
                        <div className="flex-grow min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-medium text-slate-800">{agent.name}</span>
                            <span className={`text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded ${
                              agent.status === 'running' ? 'bg-indigo-100 text-indigo-700' :
                              agent.status === 'completed' ? 'bg-emerald-100 text-emerald-700' :
                              agent.status === 'error' ? 'bg-rose-100 text-rose-700' :
                              'bg-slate-100 text-slate-500'
                            }`}>
                              {getStatusLabel(agent.status)}
                            </span>
                            {/* Elapsed time for running agents */}
                            {agent.status === 'running' && elapsed !== undefined && (
                              <span className="text-[11px] text-indigo-400 font-mono">
                                {formatElapsed(elapsed)}
                              </span>
                            )}
                          </div>
                          {(agent.status === 'running' || agent.status === 'idle' || agent.status === 'pending') && (
                            <p className="text-[11px] text-slate-400 mt-0.5">
                              {AGENT_DESCRIPTIONS[agent.id] || 'Processing...'}
                            </p>
                          )}
                          {agent.status === 'error' && agent.error && (
                            <div className="mt-0.5">
                              <button
                                onClick={() => toggleErrorExpanded(agent.id)}
                                className="text-[11px] text-rose-500 font-semibold flex items-center gap-1 hover:text-rose-700 transition"
                              >
                                <i className={`fas fa-chevron-${isErrorExpanded ? 'up' : 'down'} text-[9px]`}></i>
                                {isErrorExpanded ? 'Hide error' : 'Show error details'}
                              </button>
                              {isErrorExpanded && (
                                <div className="mt-1 p-2 bg-rose-100 rounded text-[11px] text-rose-700 font-mono break-words whitespace-pre-wrap">
                                  {agent.error}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Info Banner */}
      <div className="bg-indigo-900 text-white rounded-2xl p-5 shadow-2xl overflow-hidden relative">
        <div className="relative z-10 flex items-center space-x-4">
          <div className="w-10 h-10 bg-indigo-500 rounded-full flex items-center justify-center flex-shrink-0">
            <i className="fas fa-brain fa-lg animate-bounce"></i>
          </div>
          <div>
            <p className="font-medium text-sm">
              {running > 0
                ? 'Agents are collaborating in real-time. Each phase builds on the previous one.'
                : completed === total
                  ? 'All agents have completed their analysis. Review the results at each checkpoint.'
                  : 'Pipeline is initializing. Agents will begin processing shortly.'}
            </p>
            <p className="text-indigo-300 text-xs mt-1">
              You'll review results at each phase checkpoint before proceeding.
            </p>
          </div>
        </div>
        <div className="absolute top-0 right-0 p-3 opacity-10">
          <i className="fas fa-network-wired text-8xl"></i>
        </div>
      </div>

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.4; }
        }
      `}</style>
    </div>
  );
};

export default ProgressTracker;
