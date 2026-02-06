import React, { useState } from 'react';
import type { SharedState } from '../types';
import { colors } from '../src/styles/colors';

interface PhaseReportsProps {
  sharedState: SharedState;
}

export const PhaseReports: React.FC<PhaseReportsProps> = ({ sharedState }) => {
  const [selectedPhase, setSelectedPhase] = useState<1 | 2 | 3 | null>(null);

  const hasPhase1 = sharedState.phase_1_outputs && Object.keys(sharedState.phase_1_outputs).length > 0;
  const hasPhase2 = sharedState.phase_2_outputs && Object.keys(sharedState.phase_2_outputs).length > 0;
  const hasPhase3 = sharedState.phase_3_outputs && Object.keys(sharedState.phase_3_outputs).length > 0;

  const renderPhaseContent = (phase: 1 | 2 | 3) => {
    let outputs: any = {};
    let phaseTitle = '';
    let phaseDesc = '';

    if (phase === 1) {
      outputs = sharedState.phase_1_outputs;
      phaseTitle = 'Phase 1: Market Research & Intelligence';
      phaseDesc = 'Deep market analysis, competitor landscape, and audience insights';
    } else if (phase === 2) {
      outputs = sharedState.phase_2_outputs;
      phaseTitle = 'Phase 2: Strategic Positioning';
      phaseDesc = 'Brand positioning, messaging framework, and campaign strategy';
    } else if (phase === 3) {
      outputs = sharedState.phase_3_outputs;
      phaseTitle = 'Phase 3: Tactical Execution';
      phaseDesc = 'Content strategy, community outreach, and performance framework';
    }

    const agents = Object.keys(outputs || {});
    
    // Check if phase has content
    if (agents.length === 0) {
      return (
        <div style={{
          background: colors.bgLight,
          border: `2px solid ${colors.border}`,
          borderRadius: '12px',
          padding: '30px',
          marginTop: '20px',
          textAlign: 'center'
        }}>
          <div style={{ marginBottom: '25px' }}>
            <h3 style={{
              fontSize: '24px',
              color: colors.primary,
              fontWeight: 'bold',
              marginBottom: '8px'
            }}>
              {phaseTitle}
            </h3>
            <p style={{ color: colors.textSecondary, fontSize: '14px' }}>
              {phaseDesc}
            </p>
          </div>
          
          <div style={{
            background: colors.bgWhite,
            border: `1px solid ${colors.border}`,
            borderRadius: '8px',
            padding: '40px',
            color: '#6C757D'
          }}>
            <div style={{ fontSize: '48px', marginBottom: '15px' }}>📝</div>
            <div style={{ fontSize: '18px', fontWeight: 'bold', marginBottom: '8px', color: colors.textPrimary }}>
              No Content Available
            </div>
            <div style={{ fontSize: '14px', color: colors.textSecondary }}>
              This phase hasn't been completed yet or no reports were saved.
            </div>
          </div>
        </div>
      );
    }

    return (
      <div style={{
        background: 'linear-gradient(135deg, #F8F9FA, #E9ECEF)',
        border: '2px solid #DEE2E6',
        borderRadius: '12px',
        padding: '30px',
        marginTop: '20px'
      }}>
        <div style={{ marginBottom: '25px' }}>
          <h3 style={{
            fontSize: '24px',
            color: '#4A90E2',
            fontWeight: 'bold',
            marginBottom: '8px'
          }}>
            {phaseTitle}
          </h3>
          <p style={{ color: '#6C757D', fontSize: '14px' }}>
            {phaseDesc}
          </p>
        </div>

        {agents.map((agentKey, idx) => {
          const agentData = outputs[agentKey];
          const agentName = agentKey
            .replace(/_/g, ' ')
            .replace(/\b\w/g, (l: string) => l.toUpperCase());

          return (
            <div
              key={agentKey}
              style={{
                background: '#FFFFFF',
                border: '1px solid #DEE2E6',
                borderRadius: '8px',
                padding: '20px',
                marginBottom: '15px'
              }}
            >
              <div style={{
                fontSize: '18px',
                color: '#2C3E50',
                fontWeight: 'bold',
                marginBottom: '15px',
                display: 'flex',
                alignItems: 'center',
                gap: '10px'
              }}>
                <span style={{
                  background: colors.bgLighter,
                  padding: '4px 12px',
                  borderRadius: '12px',
                  fontSize: '12px',
                  color: colors.textSecondary
                }}>
                  Agent {idx + 1}
                </span>
                {agentName}
              </div>

              <div style={{
                color: colors.textSecondary,
                fontSize: '14px',
                lineHeight: '1.8'
              }}>
                {renderAgentOutput(agentData)}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  const renderAgentOutput = (data: any): React.ReactNode => {
    if (!data) return <p style={{ color: '#999' }}>No data available</p>;

    if (typeof data === 'string') {
      return <pre style={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit' }}>{data}</pre>;
    }

    if (Array.isArray(data)) {
      return (
        <ul style={{ paddingLeft: '20px', margin: 0 }}>
          {data.map((item, idx) => (
            <li key={idx} style={{ marginBottom: '8px' }}>
              {typeof item === 'object' ? JSON.stringify(item, null, 2) : String(item)}
            </li>
          ))}
        </ul>
      );
    }

    if (typeof data === 'object') {
      return (
        <div style={{ display: 'grid', gap: '15px' }}>
          {Object.entries(data).map(([key, value]) => (
            <div key={key}>
              <div style={{
                color: colors.textIndigo,
                fontSize: '13px',
                fontWeight: 'bold',
                marginBottom: '5px',
                textTransform: 'uppercase',
                letterSpacing: '0.5px'
              }}>
                {key.replace(/_/g, ' ')}
              </div>
              <div style={{ color: '#ccc' }}>
                {typeof value === 'object' ? (
                  <pre style={{
                    background: 'rgba(0,0,0,0.3)',
                    padding: '10px',
                    borderRadius: '6px',
                    fontSize: '12px',
                    overflow: 'auto',
                    maxHeight: '300px'
                  }}>
                    {JSON.stringify(value, null, 2)}
                  </pre>
                ) : (
                  String(value)
                )}
              </div>
            </div>
          ))}
        </div>
      );
    }

    return String(data);
  };

  return (
    <div style={{
      background: 'rgba(0,0,0,0.5)',
      borderRadius: '12px',
      padding: '25px',
      marginBottom: '30px'
    }}>
      <h2 style={{
        fontSize: '22px',
        color: colors.textPrimary,
        fontWeight: 'bold',
        marginBottom: '20px'
      }}>
        📊 Strategic Analysis Reports
      </h2>

      <div style={{
        display: 'flex',
        gap: '15px',
        marginBottom: '20px',
        flexWrap: 'wrap'
      }}>
        <button
          onClick={() => setSelectedPhase(selectedPhase === 1 ? null : 1)}
          style={{
            background: selectedPhase === 1
              ? colors.primary
              : hasPhase1
              ? colors.bgLighter
              : colors.bgLight,
            color: selectedPhase === 1 ? colors.textWhite : hasPhase1 ? colors.primary : colors.textMuted,
            border: selectedPhase === 1 ? 'none' : `2px solid ${hasPhase1 ? colors.primary : colors.border}`,
            padding: '12px 24px',
            borderRadius: '8px',
            fontSize: '14px',
            fontWeight: 'bold',
            cursor: 'pointer',
            transition: 'all 0.2s',
            opacity: 1
          }}
        >
          {hasPhase1 ? '✅' : '📝'} Phase 1: Market Research
        </button>

        <button
          onClick={() => setSelectedPhase(selectedPhase === 2 ? null : 2)}
          style={{
            background: selectedPhase === 2
              ? colors.primaryDark
              : hasPhase2
              ? colors.bgLighter
              : colors.bgLight,
            color: selectedPhase === 2 ? colors.textWhite : hasPhase2 ? colors.primaryDark : colors.textMuted,
            border: selectedPhase === 2 ? 'none' : `2px solid ${hasPhase2 ? colors.primaryDark : colors.border}`,
            padding: '12px 24px',
            borderRadius: '8px',
            fontSize: '14px',
            fontWeight: 'bold',
            cursor: 'pointer',
            transition: 'all 0.2s',
            opacity: 1
          }}
        >
          {hasPhase2 ? '✅' : '📝'} Phase 2: Strategic Positioning
        </button>

        <button
          onClick={() => setSelectedPhase(selectedPhase === 3 ? null : 3)}
          style={{
            background: selectedPhase === 3
              ? colors.grayDark
              : hasPhase3
              ? colors.bgLighter
              : colors.bgLight,
            color: selectedPhase === 3 ? colors.textWhite : hasPhase3 ? colors.grayDark : colors.textMuted,
            border: selectedPhase === 3 ? 'none' : `2px solid ${hasPhase3 ? colors.grayDark : colors.border}`,
            padding: '12px 24px',
            borderRadius: '8px',
            fontSize: '14px',
            fontWeight: 'bold',
            cursor: 'pointer',
            transition: 'all 0.2s',
            opacity: 1
          }}
        >
          {hasPhase3 ? '✅' : '📝'} Phase 3: Tactical Execution
        </button>
      </div>

      {selectedPhase && renderPhaseContent(selectedPhase)}

      {!selectedPhase && (
        <div style={{
          textAlign: 'center',
          padding: '40px',
          color: colors.textSecondary,
          fontSize: '14px'
        }}>
          👆 Select a phase above to view detailed analysis reports
        </div>
      )}
    </div>
  );
};
