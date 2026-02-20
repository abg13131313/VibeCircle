import React, { useState } from 'react';
import type { SharedState } from '../types';

interface PhaseReportsProps {
  sharedState: SharedState;
  onRestartPhase?: (phaseNum: number) => void;
}

const AGENT_META: Record<string, { name: string; icon: string; color: string; bgColor: string }> = {
  // Phase 0
  product_intelligence: { name: 'Product Intelligence Dossier', icon: 'fa-file-alt', color: '#0EA5E9', bgColor: '#E0F2FE' },
  // Phase 1
  market_intel: { name: 'Market Intelligence', icon: 'fa-chart-line', color: '#3B82F6', bgColor: '#EFF6FF' },
  competitor: { name: 'Competitor Analysis', icon: 'fa-chess', color: '#8B5CF6', bgColor: '#F5F3FF' },
  audience: { name: 'Audience Discovery', icon: 'fa-users', color: '#EC4899', bgColor: '#FDF2F8' },
  channel: { name: 'Channel Intelligence', icon: 'fa-bullhorn', color: '#F59E0B', bgColor: '#FFFBEB' },
  trend: { name: 'Trend Detection', icon: 'fa-fire', color: '#EF4444', bgColor: '#FEF2F2' },
  // Phase 2
  positioning: { name: 'Brand Positioning', icon: 'fa-crosshairs', color: '#6366F1', bgColor: '#EEF2FF' },
  messaging: { name: 'Messaging Architecture', icon: 'fa-comment-dots', color: '#14B8A6', bgColor: '#F0FDFA' },
  narrative: { name: 'Narrative Design', icon: 'fa-book-open', color: '#F97316', bgColor: '#FFF7ED' },
  campaign: { name: '90-Day Campaign Plan', icon: 'fa-calendar-alt', color: '#8B5CF6', bgColor: '#F5F3FF' },
  // Phase 3
  content: { name: 'Content Strategy', icon: 'fa-pencil-alt', color: '#3B82F6', bgColor: '#EFF6FF' },
  community: { name: 'Community Playbook', icon: 'fa-people-arrows', color: '#10B981', bgColor: '#ECFDF5' },
  performance: { name: 'Performance Framework', icon: 'fa-tachometer-alt', color: '#F59E0B', bgColor: '#FFFBEB' },
};

const PHASE_CONFIG = [
  {
    num: 1,
    title: 'Market Research & Intelligence',
    subtitle: 'Deep market analysis, competitor landscape, and audience insights',
    gradient: 'linear-gradient(135deg, #3B82F6, #1D4ED8)',
    lightBg: '#EFF6FF',
    icon: 'fa-search',
  },
  {
    num: 2,
    title: 'Strategic Positioning',
    subtitle: 'Brand positioning, messaging framework, and campaign strategy',
    gradient: 'linear-gradient(135deg, #8B5CF6, #6D28D9)',
    lightBg: '#F5F3FF',
    icon: 'fa-chess-queen',
  },
  {
    num: 3,
    title: 'Tactical Execution',
    subtitle: 'Content strategy, community outreach, and performance framework',
    gradient: 'linear-gradient(135deg, #10B981, #059669)',
    lightBg: '#ECFDF5',
    icon: 'fa-rocket',
  },
];

// ─── COMPETITOR TRUST BADGE RENDERER ───────────────────────────────────────
// Sprint 0: Renders competitor data with verified/unverified trust indicators.
// User can see at a glance which competitors have confirmed URLs vs AI-inferred.
function renderCompetitorData(data: any): React.ReactNode {
  const directCompetitors: any[] = data?.direct_competitors || [];
  const indirectCompetitors: any[] = data?.indirect_competitors || [];
  const verificationNote: string = data?.verification_note || '';
  const hasUnverified = directCompetitors.some(c => c.unverified) || indirectCompetitors.some(c => c.unverified);

  const VerifiedBadge = () => (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: '4px',
      background: '#D1FAE5', color: '#065F46',
      padding: '2px 8px', borderRadius: '12px',
      fontSize: '11px', fontWeight: 700,
    }}>
      <i className="fas fa-check-circle" style={{ fontSize: '9px' }}></i> Verified
    </span>
  );

  const UnverifiedBadge = () => (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: '4px',
      background: '#FEF3C7', color: '#92400E',
      padding: '2px 8px', borderRadius: '12px',
      fontSize: '11px', fontWeight: 700, cursor: 'help',
    }} title="No website URL confirmed. Review before building strategy on this entry.">
      <i className="fas fa-exclamation-triangle" style={{ fontSize: '9px' }}></i> AI-Inferred
    </span>
  );

  return (
    <div>
      {/* Warning banner if any unverified */}
      {hasUnverified && (
        <div style={{
          background: '#FFFBEB', border: '1px solid #FDE68A',
          borderRadius: '10px', padding: '12px 14px', marginBottom: '16px',
          display: 'flex', alignItems: 'flex-start', gap: '10px',
        }}>
          <i className="fas fa-exclamation-triangle" style={{ color: '#D97706', fontSize: '14px', marginTop: '2px' }}></i>
          <div>
            <p style={{ fontSize: '13px', fontWeight: 700, color: '#92400E', margin: '0 0 4px' }}>
              Some competitors are AI-Inferred
            </p>
            <p style={{ fontSize: '12px', color: '#78350F', margin: 0 }}>
              Entries marked "AI-Inferred" could not be confirmed with a website URL. Review these before the strategy is built on them. You can delete or edit them below.
            </p>
          </div>
        </div>
      )}

      {/* Direct competitors */}
      {directCompetitors.length > 0 && (
        <div style={{ marginBottom: '20px' }}>
          <h4 style={{ fontSize: '13px', fontWeight: 700, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '10px' }}>
            Direct Competitors ({directCompetitors.length})
          </h4>
          <div style={{ display: 'grid', gap: '10px' }}>
            {directCompetitors.map((comp, i) => (
              <div key={i} style={{
                background: 'white',
                border: comp.unverified ? '1px solid #FDE68A' : '1px solid #D1FAE5',
                borderLeft: comp.unverified ? '4px solid #F59E0B' : '4px solid #10B981',
                borderRadius: '10px', padding: '14px 16px',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '15px', fontWeight: 700, color: '#111827' }}>{comp.name}</span>
                    {comp.unverified ? <UnverifiedBadge /> : <VerifiedBadge />}
                  </div>
                  {comp.website_url && (
                    <a
                      href={comp.website_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ fontSize: '11px', color: '#6366F1', textDecoration: 'none', fontWeight: 600 }}
                    >
                      <i className="fas fa-external-link-alt" style={{ marginRight: '3px', fontSize: '9px' }}></i>
                      {comp.website_url.replace(/^https?:\/\//, '').split('/')[0]}
                    </a>
                  )}
                </div>
                {comp.description && (
                  <p style={{ fontSize: '13px', color: '#374151', margin: '0 0 10px', lineHeight: '1.5' }}>{comp.description}</p>
                )}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginTop: '8px' }}>
                  {comp.strengths?.length > 0 && (
                    <div>
                      <p style={{ fontSize: '11px', fontWeight: 700, color: '#10B981', margin: '0 0 4px', textTransform: 'uppercase' }}>Strengths</p>
                      {comp.strengths.map((s: string, j: number) => (
                        <p key={j} style={{ fontSize: '12px', color: '#374151', margin: '2px 0' }}>• {s}</p>
                      ))}
                    </div>
                  )}
                  {comp.weaknesses?.length > 0 && (
                    <div>
                      <p style={{ fontSize: '11px', fontWeight: 700, color: '#EF4444', margin: '0 0 4px', textTransform: 'uppercase' }}>Weaknesses</p>
                      {comp.weaknesses.map((w: string, j: number) => (
                        <p key={j} style={{ fontSize: '12px', color: '#374151', margin: '2px 0' }}>• {w}</p>
                      ))}
                    </div>
                  )}
                </div>
                {comp.specific_weakness_to_exploit && (
                  <div style={{
                    marginTop: '10px', background: '#EEF2FF', borderRadius: '8px', padding: '8px 12px',
                  }}>
                    <p style={{ fontSize: '11px', fontWeight: 700, color: '#4338CA', margin: '0 0 3px', textTransform: 'uppercase' }}>Gap to exploit</p>
                    <p style={{ fontSize: '12px', color: '#3730A3', margin: 0 }}>{comp.specific_weakness_to_exploit}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Indirect competitors */}
      {indirectCompetitors.length > 0 && (
        <div style={{ marginBottom: '16px' }}>
          <h4 style={{ fontSize: '13px', fontWeight: 700, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '10px' }}>
            Indirect Competitors ({indirectCompetitors.length})
          </h4>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {indirectCompetitors.map((comp, i) => (
              <div key={i} style={{
                background: comp.unverified ? '#FFFBEB' : '#F9FAFB',
                border: comp.unverified ? '1px solid #FDE68A' : '1px solid #E5E7EB',
                borderRadius: '8px', padding: '8px 12px',
                display: 'flex', alignItems: 'center', gap: '6px',
              }}>
                <span style={{ fontSize: '13px', fontWeight: 600, color: '#374151' }}>{comp.name}</span>
                {comp.unverified ? <UnverifiedBadge /> : comp.website_url ? <VerifiedBadge /> : null}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Other fields (market gaps, differentiation, etc.) */}
      {['competitive_advantages', 'market_gaps', 'differentiation_opportunities', 'pricing_landscape'].map(field => {
        if (!data?.[field]) return null;
        return (
          <div key={field} style={{ marginBottom: '12px' }}>
            <h4 style={{ fontSize: '12px', fontWeight: 700, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '6px' }}>
              {field.replace(/_/g, ' ')}
            </h4>
            {renderDataValue(data[field])}
          </div>
        );
      })}

      {/* Verification note */}
      {verificationNote && (
        <div style={{
          marginTop: '12px', background: '#F0FDF4', border: '1px solid #BBF7D0',
          borderRadius: '8px', padding: '10px 12px',
        }}>
          <p style={{ fontSize: '12px', color: '#15803D', margin: 0 }}>
            <i className="fas fa-info-circle" style={{ marginRight: '4px' }}></i>
            {verificationNote}
          </p>
        </div>
      )}
    </div>
  );
}

// Smart rendering for different data types
function renderDataValue(value: any, depth = 0): React.ReactNode {
  if (value === null || value === undefined) {
    return <span style={{ color: '#9CA3AF', fontStyle: 'italic' }}>Not available</span>;
  }

  if (typeof value === 'string') {
    // Check for long strings - render as paragraph
    if (value.length > 100) {
      return (
        <p style={{
          color: '#374151',
          fontSize: '14px',
          lineHeight: '1.7',
          margin: '4px 0',
        }}>
          {value}
        </p>
      );
    }
    return <span style={{ color: '#374151', fontSize: '14px' }}>{value}</span>;
  }

  if (typeof value === 'number') {
    return (
      <span style={{
        color: '#6366F1',
        fontWeight: 700,
        fontSize: '15px',
      }}>
        {typeof value === 'number' && value > 1000
          ? value.toLocaleString()
          : String(value)}
      </span>
    );
  }

  if (typeof value === 'boolean') {
    return (
      <span style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '4px',
        color: value ? '#10B981' : '#EF4444',
        fontWeight: 600,
        fontSize: '13px',
      }}>
        <i className={`fas ${value ? 'fa-check-circle' : 'fa-times-circle'}`} style={{ fontSize: '12px' }}></i>
        {value ? 'Yes' : 'No'}
      </span>
    );
  }

  if (Array.isArray(value)) {
    if (value.length === 0) {
      return <span style={{ color: '#9CA3AF', fontStyle: 'italic', fontSize: '13px' }}>None</span>;
    }

    // Array of strings - render as tags/chips
    if (value.every(v => typeof v === 'string' && v.length < 80)) {
      return (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '4px' }}>
          {value.map((item, i) => (
            <span key={i} style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              background: depth === 0 ? '#F3F4F6' : '#E5E7EB',
              color: '#374151',
              padding: '4px 10px',
              borderRadius: '16px',
              fontSize: '12px',
              fontWeight: 500,
              border: '1px solid #E5E7EB',
            }}>
              <span style={{ color: '#6366F1', fontSize: '8px' }}>&#9679;</span>
              {item}
            </span>
          ))}
        </div>
      );
    }

    // Array of strings (long) - render as bullet list
    if (value.every(v => typeof v === 'string')) {
      return (
        <ul style={{ margin: '4px 0', paddingLeft: '0', listStyle: 'none' }}>
          {value.map((item, i) => (
            <li key={i} style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '8px',
              padding: '6px 0',
              borderBottom: i < value.length - 1 ? '1px solid #F3F4F6' : 'none',
              fontSize: '14px',
              color: '#374151',
              lineHeight: '1.5',
            }}>
              <span style={{
                width: '6px', height: '6px',
                background: '#6366F1',
                borderRadius: '50%',
                flexShrink: 0,
                marginTop: '7px',
              }} />
              {item}
            </li>
          ))}
        </ul>
      );
    }

    // Array of objects - render as cards
    return (
      <div style={{ display: 'grid', gap: '8px', marginTop: '6px' }}>
        {value.map((item, i) => (
          <div key={i} style={{
            background: '#FAFAFA',
            border: '1px solid #E5E7EB',
            borderRadius: '10px',
            padding: '12px 14px',
            borderLeft: '3px solid #6366F1',
          }}>
            {typeof item === 'object' && item !== null
              ? renderDataValue(item, depth + 1)
              : <span style={{ fontSize: '14px', color: '#374151' }}>{String(item)}</span>}
          </div>
        ))}
      </div>
    );
  }

  if (typeof value === 'object') {
    const entries = Object.entries(value);
    // Compact view for small objects
    if (entries.length <= 3 && entries.every(([, v]) => typeof v === 'string' || typeof v === 'number')) {
      return (
        <div style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${Math.min(entries.length, 3)}, 1fr)`,
          gap: '8px',
          marginTop: '4px',
        }}>
          {entries.map(([k, v]) => (
            <div key={k} style={{
              background: '#F9FAFB',
              border: '1px solid #E5E7EB',
              borderRadius: '8px',
              padding: '10px 12px',
              textAlign: 'center',
            }}>
              <div style={{
                fontSize: '10px',
                fontWeight: 700,
                color: '#9CA3AF',
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
                marginBottom: '3px',
              }}>
                {k.replace(/_/g, ' ')}
              </div>
              <div style={{ fontSize: '14px', fontWeight: 600, color: '#111827' }}>
                {String(v)}
              </div>
            </div>
          ))}
        </div>
      );
    }

    // Full object view
    return (
      <div style={{ display: 'grid', gap: depth > 0 ? '8px' : '12px', marginTop: depth > 0 ? '4px' : '8px' }}>
        {entries.map(([k, v]) => (
          <div key={k} style={{
            ...(depth === 0 ? {
              background: '#FFFFFF',
              border: '1px solid #E5E7EB',
              borderRadius: '10px',
              padding: '14px 16px',
            } : {}),
          }}>
            <div style={{
              fontSize: depth === 0 ? '12px' : '11px',
              fontWeight: 700,
              color: '#6366F1',
              textTransform: 'uppercase',
              letterSpacing: '0.5px',
              marginBottom: '6px',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}>
              <span style={{
                width: '4px', height: '4px',
                background: '#6366F1',
                borderRadius: '1px',
                transform: 'rotate(45deg)',
              }} />
              {k.replace(/_/g, ' ')}
            </div>
            <div>{renderDataValue(v, depth + 1)}</div>
          </div>
        ))}
      </div>
    );
  }

  return <span style={{ fontSize: '14px', color: '#374151' }}>{String(value)}</span>;
}

export const PhaseReports: React.FC<PhaseReportsProps> = ({ sharedState, onRestartPhase }) => {
  const [selectedPhase, setSelectedPhase] = useState<1 | 2 | 3 | null>(null);
  const [expandedAgents, setExpandedAgents] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState('');

  const hasPhase1 = sharedState.phase_1_outputs && Object.keys(sharedState.phase_1_outputs).length > 0;
  const hasPhase2 = sharedState.phase_2_outputs && Object.keys(sharedState.phase_2_outputs).length > 0;
  const hasPhase3 = sharedState.phase_3_outputs && Object.keys(sharedState.phase_3_outputs).length > 0;

  const toggleAgent = (key: string) => {
    setExpandedAgents(prev => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const expandAll = (outputs: Record<string, any>) => {
    setExpandedAgents(new Set(Object.keys(outputs)));
  };

  const collapseAll = () => {
    setExpandedAgents(new Set());
  };

  const getPhaseOutputs = (phase: 1 | 2 | 3) => {
    if (phase === 1) return sharedState.phase_1_outputs || {};
    if (phase === 2) return sharedState.phase_2_outputs || {};
    return sharedState.phase_3_outputs || {};
  };

  const countDataPoints = (data: any): number => {
    if (!data || typeof data !== 'object') return data ? 1 : 0;
    if (Array.isArray(data)) return data.length;
    return Object.values(data).reduce((sum: number, v) => sum + countDataPoints(v), 0);
  };

  const renderPhaseContent = (phase: 1 | 2 | 3) => {
    const outputs = getPhaseOutputs(phase);
    const config = PHASE_CONFIG.find(p => p.num === phase)!;
    const agents = Object.keys(outputs);

    if (agents.length === 0) {
      return (
        <div style={{
          background: 'white',
          borderRadius: '16px',
          padding: '48px',
          textAlign: 'center',
          border: '2px dashed #E5E7EB',
          marginTop: '16px',
        }}>
          <div style={{ fontSize: '48px', marginBottom: '16px', opacity: 0.5 }}>
            <i className={`fas ${config.icon}`}></i>
          </div>
          <h3 style={{ fontSize: '18px', fontWeight: 700, color: '#374151', marginBottom: '8px' }}>
            Phase Not Completed Yet
          </h3>
          <p style={{ fontSize: '14px', color: '#9CA3AF' }}>
            {config.subtitle}
          </p>
        </div>
      );
    }

    return (
      <div style={{ marginTop: '16px' }}>
        {/* Phase header card */}
        <div style={{
          background: config.gradient,
          borderRadius: '16px',
          padding: '24px 28px',
          color: 'white',
          marginBottom: '16px',
          position: 'relative',
          overflow: 'hidden',
        }}>
          <div style={{ position: 'relative', zIndex: 1 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
                  <i className={`fas ${config.icon}`} style={{ fontSize: '20px' }}></i>
                  <h3 style={{ fontSize: '20px', fontWeight: 800, margin: 0 }}>
                    Phase {phase}: {config.title}
                  </h3>
                </div>
                <p style={{ fontSize: '14px', opacity: 0.85, margin: 0 }}>{config.subtitle}</p>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '28px', fontWeight: 800 }}>{agents.length}</div>
                <div style={{ fontSize: '11px', opacity: 0.75, textTransform: 'uppercase', letterSpacing: '1px' }}>Agents</div>
              </div>
            </div>

            {/* Quick stats row */}
            <div style={{
              display: 'flex',
              gap: '16px',
              marginTop: '16px',
              paddingTop: '14px',
              borderTop: '1px solid rgba(255,255,255,0.2)',
            }}>
              {agents.map(agentKey => {
                const meta = AGENT_META[agentKey];
                const dataPoints = countDataPoints(outputs[agentKey]);
                return (
                  <div key={agentKey} style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    background: 'rgba(255,255,255,0.15)',
                    borderRadius: '8px',
                    padding: '5px 10px',
                  }}>
                    <i className={`fas ${meta?.icon || 'fa-robot'}`} style={{ fontSize: '10px', opacity: 0.8 }}></i>
                    <span style={{ fontSize: '11px', fontWeight: 600 }}>
                      {meta?.name?.split(' ')[0] || agentKey}
                    </span>
                    <span style={{
                      fontSize: '10px',
                      background: 'rgba(255,255,255,0.2)',
                      padding: '1px 5px',
                      borderRadius: '4px',
                    }}>
                      {dataPoints} pts
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Background decoration */}
          <div style={{
            position: 'absolute',
            top: '-20px',
            right: '-20px',
            width: '120px',
            height: '120px',
            background: 'rgba(255,255,255,0.08)',
            borderRadius: '50%',
          }} />
        </div>

        {/* Controls bar */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '12px',
          padding: '0 4px',
        }}>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              onClick={() => expandAll(outputs)}
              style={{
                fontSize: '12px',
                fontWeight: 600,
                color: '#6366F1',
                background: '#EEF2FF',
                border: '1px solid #C7D2FE',
                padding: '5px 12px',
                borderRadius: '6px',
                cursor: 'pointer',
              }}
            >
              <i className="fas fa-expand-alt" style={{ marginRight: '4px', fontSize: '10px' }}></i>
              Expand All
            </button>
            <button
              onClick={collapseAll}
              style={{
                fontSize: '12px',
                fontWeight: 600,
                color: '#6B7280',
                background: '#F3F4F6',
                border: '1px solid #E5E7EB',
                padding: '5px 12px',
                borderRadius: '6px',
                cursor: 'pointer',
              }}
            >
              <i className="fas fa-compress-alt" style={{ marginRight: '4px', fontSize: '10px' }}></i>
              Collapse All
            </button>
          </div>
          <div style={{ position: 'relative' }}>
            <input
              type="text"
              placeholder="Search insights..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                fontSize: '12px',
                padding: '6px 12px 6px 28px',
                borderRadius: '8px',
                border: '1px solid #E5E7EB',
                background: 'white',
                width: '180px',
                outline: 'none',
              }}
            />
            <i className="fas fa-search" style={{
              position: 'absolute',
              left: '9px',
              top: '50%',
              transform: 'translateY(-50%)',
              fontSize: '11px',
              color: '#9CA3AF',
            }}></i>
          </div>
        </div>

        {/* Agent cards */}
        <div style={{ display: 'grid', gap: '10px' }}>
          {agents.map((agentKey) => {
            const agentData = outputs[agentKey];
            const meta = AGENT_META[agentKey] || { name: agentKey.replace(/_/g, ' '), icon: 'fa-robot', color: '#6366F1', bgColor: '#EEF2FF' };
            const isExpanded = expandedAgents.has(agentKey);
            const dataPoints = countDataPoints(agentData);
            const hasData = agentData !== null && agentData !== undefined;

            // Filter by search query
            if (searchQuery && hasData) {
              const jsonString = JSON.stringify(agentData).toLowerCase();
              if (!jsonString.includes(searchQuery.toLowerCase()) && !meta.name.toLowerCase().includes(searchQuery.toLowerCase())) {
                return null;
              }
            }

            return (
              <div key={agentKey} style={{
                background: 'white',
                borderRadius: '14px',
                border: '1px solid #E5E7EB',
                overflow: 'hidden',
                transition: 'all 0.2s ease',
                boxShadow: isExpanded ? '0 4px 12px rgba(0,0,0,0.06)' : '0 1px 3px rgba(0,0,0,0.04)',
              }}>
                {/* Agent header */}
                <button
                  onClick={() => toggleAgent(agentKey)}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '14px 18px',
                    background: isExpanded ? meta.bgColor : 'transparent',
                    border: 'none',
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'background 0.2s',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: '10px',
                      background: meta.bgColor,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      border: `1px solid ${meta.color}22`,
                    }}>
                      <i className={`fas ${meta.icon}`} style={{ color: meta.color, fontSize: '14px' }}></i>
                    </div>
                    <div>
                      <h4 style={{ fontSize: '14px', fontWeight: 700, color: '#111827', margin: 0 }}>
                        {meta.name}
                      </h4>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '2px' }}>
                        <span style={{
                          fontSize: '11px',
                          fontWeight: 600,
                          color: hasData ? '#10B981' : '#EF4444',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '3px',
                        }}>
                          <i className={`fas ${hasData ? 'fa-check-circle' : 'fa-times-circle'}`} style={{ fontSize: '10px' }}></i>
                          {hasData ? 'Complete' : 'Failed'}
                        </span>
                        {hasData && (
                          <span style={{
                            fontSize: '10px',
                            color: '#9CA3AF',
                            background: '#F3F4F6',
                            padding: '1px 6px',
                            borderRadius: '4px',
                          }}>
                            {dataPoints} data points
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div style={{
                    width: '28px',
                    height: '28px',
                    borderRadius: '8px',
                    background: '#F3F4F6',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transition: 'transform 0.2s',
                    transform: isExpanded ? 'rotate(180deg)' : 'rotate(0)',
                  }}>
                    <i className="fas fa-chevron-down" style={{ fontSize: '11px', color: '#6B7280' }}></i>
                  </div>
                </button>

                {/* Agent data content */}
                {isExpanded && hasData && (
                  <div style={{
                    padding: '16px 18px 18px',
                    borderTop: '1px solid #F3F4F6',
                    background: '#FAFAFA',
                  }}>
                    {/* Sprint 0: Use specialized competitor renderer with trust badges */}
                    {agentKey === 'competitor' && (agentData.direct_competitors || agentData.indirect_competitors)
                      ? renderCompetitorData(agentData)
                      : renderDataValue(agentData)
                    }
                  </div>
                )}

                {isExpanded && !hasData && (
                  <div style={{
                    padding: '20px 18px',
                    borderTop: '1px solid #FEE2E2',
                    background: '#FEF2F2',
                    textAlign: 'center',
                  }}>
                    <p style={{ fontSize: '13px', color: '#EF4444' }}>
                      This agent did not return results. This may be due to an API timeout.
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Restart phase button */}
        {onRestartPhase && (
          <div style={{ textAlign: 'center', marginTop: '16px' }}>
            <button
              onClick={() => onRestartPhase(phase)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '10px 24px',
                fontSize: '13px',
                fontWeight: 700,
                color: '#F59E0B',
                background: '#FFFBEB',
                border: '2px solid #FDE68A',
                borderRadius: '10px',
                cursor: 'pointer',
                transition: 'all 0.2s',
              }}
            >
              <i className="fas fa-redo" style={{ fontSize: '12px' }}></i>
              Regenerate Phase {phase}
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <div style={{
      background: 'white',
      borderRadius: '16px',
      padding: '24px',
      border: '1px solid #E5E7EB',
      boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
    }}>
      {/* Header */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: '20px',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{
            width: '40px',
            height: '40px',
            background: '#EEF2FF',
            borderRadius: '10px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
            <i className="fas fa-chart-bar" style={{ color: '#6366F1', fontSize: '16px' }}></i>
          </div>
          <div>
            <h2 style={{ fontSize: '18px', fontWeight: 800, color: '#111827', margin: 0 }}>
              Strategic Analysis Reports
            </h2>
            <p style={{ fontSize: '12px', color: '#9CA3AF', margin: 0 }}>
              Click a phase to explore detailed insights from each AI agent
            </p>
          </div>
        </div>
      </div>

      {/* Phase tabs */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(3, 1fr)',
        gap: '10px',
        marginBottom: '4px',
      }}>
        {PHASE_CONFIG.map(config => {
          const hasData = config.num === 1 ? hasPhase1 : config.num === 2 ? hasPhase2 : hasPhase3;
          const isSelected = selectedPhase === config.num;
          const outputs = getPhaseOutputs(config.num as 1 | 2 | 3);
          const agentCount = Object.keys(outputs).length;

          return (
            <button
              key={config.num}
              onClick={() => setSelectedPhase(isSelected ? null : config.num as 1 | 2 | 3)}
              style={{
                background: isSelected ? config.gradient : hasData ? '#FFFFFF' : '#F9FAFB',
                color: isSelected ? 'white' : hasData ? '#111827' : '#9CA3AF',
                border: isSelected ? 'none' : `2px solid ${hasData ? '#E5E7EB' : '#F3F4F6'}`,
                borderRadius: '12px',
                padding: '16px',
                cursor: 'pointer',
                textAlign: 'left',
                transition: 'all 0.2s',
                position: 'relative',
                overflow: 'hidden',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <i className={`fas ${config.icon}`} style={{ fontSize: '14px' }}></i>
                  <span style={{ fontSize: '13px', fontWeight: 700 }}>Phase {config.num}</span>
                </div>
                {hasData && (
                  <span style={{
                    fontSize: '10px',
                    fontWeight: 700,
                    background: isSelected ? 'rgba(255,255,255,0.2)' : '#ECFDF5',
                    color: isSelected ? 'white' : '#10B981',
                    padding: '2px 8px',
                    borderRadius: '10px',
                  }}>
                    <i className="fas fa-check" style={{ fontSize: '8px', marginRight: '3px' }}></i>
                    {agentCount} agents
                  </span>
                )}
              </div>
              <div style={{
                fontSize: '11px',
                marginTop: '6px',
                opacity: isSelected ? 0.85 : hasData ? 0.6 : 0.4,
                lineHeight: '1.3',
              }}>
                {config.title}
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected phase content */}
      {selectedPhase && renderPhaseContent(selectedPhase)}

      {/* Empty state */}
      {!selectedPhase && (
        <div style={{
          textAlign: 'center',
          padding: '32px 20px',
          color: '#9CA3AF',
        }}>
          <i className="fas fa-hand-pointer" style={{ fontSize: '24px', marginBottom: '10px', display: 'block', opacity: 0.4 }}></i>
          <p style={{ fontSize: '14px', margin: 0 }}>
            Select a phase above to explore detailed analysis reports
          </p>
        </div>
      )}
    </div>
  );
};
