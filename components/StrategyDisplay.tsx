import React, { useState } from 'react';
import { exportToCSV, downloadPackage } from '../utils/localStorage';
import { exportPhasePDF, exportFullStrategyPDF } from '../utils/pdfExport';

interface StrategyDisplayProps {
  plan: any;
  execution: any;
  sharedState?: any;
  brandName?: string;
  campaignName?: string;
}

// ─── Phase / Agent Metadata ──────────────────────────────────────────────────
const PHASE_CONFIG: Record<string, { title: string; subtitle: string; icon: string; color: string; bgColor: string; agents: string[] }> = {
  phase1: {
    title: 'Market Research & Intelligence',
    subtitle: 'Deep market analysis, competitive landscape, and audience insights',
    icon: '🔍',
    color: '#3B82F6',
    bgColor: '#EFF6FF',
    agents: ['market_intel', 'competitor', 'audience', 'channel', 'trend', 'voc'],
  },
  phase2: {
    title: 'Strategic Positioning',
    subtitle: 'Brand positioning, messaging architecture, and campaign strategy',
    icon: '♟️',
    color: '#8B5CF6',
    bgColor: '#F5F3FF',
    agents: ['positioning', 'messaging', 'narrative', 'campaign'],
  },
  phase3: {
    title: 'Tactical Execution Planning',
    subtitle: 'Content strategy, community playbook, and performance framework',
    icon: '🚀',
    color: '#10B981',
    bgColor: '#ECFDF5',
    agents: ['content', 'community', 'performance'],
  },
};

const AGENT_META: Record<string, { name: string; icon: string; color: string; bgColor: string; description: string }> = {
  market_intel: { name: 'Market Intelligence', icon: '📊', color: '#3B82F6', bgColor: '#EFF6FF', description: 'Market size, growth trends, and industry dynamics' },
  competitor: { name: 'Competitor Analysis', icon: '♟️', color: '#8B5CF6', bgColor: '#F5F3FF', description: 'Competitive landscape and strategic gaps' },
  audience: { name: 'Audience Discovery', icon: '👥', color: '#EC4899', bgColor: '#FDF2F8', description: 'Target segments, behaviors, and motivations' },
  channel: { name: 'Channel Intelligence', icon: '📣', color: '#F59E0B', bgColor: '#FFFBEB', description: 'Marketing channels and ROI potential' },
  trend: { name: 'Trend Detection', icon: '🔥', color: '#EF4444', bgColor: '#FEF2F2', description: 'Emerging trends and content opportunities' },
  voc: { name: 'Voice of Customer', icon: '🎙️', color: '#06B6D4', bgColor: '#ECFEFF', description: 'Real customer language and buying triggers' },
  positioning: { name: 'Brand Positioning', icon: '🎯', color: '#6366F1', bgColor: '#EEF2FF', description: 'Unique market position and differentiation' },
  messaging: { name: 'Messaging Architecture', icon: '💬', color: '#14B8A6', bgColor: '#F0FDFA', description: 'Core messages, taglines, and value propositions' },
  narrative: { name: 'Narrative Design', icon: '📖', color: '#F97316', bgColor: '#FFF7ED', description: 'Story frameworks and emotional hooks' },
  campaign: { name: '90-Day Campaign Plan', icon: '📅', color: '#8B5CF6', bgColor: '#F5F3FF', description: 'Campaign roadmap and phased execution' },
  content: { name: 'Content Strategy', icon: '✏️', color: '#3B82F6', bgColor: '#EFF6FF', description: 'Content pillars and editorial calendar' },
  community: { name: 'Community Playbook', icon: '🤝', color: '#10B981', bgColor: '#ECFDF5', description: 'Community engagement and outreach tactics' },
  performance: { name: 'Performance Framework', icon: '📈', color: '#F59E0B', bgColor: '#FFFBEB', description: 'KPIs, tracking, and success metrics' },
};

// ─── Value Renderer ───────────────────────────────────────────────────────────
function renderValue(value: any, depth = 0): React.ReactNode {
  if (value === null || value === undefined) {
    return <span style={{ color: '#9CA3AF', fontStyle: 'italic', fontSize: 13 }}>Not available</span>;
  }
  if (typeof value === 'string') {
    if (value.length === 0) return <span style={{ color: '#9CA3AF', fontStyle: 'italic' }}>Empty</span>;
    if (value.length > 100) {
      return <p style={{ color: '#374151', fontSize: 14, lineHeight: 1.7, margin: '4px 0', whiteSpace: 'pre-wrap' }}>{value}</p>;
    }
    return <span style={{ color: '#374151', fontSize: 14 }}>{value}</span>;
  }
  if (typeof value === 'number') {
    return <span style={{ color: '#6366F1', fontWeight: 700, fontSize: 15 }}>{value > 1000 ? value.toLocaleString() : String(value)}</span>;
  }
  if (typeof value === 'boolean') {
    return (
      <span style={{ color: value ? '#10B981' : '#EF4444', fontWeight: 700, fontSize: 13 }}>
        {value ? '✓ Yes' : '✗ No'}
      </span>
    );
  }
  if (Array.isArray(value)) {
    if (value.length === 0) return <span style={{ color: '#9CA3AF', fontStyle: 'italic' }}>None</span>;
    if (value.every(v => typeof v === 'string' && v.length < 80)) {
      return (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
          {value.map((item, i) => (
            <span key={i} style={{
              background: '#F3F4F6', color: '#374151', padding: '4px 10px',
              borderRadius: 20, fontSize: 12, fontWeight: 500, border: '1px solid #E5E7EB',
            }}>
              {item}
            </span>
          ))}
        </div>
      );
    }
    return (
      <ul style={{ margin: '6px 0', paddingLeft: 20 }}>
        {value.map((item, i) => (
          <li key={i} style={{ marginBottom: 6, color: '#374151', fontSize: 13, lineHeight: 1.6 }}>
            {typeof item === 'object' ? renderValue(item, depth + 1) : String(item)}
          </li>
        ))}
      </ul>
    );
  }
  if (typeof value === 'object') {
    if (depth > 3) {
      return (
        <pre style={{ fontSize: 11, background: '#F9FAFB', padding: 8, borderRadius: 6, overflow: 'auto', maxHeight: 200 }}>
          {JSON.stringify(value, null, 2)}
        </pre>
      );
    }
    return (
      <div style={{ marginTop: 4 }}>
        {Object.entries(value).map(([k, v]) => (
          <div key={k} style={{ marginBottom: 10, paddingLeft: depth > 0 ? 12 : 0 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4 }}>
              {k.replace(/_/g, ' ')}
            </div>
            {renderValue(v, depth + 1)}
          </div>
        ))}
      </div>
    );
  }
  return <span style={{ fontSize: 13, color: '#374151' }}>{String(value)}</span>;
}

// ─── Agent Card ───────────────────────────────────────────────────────────────
function AgentOutputCard({ agentKey, data }: { agentKey: string; data: any }) {
  const [expanded, setExpanded] = useState(false);
  const meta = AGENT_META[agentKey] || { name: agentKey, icon: '📋', color: '#6366F1', bgColor: '#EEF2FF', description: '' };
  const isEmpty = data === null || data === undefined;
  const hasContent = !isEmpty && Object.keys(data || {}).length > 0;

  return (
    <div style={{
      border: `2px solid ${isEmpty ? '#FEE2E2' : meta.bgColor}`,
      borderRadius: 14,
      overflow: 'hidden',
      marginBottom: 12,
      background: 'white',
      boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
    }}>
      {/* Card Header */}
      <button
        onClick={() => !isEmpty && hasContent && setExpanded(!expanded)}
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          padding: '14px 18px',
          background: isEmpty ? '#FEF2F2' : meta.bgColor,
          border: 'none',
          cursor: isEmpty ? 'not-allowed' : 'pointer',
          textAlign: 'left',
        }}
      >
        <div style={{
          width: 36, height: 36, borderRadius: 10,
          background: 'white', display: 'flex', alignItems: 'center',
          justifyContent: 'center', fontSize: 18, flexShrink: 0,
          boxShadow: `0 2px 8px ${meta.color}33`,
        }}>
          {meta.icon}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 14, fontWeight: 800, color: isEmpty ? '#DC2626' : meta.color }}>
            {meta.name}
          </div>
          <div style={{ fontSize: 12, color: isEmpty ? '#EF4444' : '#6B7280', marginTop: 1 }}>
            {isEmpty ? 'Agent failed — no output' : meta.description}
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
          <span style={{
            background: isEmpty ? '#FEE2E2' : '#DCFCE7',
            color: isEmpty ? '#DC2626' : '#16A34A',
            padding: '3px 10px', borderRadius: 12, fontSize: 11, fontWeight: 700,
          }}>
            {isEmpty ? 'Failed' : 'Complete'}
          </span>
          {!isEmpty && hasContent && (
            <span style={{ fontSize: 18, color: meta.color, fontWeight: 700 }}>
              {expanded ? '▲' : '▼'}
            </span>
          )}
        </div>
      </button>

      {/* Card Content */}
      {expanded && !isEmpty && (
        <div style={{ padding: '16px 20px', borderTop: `1px solid ${meta.bgColor}` }}>
          {renderValue(data)}
        </div>
      )}
    </div>
  );
}

// ─── Phase Panel ──────────────────────────────────────────────────────────────
function PhasePanel({
  phaseKey,
  phaseData,
  brandName,
  campaignName,
}: {
  phaseKey: string;
  phaseData: Record<string, any>;
  brandName: string;
  campaignName: string;
}) {
  const meta = PHASE_CONFIG[phaseKey];
  if (!meta) return null;

  const totalAgents = meta.agents.filter(k => phaseData[k] !== undefined).length;
  const completedAgents = meta.agents.filter(k => phaseData[k] !== null && phaseData[k] !== undefined).length;
  const failedAgents = meta.agents.filter(k => phaseData[k] === null).length;

  return (
    <div style={{ marginBottom: 32 }}>
      {/* Phase Header */}
      <div style={{
        background: `linear-gradient(135deg, ${meta.color}, ${meta.color}BB)`,
        borderRadius: '16px 16px 0 0',
        padding: '20px 24px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: 24 }}>{meta.icon}</span>
          <div>
            <div style={{ fontSize: 16, fontWeight: 900, color: 'white' }}>{meta.title}</div>
            <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.8)', marginTop: 2 }}>{meta.subtitle}</div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ textAlign: 'center', background: 'rgba(255,255,255,0.15)', padding: '6px 14px', borderRadius: 10 }}>
            <div style={{ fontSize: 18, fontWeight: 900, color: 'white' }}>{completedAgents}/{totalAgents}</div>
            <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.7)' }}>AGENTS</div>
          </div>
          <button
            onClick={() => exportPhasePDF(phaseKey, phaseData, brandName, campaignName)}
            style={{
              background: 'rgba(255,255,255,0.2)',
              border: '1.5px solid rgba(255,255,255,0.5)',
              color: 'white',
              padding: '8px 14px',
              borderRadius: 10,
              cursor: 'pointer',
              fontSize: 12,
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            📥 Download PDF
          </button>
        </div>
      </div>

      {/* Agent Cards */}
      <div style={{
        border: `2px solid ${meta.color}33`,
        borderTop: 'none',
        borderRadius: '0 0 16px 16px',
        padding: 16,
        background: '#FAFAFA',
      }}>
        {failedAgents > 0 && (
          <div style={{
            background: '#FEF2F2', border: '2px solid #FCA5A5',
            borderRadius: 10, padding: '10px 16px', marginBottom: 12,
            display: 'flex', alignItems: 'center', gap: 8,
          }}>
            <span style={{ fontSize: 16 }}>⚠️</span>
            <span style={{ fontSize: 13, color: '#DC2626', fontWeight: 700 }}>
              {failedAgents} agent{failedAgents > 1 ? 's' : ''} failed. Retry them from the checkpoint view for complete analysis.
            </span>
          </div>
        )}
        {meta.agents
          .filter(k => phaseData[k] !== undefined)
          .map(k => (
            <AgentOutputCard key={k} agentKey={k} data={phaseData[k]} />
          ))}
      </div>
    </div>
  );
}

// ─── Week 1 Content Calendar Panel ───────────────────────────────────────────
function ContentCalendarPanel({ dailyContent, brandName, campaignName }: {
  dailyContent: any[];
  brandName: string;
  campaignName: string;
}) {
  const [expandedDay, setExpandedDay] = useState<number | null>(null);

  return (
    <div style={{ marginBottom: 32 }}>
      <div style={{
        background: 'linear-gradient(135deg,#EF4444,#DC2626)',
        borderRadius: '16px 16px 0 0',
        padding: '20px 24px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: 24 }}>📆</span>
          <div>
            <div style={{ fontSize: 16, fontWeight: 900, color: 'white' }}>Week 1 Content Calendar</div>
            <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.8)', marginTop: 2 }}>
              {dailyContent.length} days of content ready to execute
            </div>
          </div>
        </div>
        <button
          onClick={() => exportToCSV(dailyContent)}
          style={{
            background: 'rgba(255,255,255,0.2)',
            border: '1.5px solid rgba(255,255,255,0.5)',
            color: 'white', padding: '8px 14px',
            borderRadius: 10, cursor: 'pointer',
            fontSize: 12, fontWeight: 700,
            display: 'flex', alignItems: 'center', gap: 6,
          }}
        >
          📄 Export CSV
        </button>
      </div>

      <div style={{
        border: '2px solid #FCA5A533', borderTop: 'none',
        borderRadius: '0 0 16px 16px', padding: 16, background: '#FAFAFA',
      }}>
        {dailyContent.map((day: any, i: number) => {
          const isExpanded = expandedDay === i;
          return (
            <div key={i} style={{
              border: '2px solid #FEE2E2', borderRadius: 12,
              marginBottom: 10, overflow: 'hidden', background: 'white',
            }}>
              <button
                onClick={() => setExpandedDay(isExpanded ? null : i)}
                style={{
                  width: '100%', display: 'flex', alignItems: 'center',
                  gap: 12, padding: '12px 16px',
                  background: isExpanded ? '#FEF2F2' : 'white',
                  border: 'none', cursor: 'pointer', textAlign: 'left',
                }}
              >
                <span style={{
                  background: '#EF4444', color: 'white', padding: '4px 10px',
                  borderRadius: 8, fontSize: 13, fontWeight: 800, flexShrink: 0,
                }}>
                  Day {day.day_number || i + 1}
                </span>
                <span style={{ flex: 1, fontSize: 14, fontWeight: 700, color: '#111827' }}>
                  {day.topic || 'Content Post'}
                </span>
                {day.platform && (
                  <span style={{
                    background: '#F3F4F6', color: '#6B7280',
                    padding: '3px 10px', borderRadius: 8, fontSize: 12, fontWeight: 600,
                  }}>
                    {day.platform}
                  </span>
                )}
                <span style={{ fontSize: 16, color: '#EF4444' }}>{isExpanded ? '▲' : '▼'}</span>
              </button>
              {isExpanded && (
                <div style={{ padding: '16px', borderTop: '1px solid #FEE2E2' }}>
                  {day.hook && (
                    <div style={{ marginBottom: 12 }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: '#6B7280', textTransform: 'uppercase', marginBottom: 4 }}>Hook</div>
                      <div style={{ background: '#F9FAFB', padding: 10, borderRadius: 8, fontSize: 14, color: '#374151', fontWeight: 600, border: '1px solid #E5E7EB' }}>{day.hook}</div>
                    </div>
                  )}
                  {day.body && (
                    <div style={{ marginBottom: 12 }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: '#6B7280', textTransform: 'uppercase', marginBottom: 4 }}>Content</div>
                      <div style={{ background: '#F9FAFB', padding: 10, borderRadius: 8, fontSize: 14, color: '#374151', lineHeight: 1.6, border: '1px solid #E5E7EB' }}>{day.body}</div>
                    </div>
                  )}
                  {day.cta && (
                    <div style={{ marginBottom: 12 }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: '#6B7280', textTransform: 'uppercase', marginBottom: 4 }}>Call to Action</div>
                      <div style={{ background: '#EEF2FF', padding: 10, borderRadius: 8, fontSize: 14, color: '#6366F1', fontWeight: 700, border: '1px solid #C7D2FE' }}>{day.cta}</div>
                    </div>
                  )}
                  {day.hashtags?.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {day.hashtags.map((tag: string, ti: number) => (
                        <span key={ti} style={{ background: '#DBEAFE', color: '#1E40AF', padding: '3px 10px', borderRadius: 8, fontSize: 12, fontWeight: 500 }}>{tag}</span>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Main StrategyDisplay ─────────────────────────────────────────────────────
const StrategyDisplay: React.FC<StrategyDisplayProps> = ({
  plan,
  execution,
  sharedState,
  brandName = 'Brand',
  campaignName = '',
}) => {
  type Tab = 'overview' | 'phase1' | 'phase2' | 'phase3' | 'content';
  const [activeTab, setActiveTab] = useState<Tab>('overview');

  const phase1 = sharedState?.phase_1_outputs || plan?.phase_1_outputs || {};
  const phase2 = sharedState?.phase_2_outputs || plan?.phase_2_outputs || {};
  const phase3 = sharedState?.phase_3_outputs || plan?.phase_3_outputs || {};
  const dailyContent: any[] =
    execution?.daily_content?.week_1_content_calendar ||
    sharedState?.execution_layer?.daily_content?.week_1_content_calendar ||
    (Array.isArray(sharedState?.execution_layer?.daily_content) ? sharedState.execution_layer.daily_content : []) ||
    [];

  const hasPhase1 = Object.keys(phase1).length > 0;
  const hasPhase2 = Object.keys(phase2).length > 0;
  const hasPhase3 = Object.keys(phase3).length > 0;
  const hasContent = dailyContent.length > 0;

  const tabs: { id: Tab; label: string; icon: string; available: boolean }[] = [
    { id: 'overview', label: 'Overview', icon: '🏠', available: true },
    { id: 'phase1', label: 'Research', icon: '🔍', available: hasPhase1 },
    { id: 'phase2', label: 'Strategy', icon: '♟️', available: hasPhase2 },
    { id: 'phase3', label: 'Execution', icon: '🚀', available: hasPhase3 },
    { id: 'content', label: 'Content', icon: '📆', available: hasContent },
  ];

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto', padding: '0 0 60px' }}>

      {/* ── Header ── */}
      <div style={{
        background: 'linear-gradient(135deg,#4C1D95,#6D28D9)',
        borderRadius: 20, padding: '32px 36px', marginBottom: 24,
        boxShadow: '0 8px 32px rgba(109,40,217,0.25)',
      }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <span style={{ background: '#10B981', color: 'white', padding: '3px 12px', borderRadius: 20, fontSize: 11, fontWeight: 700 }}>
                STRATEGY READY
              </span>
              <span style={{ color: 'rgba(255,255,255,0.6)', fontSize: 12 }}>
                {new Date().toLocaleDateString()}
              </span>
            </div>
            <div style={{ fontSize: 28, fontWeight: 900, color: 'white', marginBottom: 4 }}>{brandName}</div>
            {campaignName && campaignName !== brandName && (
              <div style={{ fontSize: 14, color: 'rgba(255,255,255,0.7)', marginBottom: 8 }}>Campaign: {campaignName}</div>
            )}
            <div style={{ fontSize: 14, color: 'rgba(255,255,255,0.8)' }}>
              Strategic Intelligence Package · {[hasPhase1 && 'Research', hasPhase2 && 'Strategy', hasPhase3 && 'Execution', hasContent && 'Content'].filter(Boolean).join(' · ')}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button
              onClick={() => exportFullStrategyPDF(sharedState || { phase_1_outputs: phase1, phase_2_outputs: phase2, phase_3_outputs: phase3, execution_layer: { daily_content: dailyContent } }, brandName, campaignName)}
              style={{
                background: 'linear-gradient(135deg,#10B981,#059669)',
                color: 'white', padding: '10px 18px', border: 'none',
                borderRadius: 10, fontSize: 13, fontWeight: 700,
                cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6,
                boxShadow: '0 4px 12px rgba(16,185,129,0.4)',
              }}
            >
              📥 Full Strategy PDF
            </button>
            {hasContent && (
              <button
                onClick={() => exportToCSV(dailyContent)}
                style={{
                  background: 'rgba(255,255,255,0.15)',
                  border: '1.5px solid rgba(255,255,255,0.4)',
                  color: 'white', padding: '10px 18px',
                  borderRadius: 10, fontSize: 13, fontWeight: 700,
                  cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6,
                }}
              >
                📄 Export CSV
              </button>
            )}
          </div>
        </div>

        {/* Phase Status Bar */}
        <div style={{ display: 'flex', gap: 10, marginTop: 20, flexWrap: 'wrap' }}>
          {[
            { label: 'Research', done: hasPhase1, color: '#3B82F6' },
            { label: 'Strategy', done: hasPhase2, color: '#8B5CF6' },
            { label: 'Execution', done: hasPhase3, color: '#10B981' },
            { label: 'Content', done: hasContent, color: '#EF4444' },
          ].map(({ label, done, color }) => (
            <div key={label} style={{
              display: 'flex', alignItems: 'center', gap: 6,
              background: done ? `${color}33` : 'rgba(255,255,255,0.08)',
              border: `1px solid ${done ? color : 'rgba(255,255,255,0.2)'}`,
              padding: '5px 12px', borderRadius: 20,
            }}>
              <span style={{ fontSize: 12 }}>{done ? '✅' : '⏳'}</span>
              <span style={{ fontSize: 12, fontWeight: 700, color: done ? 'white' : 'rgba(255,255,255,0.4)' }}>{label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ── Tab Navigation ── */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 24, overflowX: 'auto', paddingBottom: 4 }}>
        {tabs.filter(t => t.available).map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            style={{
              display: 'flex', alignItems: 'center', gap: 7,
              padding: '10px 18px', border: 'none',
              borderRadius: 12, cursor: 'pointer',
              fontSize: 14, fontWeight: 700,
              background: activeTab === tab.id ? '#6366F1' : 'white',
              color: activeTab === tab.id ? 'white' : '#6B7280',
              boxShadow: activeTab === tab.id ? '0 4px 12px rgba(99,102,241,0.35)' : '0 1px 4px rgba(0,0,0,0.08)',
              transition: 'all 0.2s',
              whiteSpace: 'nowrap',
            }}
          >
            <span>{tab.icon}</span>
            {tab.label}
          </button>
        ))}
      </div>

      {/* ── Tab Content ── */}

      {/* Overview Tab */}
      {activeTab === 'overview' && (
        <div>
          {/* Quick stats */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(160px,1fr))', gap: 12, marginBottom: 24 }}>
            {[
              { label: 'Research Agents', value: Object.keys(phase1).length, color: '#3B82F6', icon: '🔍' },
              { label: 'Strategy Agents', value: Object.keys(phase2).length, color: '#8B5CF6', icon: '♟️' },
              { label: 'Execution Agents', value: Object.keys(phase3).length, color: '#10B981', icon: '🚀' },
              { label: 'Content Days', value: dailyContent.length, color: '#EF4444', icon: '📆' },
            ].map(({ label, value, color, icon }) => (
              <div key={label} style={{
                background: 'white', borderRadius: 14, padding: '20px',
                border: `2px solid ${color}22`, textAlign: 'center',
                boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
              }}>
                <div style={{ fontSize: 28, marginBottom: 6 }}>{icon}</div>
                <div style={{ fontSize: 26, fontWeight: 900, color }}>{value}</div>
                <div style={{ fontSize: 12, color: '#6B7280', fontWeight: 600 }}>{label}</div>
              </div>
            ))}
          </div>

          {/* Quick navigation cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 12 }}>
            {tabs.filter(t => t.id !== 'overview' && t.available).map(tab => {
              const colors: Record<string, string> = { phase1: '#3B82F6', phase2: '#8B5CF6', phase3: '#10B981', content: '#EF4444' };
              const color = colors[tab.id] || '#6366F1';
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  style={{
                    background: 'white', borderRadius: 14, padding: '20px',
                    border: `2px solid ${color}22`, cursor: 'pointer',
                    textAlign: 'left', transition: 'all 0.2s',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
                  }}
                  onMouseOver={e => { e.currentTarget.style.borderColor = color; e.currentTarget.style.transform = 'translateY(-2px)'; }}
                  onMouseOut={e => { e.currentTarget.style.borderColor = `${color}22`; e.currentTarget.style.transform = 'translateY(0)'; }}
                >
                  <span style={{ fontSize: 28, display: 'block', marginBottom: 10 }}>{tab.icon}</span>
                  <div style={{ fontSize: 15, fontWeight: 800, color, marginBottom: 4 }}>{tab.label}</div>
                  <div style={{ fontSize: 12, color: '#6B7280', lineHeight: 1.5 }}>
                    {tab.id === 'phase1' && 'Market research, competitive analysis, and audience insights'}
                    {tab.id === 'phase2' && 'Brand positioning, messaging framework, and campaign strategy'}
                    {tab.id === 'phase3' && 'Content strategy, community playbook, and KPIs'}
                    {tab.id === 'content' && 'Week 1 daily content calendar ready to execute'}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Phase 1 Tab */}
      {activeTab === 'phase1' && hasPhase1 && (
        <PhasePanel
          phaseKey="phase1"
          phaseData={phase1}
          brandName={brandName}
          campaignName={campaignName}
        />
      )}

      {/* Phase 2 Tab */}
      {activeTab === 'phase2' && hasPhase2 && (
        <PhasePanel
          phaseKey="phase2"
          phaseData={phase2}
          brandName={brandName}
          campaignName={campaignName}
        />
      )}

      {/* Phase 3 Tab */}
      {activeTab === 'phase3' && hasPhase3 && (
        <PhasePanel
          phaseKey="phase3"
          phaseData={phase3}
          brandName={brandName}
          campaignName={campaignName}
        />
      )}

      {/* Content Calendar Tab */}
      {activeTab === 'content' && hasContent && (
        <ContentCalendarPanel
          dailyContent={dailyContent}
          brandName={brandName}
          campaignName={campaignName}
        />
      )}
    </div>
  );
};

export default StrategyDisplay;
