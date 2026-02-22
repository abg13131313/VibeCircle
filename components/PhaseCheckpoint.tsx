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
  onNavigateToPhase?: (phaseNum: number) => void;
  completedPhases?: number[];
}

const PHASE_META: Record<number, { title: string; subtitle: string; nextLabel: string; color: string; bgGradient: string; icon: string; lightBg: string }> = {
  1: {
    title: 'Market Research Complete',
    subtitle: 'Review the market intelligence findings before we build your strategy.',
    nextLabel: 'Proceed to Strategy Synthesis',
    color: '#3B82F6',
    bgGradient: 'linear-gradient(135deg, #3B82F6, #1D4ED8)',
    icon: 'fa-search',
    lightBg: '#EFF6FF',
  },
  2: {
    title: 'Strategy Synthesis Complete',
    subtitle: 'Review your brand positioning and messaging before tactical planning.',
    nextLabel: 'Proceed to Execution Planning',
    color: '#8B5CF6',
    bgGradient: 'linear-gradient(135deg, #8B5CF6, #6D28D9)',
    icon: 'fa-chess-queen',
    lightBg: '#F5F3FF',
  },
  3: {
    title: 'Execution Plan Complete',
    subtitle: 'Review the execution framework before final compilation.',
    nextLabel: 'Compile Final Plan',
    color: '#10B981',
    bgGradient: 'linear-gradient(135deg, #10B981, #059669)',
    icon: 'fa-rocket',
    lightBg: '#ECFDF5',
  },
};

const AGENT_LABELS: Record<string, { name: string; icon: string; description: string; color: string; bgColor: string }> = {
  // Phase 1
  market_intel: { name: 'Market Intelligence', icon: 'fa-chart-line', description: 'Market trends, size, growth dynamics, and industry signals', color: '#3B82F6', bgColor: '#EFF6FF' },
  competitor: { name: 'Competitor Analysis', icon: 'fa-chess', description: 'Competitive landscape, strategies, strengths, and gaps', color: '#8B5CF6', bgColor: '#F5F3FF' },
  audience: { name: 'Audience Discovery', icon: 'fa-users', description: 'Target segments, behaviors, motivations, and pain points', color: '#EC4899', bgColor: '#FDF2F8' },
  channel: { name: 'Channel Intelligence', icon: 'fa-bullhorn', description: 'Marketing channel recommendations and ROI potential', color: '#F59E0B', bgColor: '#FFFBEB' },
  trend: { name: 'Trend Detection', icon: 'fa-fire', description: 'Emerging trends, viral content patterns, and opportunities', color: '#EF4444', bgColor: '#FEF2F2' },
  voc: { name: 'Voice of Customer', icon: 'fa-microphone', description: 'Real customer language, reviews, objections, and buying triggers', color: '#06B6D4', bgColor: '#ECFEFF' },
  psych_architecture: { name: 'Psychological Architecture', icon: 'fa-brain', description: 'Jobs-To-Be-Done, Four Forces of Progress, and identity transformation map', color: '#A855F7', bgColor: '#FAF5FF' },
  // Phase 2
  positioning: { name: 'Brand Positioning', icon: 'fa-crosshairs', description: 'Unique market position and differentiation strategy', color: '#6366F1', bgColor: '#EEF2FF' },
  messaging: { name: 'Messaging Architecture', icon: 'fa-comment-dots', description: 'Core messages, taglines, and value propositions', color: '#14B8A6', bgColor: '#F0FDFA' },
  narrative: { name: 'Narrative Design', icon: 'fa-book-open', description: 'Story frameworks, brand narratives, and emotional hooks', color: '#F97316', bgColor: '#FFF7ED' },
  campaign: { name: '90-Day Campaign Plan', icon: 'fa-calendar-alt', description: 'Campaign roadmap, milestones, and phased execution', color: '#8B5CF6', bgColor: '#F5F3FF' },
  // Phase 3
  content: { name: 'Content Strategy', icon: 'fa-pencil-alt', description: 'Content pillars, topics, editorial calendar, and formats', color: '#3B82F6', bgColor: '#EFF6FF' },
  community: { name: 'Community Playbook', icon: 'fa-people-arrows', description: 'Community engagement strategy and outreach tactics', color: '#10B981', bgColor: '#ECFDF5' },
  performance: { name: 'Performance Framework', icon: 'fa-tachometer-alt', description: 'KPIs, tracking framework, and success metrics', color: '#F59E0B', bgColor: '#FFFBEB' },
};

function renderValue(value: any, depth = 0): React.ReactNode {
  if (value === null || value === undefined) return <span style={{ color: '#9CA3AF', fontStyle: 'italic' }}>Not available</span>;

  if (typeof value === 'string') {
    if (value.length > 120) {
      return <p style={{ color: '#374151', fontSize: '14px', lineHeight: '1.7', margin: '4px 0' }}>{value}</p>;
    }
    return <span style={{ color: '#374151', fontSize: '14px' }}>{value}</span>;
  }

  if (typeof value === 'number') {
    return <span style={{ color: '#6366F1', fontWeight: 700, fontSize: '15px' }}>{value > 1000 ? value.toLocaleString() : String(value)}</span>;
  }

  if (Array.isArray(value)) {
    if (value.length === 0) return <span style={{ color: '#9CA3AF', fontStyle: 'italic' }}>None</span>;

    // Short string arrays as tags
    if (value.every(v => typeof v === 'string' && v.length < 80)) {
      return (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '4px' }}>
          {value.map((item, i) => (
            <span key={i} style={{
              display: 'inline-flex', alignItems: 'center', gap: '4px',
              background: '#F3F4F6', color: '#374151', padding: '4px 10px',
              borderRadius: '16px', fontSize: '12px', fontWeight: 500, border: '1px solid #E5E7EB',
            }}>
              <span style={{ color: '#6366F1', fontSize: '8px' }}>&#9679;</span>
              {item}
            </span>
          ))}
        </div>
      );
    }

    // Long string arrays as list
    if (value.every(v => typeof v === 'string')) {
      return (
        <ul style={{ margin: '4px 0', paddingLeft: '0', listStyle: 'none' }}>
          {value.map((item, i) => (
            <li key={i} style={{
              display: 'flex', alignItems: 'flex-start', gap: '8px', padding: '6px 0',
              borderBottom: i < value.length - 1 ? '1px solid #F3F4F6' : 'none',
              fontSize: '14px', color: '#374151', lineHeight: '1.5',
            }}>
              <span style={{ width: '6px', height: '6px', background: '#6366F1', borderRadius: '50%', flexShrink: 0, marginTop: '7px' }} />
              {item}
            </li>
          ))}
        </ul>
      );
    }

    // Array of objects
    return (
      <div style={{ display: 'grid', gap: '8px', marginTop: '6px' }}>
        {value.map((item, i) => (
          <div key={i} style={{
            background: '#FAFAFA', border: '1px solid #E5E7EB', borderRadius: '10px',
            padding: '12px 14px', borderLeft: '3px solid #6366F1',
          }}>
            {typeof item === 'object' ? renderValue(item, depth + 1) : <span style={{ fontSize: '14px' }}>{String(item)}</span>}
          </div>
        ))}
      </div>
    );
  }

  if (typeof value === 'object') {
    const entries = Object.entries(value);

    // Compact metrics view
    if (entries.length <= 3 && entries.every(([, v]) => typeof v === 'string' || typeof v === 'number')) {
      return (
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.min(entries.length, 3)}, 1fr)`, gap: '8px', marginTop: '4px' }}>
          {entries.map(([k, v]) => (
            <div key={k} style={{
              background: '#F9FAFB', border: '1px solid #E5E7EB', borderRadius: '8px', padding: '10px 12px', textAlign: 'center',
            }}>
              <div style={{ fontSize: '10px', fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '3px' }}>
                {k.replace(/_/g, ' ')}
              </div>
              <div style={{ fontSize: '14px', fontWeight: 600, color: '#111827' }}>{String(v)}</div>
            </div>
          ))}
        </div>
      );
    }

    return (
      <div style={{ display: 'grid', gap: depth > 0 ? '8px' : '12px', marginTop: depth > 0 ? '4px' : '8px' }}>
        {entries.map(([k, v]) => (
          <div key={k} style={depth === 0 ? { background: '#FFFFFF', border: '1px solid #E5E7EB', borderRadius: '10px', padding: '14px 16px' } : {}}>
            <div style={{
              fontSize: depth === 0 ? '12px' : '11px', fontWeight: 700, color: '#6366F1',
              textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '6px',
              display: 'flex', alignItems: 'center', gap: '6px',
            }}>
              <span style={{ width: '4px', height: '4px', background: '#6366F1', borderRadius: '1px', transform: 'rotate(45deg)' }} />
              {k.replace(/_/g, ' ')}
            </div>
            <div>{renderValue(v, depth + 1)}</div>
          </div>
        ))}
      </div>
    );
  }

  return <span style={{ fontSize: '14px', color: '#374151' }}>{String(value)}</span>;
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
  onNavigateToPhase,
  completedPhases = [],
}) => {
  const meta = PHASE_META[phaseNumber];
  const entries = Object.entries(phaseData || {});
  const [expandedAgents, setExpandedAgents] = useState<Set<string>>(new Set([entries[0]?.[0]]));
  const [viewMode, setViewMode] = useState<'cards' | 'html'>(renderedHtml ? 'html' : 'cards');

  const toggleAgent = (key: string) => {
    setExpandedAgents(prev => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const expandAll = () => setExpandedAgents(new Set(entries.map(([k]) => k)));
  const collapseAll = () => setExpandedAgents(new Set());

  const successCount = entries.filter(([, v]) => v !== null).length;
  const failedCount = entries.filter(([, v]) => v === null).length;

  if (!meta) return null;

  return (
    <div style={{ maxWidth: '900px', margin: '0 auto' }}>
      {/* Phase quick nav - jump between completed phases */}
      {completedPhases.length > 0 && (
        <div style={{
          display: 'flex',
          gap: '8px',
          marginBottom: '16px',
          padding: '12px 16px',
          background: '#F9FAFB',
          borderRadius: '12px',
          border: '1px solid #E5E7EB',
          alignItems: 'center',
        }}>
          <span style={{ fontSize: '12px', fontWeight: 600, color: '#9CA3AF', marginRight: '4px' }}>Jump to:</span>
          {[1, 2, 3].map(num => {
            const isAvailable = completedPhases.includes(num) || num === phaseNumber;
            const isCurrent = num === phaseNumber;
            const pMeta = PHASE_META[num];
            return (
              <button
                key={num}
                disabled={!isAvailable}
                onClick={() => {
                  if (!isCurrent && onNavigateToPhase) onNavigateToPhase(num);
                }}
                style={{
                  padding: '6px 14px',
                  fontSize: '12px',
                  fontWeight: 700,
                  borderRadius: '8px',
                  border: isCurrent ? 'none' : `1px solid ${isAvailable ? '#E5E7EB' : '#F3F4F6'}`,
                  background: isCurrent ? pMeta?.color || '#6366F1' : isAvailable ? 'white' : '#F9FAFB',
                  color: isCurrent ? 'white' : isAvailable ? '#374151' : '#D1D5DB',
                  cursor: isAvailable && !isCurrent ? 'pointer' : 'default',
                  transition: 'all 0.2s',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <i className={`fas ${pMeta?.icon || 'fa-circle'}`} style={{ fontSize: '10px' }}></i>
                Phase {num}
              </button>
            );
          })}
        </div>
      )}

      {/* Phase Header */}
      <div style={{
        background: meta.bgGradient,
        borderRadius: '20px',
        padding: '28px 32px',
        color: 'white',
        position: 'relative',
        overflow: 'hidden',
        marginBottom: '20px',
        boxShadow: `0 8px 24px ${meta.color}33`,
      }}>
        <div style={{ position: 'relative', zIndex: 1 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                <div style={{
                  width: '42px', height: '42px', background: 'rgba(255,255,255,0.2)',
                  borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <i className={`fas ${meta.icon}`} style={{ fontSize: '18px' }}></i>
                </div>
                <div>
                  <h2 style={{ fontSize: '22px', fontWeight: 800, margin: 0 }}>Phase {phaseNumber}: {meta.title}</h2>
                </div>
              </div>
              <p style={{ fontSize: '14px', opacity: 0.85, margin: '0 0 0 54px' }}>{meta.subtitle}</p>
            </div>
            <div style={{ textAlign: 'center', background: 'rgba(255,255,255,0.15)', borderRadius: '14px', padding: '12px 18px' }}>
              <div style={{ fontSize: '30px', fontWeight: 800 }}>{successCount}/{entries.length}</div>
              <div style={{ fontSize: '10px', opacity: 0.8, textTransform: 'uppercase', letterSpacing: '1px' }}>agents done</div>
            </div>
          </div>

          {/* Failed agents warning */}
          {failedCount > 0 && (
            <div style={{
              marginTop: '14px', background: 'rgba(255,255,255,0.12)', borderRadius: '10px',
              padding: '10px 14px', display: 'flex', alignItems: 'center', gap: '10px',
            }}>
              <i className="fas fa-exclamation-triangle" style={{ color: '#FCD34D' }}></i>
              <span style={{ fontSize: '13px' }}>
                {failedCount} agent(s) returned no data. You can retry them individually or continue with available results.
              </span>
            </div>
          )}
        </div>

        {/* Decorative circles */}
        <div style={{ position: 'absolute', top: '-30px', right: '-30px', width: '140px', height: '140px', background: 'rgba(255,255,255,0.07)', borderRadius: '50%' }} />
        <div style={{ position: 'absolute', bottom: '-40px', right: '60px', width: '100px', height: '100px', background: 'rgba(255,255,255,0.05)', borderRadius: '50%' }} />
      </div>

      {/* View Toggle & Controls */}
      <div style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        marginBottom: '14px', padding: '0 4px',
      }}>
        <div style={{ display: 'flex', gap: '6px' }}>
          <button
            onClick={() => setViewMode('cards')}
            style={{
              padding: '7px 14px', borderRadius: '8px', fontSize: '12px', fontWeight: 600, border: 'none', cursor: 'pointer',
              background: viewMode === 'cards' ? '#111827' : '#F3F4F6',
              color: viewMode === 'cards' ? 'white' : '#6B7280',
              transition: 'all 0.2s',
            }}
          >
            <i className="fas fa-th-large" style={{ marginRight: '5px', fontSize: '10px' }}></i>Agent Cards
          </button>
          {renderedHtml && (
            <button
              onClick={() => setViewMode('html')}
              style={{
                padding: '7px 14px', borderRadius: '8px', fontSize: '12px', fontWeight: 600, border: 'none', cursor: 'pointer',
                background: viewMode === 'html' ? '#111827' : '#F3F4F6',
                color: viewMode === 'html' ? 'white' : '#6B7280',
                transition: 'all 0.2s',
              }}
            >
              <i className="fas fa-file-alt" style={{ marginRight: '5px', fontSize: '10px' }}></i>Formatted View
            </button>
          )}
          {onExportPDF && (
            <button
              onClick={onExportPDF}
              style={{
                padding: '7px 14px', borderRadius: '8px', fontSize: '12px', fontWeight: 600, border: 'none', cursor: 'pointer',
                background: '#FEF2F2', color: '#EF4444', transition: 'all 0.2s',
              }}
            >
              <i className="fas fa-file-pdf" style={{ marginRight: '5px', fontSize: '10px' }}></i>PDF
            </button>
          )}
        </div>
        {viewMode === 'cards' && (
          <div style={{ display: 'flex', gap: '6px' }}>
            <button onClick={expandAll}
              style={{ fontSize: '11px', fontWeight: 600, color: '#6366F1', background: '#EEF2FF', border: '1px solid #C7D2FE', padding: '5px 10px', borderRadius: '6px', cursor: 'pointer' }}>
              Expand All
            </button>
            <button onClick={collapseAll}
              style={{ fontSize: '11px', fontWeight: 600, color: '#6B7280', background: '#F3F4F6', border: '1px solid #E5E7EB', padding: '5px 10px', borderRadius: '6px', cursor: 'pointer' }}>
              Collapse All
            </button>
          </div>
        )}
      </div>

      {/* HTML View */}
      {viewMode === 'html' && renderedHtml && (
        <div style={{
          background: 'white', borderRadius: '16px', padding: '32px', border: '1px solid #E5E7EB',
          boxShadow: '0 1px 3px rgba(0,0,0,0.04)', marginBottom: '20px',
        }}
          dangerouslySetInnerHTML={{ __html: renderedHtml }}
        />
      )}

      {/* Card View */}
      {viewMode === 'cards' && (
        <div style={{ display: 'grid', gap: '10px', marginBottom: '20px' }}>
          {entries.map(([key, value]) => {
            const agentInfo = AGENT_LABELS[key] || { name: key.replace(/_/g, ' '), icon: 'fa-robot', description: '', color: '#6366F1', bgColor: '#EEF2FF' };
            const isExpanded = expandedAgents.has(key);
            const hasData = value !== null && value !== undefined;

            return (
              <div key={key} style={{
                background: 'white', borderRadius: '14px', overflow: 'hidden',
                border: `1px solid ${hasData ? '#E5E7EB' : '#FDE68A'}`,
                transition: 'all 0.2s ease',
                boxShadow: isExpanded ? '0 4px 12px rgba(0,0,0,0.06)' : '0 1px 3px rgba(0,0,0,0.03)',
              }}>
                {/* Agent Header */}
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => toggleAgent(key)}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleAgent(key); } }}
                  style={{
                    width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    padding: '14px 18px', border: 'none', cursor: 'pointer', textAlign: 'left',
                    background: isExpanded ? agentInfo.bgColor : 'transparent',
                    transition: 'background 0.2s',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{
                      width: '38px', height: '38px', borderRadius: '10px',
                      background: agentInfo.bgColor, display: 'flex', alignItems: 'center', justifyContent: 'center',
                      border: `1px solid ${agentInfo.color}22`,
                    }}>
                      <i className={`fas ${agentInfo.icon}`} style={{ color: agentInfo.color, fontSize: '14px' }}></i>
                    </div>
                    <div>
                      <h3 style={{ fontSize: '14px', fontWeight: 700, color: '#111827', margin: 0 }}>{agentInfo.name}</h3>
                      <p style={{ fontSize: '11px', color: '#9CA3AF', margin: '2px 0 0 0' }}>{agentInfo.description}</p>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    {!hasData && onRetryAgent && (
                      <button
                        onClick={(e) => { e.stopPropagation(); onRetryAgent(key); }}
                        style={{
                          padding: '5px 12px', background: '#FFFBEB', color: '#D97706',
                          fontSize: '11px', fontWeight: 700, borderRadius: '8px',
                          border: '1px solid #FDE68A', cursor: 'pointer',
                          display: 'flex', alignItems: 'center', gap: '4px',
                        }}
                      >
                        <i className="fas fa-redo" style={{ fontSize: '9px' }}></i>Retry
                      </button>
                    )}
                    <span style={{
                      fontSize: '10px', fontWeight: 700, padding: '3px 10px', borderRadius: '10px',
                      background: hasData ? '#ECFDF5' : '#FFFBEB',
                      color: hasData ? '#10B981' : '#D97706',
                      display: 'flex', alignItems: 'center', gap: '4px',
                    }}>
                      <i className={`fas ${hasData ? 'fa-check-circle' : 'fa-exclamation-circle'}`} style={{ fontSize: '9px' }}></i>
                      {hasData ? 'Complete' : 'No Data'}
                    </span>
                    <div style={{
                      width: '26px', height: '26px', borderRadius: '8px', background: '#F3F4F6',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      transition: 'transform 0.2s', transform: isExpanded ? 'rotate(180deg)' : 'rotate(0)',
                    }}>
                      <i className="fas fa-chevron-down" style={{ fontSize: '10px', color: '#6B7280' }}></i>
                    </div>
                  </div>
                </div>

                {/* Agent Data */}
                {isExpanded && hasData && (
                  <div style={{ padding: '16px 18px 20px', borderTop: '1px solid #F3F4F6', background: '#FAFAFA' }}>
                    {renderValue(value)}
                  </div>
                )}

                {isExpanded && !hasData && (
                  <div style={{ padding: '20px 18px', borderTop: '1px solid #FDE68A', background: '#FFFBEB', textAlign: 'center' }}>
                    <p style={{ fontSize: '13px', color: '#D97706', margin: 0 }}>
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
      <div style={{
        display: 'flex', gap: '10px', justifyContent: 'center', paddingTop: '8px',
        flexWrap: 'wrap',
      }}>
        <button
          onClick={onAdjust}
          style={{
            padding: '12px 24px', background: 'white', color: '#374151',
            fontWeight: 700, fontSize: '14px', borderRadius: '12px',
            border: '2px solid #E5E7EB', cursor: 'pointer',
            display: 'flex', alignItems: 'center', gap: '8px', transition: 'all 0.2s',
          }}
        >
          <i className="fas fa-arrow-left" style={{ fontSize: '12px' }}></i>Adjust Inputs
        </button>
        {onRestartPhase && (
          <button
            onClick={onRestartPhase}
            style={{
              padding: '12px 24px', background: '#FFFBEB', color: '#D97706',
              fontWeight: 700, fontSize: '14px', borderRadius: '12px',
              border: '2px solid #FDE68A', cursor: 'pointer',
              display: 'flex', alignItems: 'center', gap: '8px', transition: 'all 0.2s',
            }}
          >
            <i className="fas fa-redo" style={{ fontSize: '12px' }}></i>Regenerate Phase {phaseNumber}
          </button>
        )}
        <button
          onClick={onContinue}
          style={{
            padding: '12px 32px', background: meta.bgGradient, color: 'white',
            fontWeight: 800, fontSize: '14px', borderRadius: '12px',
            border: 'none', cursor: 'pointer',
            display: 'flex', alignItems: 'center', gap: '8px',
            boxShadow: `0 4px 14px ${meta.color}44`,
            transition: 'all 0.2s', transform: 'translateY(0)',
          }}
          onMouseOver={e => { e.currentTarget.style.transform = 'translateY(-1px)'; e.currentTarget.style.boxShadow = `0 6px 20px ${meta.color}55`; }}
          onMouseOut={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = `0 4px 14px ${meta.color}44`; }}
        >
          {meta.nextLabel}<i className="fas fa-arrow-right" style={{ fontSize: '12px' }}></i>
        </button>
      </div>
    </div>
  );
};

export default PhaseCheckpoint;
