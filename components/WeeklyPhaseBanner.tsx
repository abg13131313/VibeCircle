import React from 'react';
import type { Campaign, CampaignPhase } from '../types';
import { colors, getPhaseColor, withOpacity } from '../src/styles/colors';

interface WeeklyPhaseBannerProps {
  campaign: Campaign;
  currentPhase: CampaignPhase | null;
  allPhases: CampaignPhase[];
}

export const WeeklyPhaseBanner: React.FC<WeeklyPhaseBannerProps> = ({
  campaign,
  currentPhase,
  allPhases
}) => {


  const getProgressPercentage = () => {
    if (!campaign.current_week || !campaign.total_weeks) return 0;
    return Math.round((campaign.current_week / campaign.total_weeks) * 100);
  };

  const getDayOfWeek = () => {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    return days[new Date().getDay()];
  };

  if (!currentPhase) {
    return (
      <div style={{
        background: colors.bgLight,
        border: `2px solid ${getPhaseColor(campaign.current_phase)}`,
        borderRadius: '12px',
        padding: '20px',
        marginBottom: '30px'
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '18px', color: getPhaseColor(campaign.current_phase), fontWeight: 'bold' }}>
            📝 Campaign Planning Phase
          </div>
          <div style={{ fontSize: '14px', color: '#aaa', marginTop: '5px' }}>
            Campaign setup in progress
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{
      background: colors.bgLighter,
      border: `2px solid ${getPhaseColor(campaign.current_phase)}`,
      borderRadius: '12px',
      padding: '25px',
      marginBottom: '30px',
      boxShadow: `0 4px 20px ${getPhaseColor(campaign.current_phase)}33`
    }}>
      {/* Top Row: Campaign Name + Status */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '20px'
      }}>
        <div>
          <h2 style={{
            fontSize: '24px',
            margin: '0 0 5px 0',
            color: '#fff',
            fontWeight: 'bold'
          }}>
            {campaign.strategy_name}
          </h2>
          <div style={{ fontSize: '14px', color: '#999' }}>
            {getDayOfWeek()}, {new Date().toLocaleDateString()}
          </div>
        </div>
        <div style={{
          background: getPhaseColor(campaign.current_phase),
          color: '#000',
          padding: '8px 16px',
          borderRadius: '20px',
          fontSize: '14px',
          fontWeight: 'bold',
          textTransform: 'uppercase',
          boxShadow: `0 0 15px ${getPhaseColor(campaign.current_phase)}66`
        }}>
          {campaign.current_phase}
        </div>
      </div>

      {/* Middle Row: Current Phase Info */}
      <div style={{
        background: 'rgba(0,0,0,0.3)',
        padding: '20px',
        borderRadius: '8px',
        marginBottom: '20px',
        border: `1px solid ${getPhaseColor(campaign.current_phase)}55`
      }}>
        <div style={{ marginBottom: '15px' }}>
          <div style={{
            fontSize: '12px',
            color: '#999',
            textTransform: 'uppercase',
            letterSpacing: '1px',
            marginBottom: '8px'
          }}>
            Current Phase
          </div>
          <div style={{
            fontSize: '20px',
            color: getPhaseColor(campaign.current_phase),
            fontWeight: 'bold',
            marginBottom: '5px'
          }}>
            Week {campaign.current_week} of {campaign.total_weeks}: {currentPhase.phase_name}
          </div>
          {currentPhase.phase_description && (
            <div style={{
              fontSize: '14px',
              color: '#aaa',
              lineHeight: '1.5'
            }}>
              {currentPhase.phase_description}
            </div>
          )}
        </div>

        {currentPhase.strategic_focus && (
          <>
            {/* Strategic Theme */}
            {currentPhase.strategic_focus.theme && (
              <div style={{
                background: withOpacity(colors.success, 0.1),
                padding: '15px',
                borderRadius: '8px',
                marginTop: '15px',
                border: `1px solid ${withOpacity(colors.success, 0.3)}`
              }}>
                <div style={{
                  fontSize: '12px',
                  color: '#00ff88',
                  textTransform: 'uppercase',
                  letterSpacing: '1px',
                  marginBottom: '8px'
                }}>
                  🎯 Strategic Focus
                </div>
                <div style={{
                  fontSize: '16px',
                  color: '#fff',
                  fontStyle: 'italic'
                }}>
                  "{currentPhase.strategic_focus.theme}"
                </div>
              </div>
            )}

            {/* Goals */}
            {currentPhase.strategic_focus.goals && currentPhase.strategic_focus.goals.length > 0 && (
              <div style={{ marginTop: '15px' }}>
                <div style={{
                  fontSize: '12px',
                  color: '#999',
                  textTransform: 'uppercase',
                  letterSpacing: '1px',
                  marginBottom: '10px'
                }}>
                  📊 Week Goals
                </div>
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                  gap: '10px'
                }}>
                  {currentPhase.strategic_focus.goals.slice(0, 3).map((goal, idx) => (
                    <div
                      key={idx}
                      style={{
                        background: 'rgba(0,240,255,0.1)',
                        padding: '10px',
                        borderRadius: '6px',
                        border: '1px solid rgba(0,240,255,0.3)',
                        fontSize: '13px',
                        color: '#ccc',
                        display: 'flex',
                        alignItems: 'center'
                      }}
                    >
                      <span style={{ color: '#00f0ff', marginRight: '8px', fontSize: '16px' }}>▸</span>
                      {goal}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* KPIs */}
            {currentPhase.strategic_focus.kpis && currentPhase.strategic_focus.kpis.length > 0 && (
              <div style={{ marginTop: '15px' }}>
                <div style={{
                  fontSize: '12px',
                  color: '#999',
                  textTransform: 'uppercase',
                  letterSpacing: '1px',
                  marginBottom: '10px'
                }}>
                  📈 Expected Outcomes
                </div>
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                  gap: '12px'
                }}>
                  {currentPhase.strategic_focus.kpis.map((kpi, idx) => (
                    <div
                      key={idx}
                      style={{
                        background: 'rgba(191,0,255,0.1)',
                        padding: '12px',
                        borderRadius: '6px',
                        border: '1px solid rgba(191,0,255,0.3)',
                        textAlign: 'center'
                      }}
                    >
                      <div style={{
                        fontSize: '20px',
                        color: '#bf00ff',
                        fontWeight: 'bold',
                        marginBottom: '5px'
                      }}>
                        {kpi.target.toLocaleString()}
                      </div>
                      <div style={{
                        fontSize: '12px',
                        color: '#aaa',
                        textTransform: 'capitalize'
                      }}>
                        {kpi.metric.replace(/_/g, ' ')}
                      </div>
                      {kpi.current !== undefined && (
                        <div style={{
                          fontSize: '11px',
                          color: '#00ff88',
                          marginTop: '5px'
                        }}>
                          Current: {kpi.current.toLocaleString()}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Bottom Row: Progress Bar + Phase Timeline */}
      <div>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          marginBottom: '10px'
        }}>
          <span style={{ fontSize: '13px', color: '#999' }}>
            Campaign Progress
          </span>
          <span style={{
            fontSize: '13px',
            color: '#00ff88',
            fontWeight: 'bold'
          }}>
            {getProgressPercentage()}%
          </span>
        </div>
        <div style={{
          width: '100%',
          height: '10px',
          background: 'rgba(0,0,0,0.5)',
          borderRadius: '5px',
          overflow: 'hidden',
          marginBottom: '15px'
        }}>
          <div style={{
            width: `${getProgressPercentage()}%`,
            height: '100%',
            background: 'linear-gradient(90deg, #00ff88, #00f0ff)',
            borderRadius: '5px',
            boxShadow: '0 0 10px rgba(0,255,136,0.5)',
            transition: 'width 0.5s'
          }} />
        </div>

        {/* Phase Pills */}
        <div style={{
          display: 'flex',
          gap: '10px',
          flexWrap: 'wrap'
        }}>
          {allPhases.map((phase) => {
            const isCurrent = phase.phase_number === campaign.current_week;
            const isPast = phase.phase_number < campaign.current_week;
            const statusColor = isPast ? '#00f0ff' : isCurrent ? '#00ff88' : '#666';

            return (
              <div
                key={phase.id}
                style={{
                  padding: '6px 14px',
                  borderRadius: '16px',
                  fontSize: '12px',
                  background: isCurrent ? 'rgba(0,255,136,0.2)' : isPast ? 'rgba(0,240,255,0.1)' : 'rgba(255,255,255,0.05)',
                  border: `1px solid ${statusColor}`,
                  color: statusColor,
                  fontWeight: isCurrent ? 'bold' : 'normal',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                {isPast && '✓'}
                {isCurrent && '▸'}
                Week {phase.phase_number}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
