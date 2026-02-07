import React, { useState } from 'react';

interface PhaseCheckpointProps {
  phaseNumber: number;
  phaseData: Record<string, any>;
  onContinue: () => void;
  onAdjust: () => void;
  onRetryAgent?: (agentKey: string) => void;
  onRestartPhase?: () => void;
  renderedHtml?: string;
  onExportPDF?: () => void;
}

const PHASE_META: Record<number, { title: string; subtitle: string; nextLabel: string; color: string; bgGradient: string }> = {
  1: {
    title: 'Phase 1: Market Research Complete',
    subtitle: 'Review the market intelligence findings before we build your strategy.',
    nextLabel: 'Proceed to Strategy Synthesis',
    color: 'blue',
    bgGradient: 'from-blue-600 to-blue-800',
  },
  2: {
    title: 'Phase 2: Strategy Synthesis Complete',
    subtitle: 'Review your brand positioning and messaging before tactical planning.',
    nextLabel: 'Proceed to Execution Planning',
    color: 'violet',
    bgGradient: 'from-violet-600 to-violet-800',
  },
  3: {
    title: 'Phase 3: Execution Plan Complete',
    subtitle: 'Review the execution framework before final compilation.',
    nextLabel: 'Compile Final Plan',
    color: 'emerald',
    bgGradient: 'from-emerald-600 to-emerald-800',
  },
};

const AGENT_LABELS: Record<string, { name: string; icon: string; description: string }> = {
  // Phase 1
  market_intel: { name: 'Market Intelligence', icon: 'fa-chart-line', description: 'Market trends, size, growth dynamics, and industry signals' },
  competitor: { name: 'Competitor Analysis', icon: 'fa-chess', description: 'Competitive landscape, strategies, strengths, and gaps' },
  audience: { name: 'Audience Discovery', icon: 'fa-users', description: 'Target segments, behaviors, motivations, and pain points' },
  channel: { name: 'Channel Intelligence', icon: 'fa-bullhorn', description: 'Marketing channel recommendations and ROI potential' },
  trend: { name: 'Trend Detection', icon: 'fa-fire', description: 'Emerging trends, viral content patterns, and opportunities' },
  // Phase 2
  positioning: { name: 'Brand Positioning', icon: 'fa-crosshairs', description: 'Unique market position and differentiation strategy' },
  messaging: { name: 'Messaging Architecture', icon: 'fa-comment-dots', description: 'Core messages, taglines, and value propositions' },
  narrative: { name: 'Narrative Design', icon: 'fa-book-open', description: 'Story frameworks, brand narratives, and emotional hooks' },
  campaign: { name: '90-Day Campaign Plan', icon: 'fa-calendar-alt', description: 'Campaign roadmap, milestones, and phased execution' },
  // Phase 3
  content: { name: 'Content Strategy', icon: 'fa-pencil-alt', description: 'Content pillars, topics, editorial calendar, and formats' },
  community: { name: 'Community Playbook', icon: 'fa-people-arrows', description: 'Community engagement strategy and outreach tactics' },
  performance: { name: 'Performance Framework', icon: 'fa-tachometer-alt', description: 'KPIs, tracking framework, and success metrics' },
};

function renderValue(value: any, depth = 0): React.ReactNode {
  if (value === null || value === undefined) return <span className="text-slate-400 italic">Not available</span>;

  if (Array.isArray(value)) {
    if (value.length === 0) return <span className="text-slate-400 italic">None</span>;
    // If array of strings
    if (typeof value[0] === 'string') {
      return (
        <ul className="list-disc list-inside space-y-1 ml-2">
          {value.map((item, i) => (
            <li key={i} className="text-slate-700 text-sm">{item}</li>
          ))}
        </ul>
      );
    }
    // Array of objects
    return (
      <div className="space-y-3 mt-2">
        {value.map((item, i) => (
          <div key={i} className="bg-slate-50 rounded-lg p-3 border border-slate-100">
            {typeof item === 'object' ? renderValue(item, depth + 1) : <span className="text-sm">{String(item)}</span>}
          </div>
        ))}
      </div>
    );
  }

  if (typeof value === 'object') {
    return (
      <div className={`space-y-2 ${depth > 0 ? '' : 'mt-2'}`}>
        {Object.entries(value).map(([k, v]) => (
          <div key={k} className={depth > 1 ? 'ml-3' : ''}>
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">{k.replace(/_/g, ' ')}</span>
            <div className="mt-0.5">{renderValue(v, depth + 1)}</div>
          </div>
        ))}
      </div>
    );
  }

  return <span className="text-sm text-slate-700">{String(value)}</span>;
}

const PhaseCheckpoint: React.FC<PhaseCheckpointProps> = ({
  phaseNumber,
  phaseData,
  onContinue,
  onAdjust,
  onRetryAgent,
  onRestartPhase,
  renderedHtml,
  onExportPDF,
}) => {
  const meta = PHASE_META[phaseNumber];
  const entries = Object.entries(phaseData || {});
  const [expandedAgents, setExpandedAgents] = useState<Set<string>>(new Set(entries.map(([k]) => k)));
  const [viewMode, setViewMode] = useState<'cards' | 'html'>(renderedHtml ? 'html' : 'cards');

  const toggleAgent = (key: string) => {
    setExpandedAgents(prev => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const successCount = entries.filter(([, v]) => v !== null).length;
  const failedCount = entries.filter(([, v]) => v === null).length;

  if (!meta) return null;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Phase Header */}
      <div className={`bg-gradient-to-r ${meta.bgGradient} rounded-2xl p-8 text-white shadow-xl`}>
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
                <i className="fas fa-check text-lg"></i>
              </div>
              <h2 className="text-2xl font-bold">{meta.title}</h2>
            </div>
            <p className="text-white/80 text-sm mt-1">{meta.subtitle}</p>
          </div>
          <div className="text-right">
            <div className="text-3xl font-black">{successCount}/{entries.length}</div>
            <div className="text-white/70 text-xs">agents completed</div>
          </div>
        </div>

        {/* Failed agents warning */}
        {failedCount > 0 && (
          <div className="mt-4 bg-white/10 rounded-xl p-3 flex items-center gap-3">
            <i className="fas fa-exclamation-triangle text-amber-300"></i>
            <span className="text-sm">{failedCount} agent(s) returned no data. You can retry them individually or continue with available results.</span>
          </div>
        )}
      </div>

      {/* View Toggle */}
      {renderedHtml && (
        <div className="flex gap-2 justify-center">
          <button
            onClick={() => setViewMode('cards')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition ${viewMode === 'cards' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
          >
            <i className="fas fa-th-large mr-2"></i>Agent Cards
          </button>
          <button
            onClick={() => setViewMode('html')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition ${viewMode === 'html' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
          >
            <i className="fas fa-file-alt mr-2"></i>Formatted View
          </button>
          {onExportPDF && (
            <button
              onClick={onExportPDF}
              className="px-4 py-2 rounded-lg text-sm font-medium bg-rose-50 text-rose-600 hover:bg-rose-100 transition"
            >
              <i className="fas fa-file-pdf mr-2"></i>Export PDF
            </button>
          )}
        </div>
      )}

      {/* HTML View */}
      {viewMode === 'html' && renderedHtml && (
        <div className="bg-white rounded-2xl shadow-md p-8 border border-slate-100"
          dangerouslySetInnerHTML={{ __html: renderedHtml }}
        />
      )}

      {/* Card View - Agent-by-agent breakdown */}
      {viewMode === 'cards' && (
        <div className="space-y-4">
          {entries.map(([key, value]) => {
            const agentInfo = AGENT_LABELS[key] || { name: key.replace(/_/g, ' '), icon: 'fa-robot', description: '' };
            const isExpanded = expandedAgents.has(key);
            const hasData = value !== null && value !== undefined;

            return (
              <div key={key} className={`bg-white rounded-2xl shadow-sm border overflow-hidden transition-all ${hasData ? 'border-slate-100' : 'border-amber-200 bg-amber-50/30'}`}>
                {/* Agent Header */}
                <button
                  onClick={() => toggleAgent(key)}
                  className="w-full px-6 py-4 flex items-center justify-between hover:bg-slate-50/50 transition"
                >
                  <div className="flex items-center gap-4">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${hasData ? `bg-${meta.color}-100 text-${meta.color}-600` : 'bg-amber-100 text-amber-600'}`}>
                      <i className={`fas ${agentInfo.icon}`}></i>
                    </div>
                    <div className="text-left">
                      <h3 className="text-sm font-bold text-slate-900">{agentInfo.name}</h3>
                      <p className="text-xs text-slate-500">{agentInfo.description}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    {!hasData && onRetryAgent && (
                      <button
                        onClick={(e) => { e.stopPropagation(); onRetryAgent(key); }}
                        className="px-3 py-1.5 bg-amber-100 text-amber-700 text-xs font-semibold rounded-lg hover:bg-amber-200 transition"
                      >
                        <i className="fas fa-redo mr-1"></i>Retry
                      </button>
                    )}
                    <span className={`text-xs font-semibold px-2 py-1 rounded-full ${hasData ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                      {hasData ? 'Complete' : 'No Data'}
                    </span>
                    <i className={`fas fa-chevron-down text-slate-400 transition-transform ${isExpanded ? 'rotate-180' : ''}`}></i>
                  </div>
                </button>

                {/* Agent Data */}
                {isExpanded && hasData && (
                  <div className="px-6 pb-5 border-t border-slate-100">
                    <div className="pt-4">
                      {renderValue(value)}
                    </div>
                  </div>
                )}

                {isExpanded && !hasData && (
                  <div className="px-6 pb-5 border-t border-amber-100">
                    <p className="text-sm text-amber-700 pt-3">
                      This agent did not return results. This may be due to an API timeout or rate limit.
                      {onRetryAgent ? ' Click "Retry" to run this agent again.' : ''}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex gap-4 justify-center pt-4 flex-wrap">
        <button
          onClick={onAdjust}
          className="px-6 py-3.5 bg-slate-100 text-slate-700 font-semibold rounded-xl hover:bg-slate-200 transition"
        >
          <i className="fas fa-arrow-left mr-2"></i>Adjust Inputs
        </button>
        {onRestartPhase && (
          <button
            onClick={onRestartPhase}
            className="px-6 py-3.5 bg-amber-50 text-amber-700 font-semibold rounded-xl border border-amber-200 hover:bg-amber-100 transition"
          >
            <i className="fas fa-redo mr-2"></i>Restart Phase {phaseNumber}
          </button>
        )}
        <button
          onClick={onContinue}
          className={`px-8 py-3.5 bg-gradient-to-r ${meta.bgGradient} text-white font-bold rounded-xl shadow-lg hover:shadow-xl transition transform hover:scale-[1.02]`}
        >
          {meta.nextLabel}<i className="fas fa-arrow-right ml-2"></i>
        </button>
      </div>
    </div>
  );
};

export default PhaseCheckpoint;
