import React, { useState } from 'react';

interface PhaseNavigatorProps {
  currentPhase: string; // 'phase0' | 'phase1' | 'phase2' | 'phase3' | 'phase4' | 'phase5'
  completedPhases: Set<string>;
  onNavigateToPhase: (phase: string) => void;
  onRestartPhase: (phase: string) => void;
  phaseVersions?: Record<string, number>;
}

const PHASES = [
  { id: 'phase0', num: 0, label: 'Intake', shortLabel: 'P0', icon: 'fa-clipboard-list', color: '#64748B', description: 'Product snapshot & preparation' },
  { id: 'phase1', num: 1, label: 'Research', shortLabel: 'P1', icon: 'fa-search', color: '#3B82F6', description: 'Market intelligence & analysis' },
  { id: 'phase2', num: 2, label: 'Strategy', shortLabel: 'P2', icon: 'fa-chess-queen', color: '#8B5CF6', description: 'Positioning & messaging' },
  { id: 'phase3', num: 3, label: 'Execution', shortLabel: 'P3', icon: 'fa-rocket', color: '#10B981', description: 'Content & performance planning' },
  { id: 'phase4', num: 4, label: 'Compile', shortLabel: 'P4', icon: 'fa-layer-group', color: '#F59E0B', description: 'Final plan compilation' },
  { id: 'phase5', num: 5, label: 'Content', shortLabel: 'P5', icon: 'fa-paint-brush', color: '#EF4444', description: 'Tone selection & generation' },
];

const PhaseNavigator: React.FC<PhaseNavigatorProps> = ({
  currentPhase,
  completedPhases,
  onNavigateToPhase,
  onRestartPhase,
  phaseVersions = {},
}) => {
  const [hoveredPhase, setHoveredPhase] = useState<string | null>(null);
  const [showRestartConfirm, setShowRestartConfirm] = useState<string | null>(null);

  return (
    <div style={{
      background: 'linear-gradient(135deg, #1E1B4B, #312E81)',
      padding: '0',
      borderBottom: '2px solid #4338CA',
      position: 'sticky',
      top: '64px',
      zIndex: 90,
      boxShadow: '0 4px 20px rgba(0,0,0,0.15)',
    }}>
      <div style={{
        maxWidth: '1200px',
        margin: '0 auto',
        display: 'flex',
        alignItems: 'stretch',
        position: 'relative',
      }}>
        {PHASES.map((phase, index) => {
          const isCompleted = completedPhases.has(phase.id);
          const isCurrent = currentPhase === phase.id;
          const isHovered = hoveredPhase === phase.id;
          
          // FIX: Allow navigation to completed phases OR phases that follow completed ones
          // This enables users to revisit Strategy, Execution, and Compile after Phase 3
          const canAccessByCompletion = isCompleted || isCurrent;
          
          // Also allow access if any later phase is completed (sequential access)
          let canAccessBySequence = false;
          for (let i = index + 1; i < PHASES.length; i++) {
            if (completedPhases.has(PHASES[i].id)) {
              canAccessBySequence = true;
              break;
            }
          }
          
          const isAccessible = canAccessByCompletion || canAccessBySequence;
          const version = phaseVersions[phase.id] || 1;
          const showRestart = showRestartConfirm === phase.id;

          return (
            <React.Fragment key={phase.id}>
              <div
                style={{
                  flex: 1,
                  position: 'relative',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  padding: '12px 6px 10px',
                  cursor: isAccessible ? 'pointer' : 'not-allowed',
                  background: isCurrent
                    ? 'rgba(99, 102, 241, 0.25)'
                    : isHovered && isAccessible
                    ? 'rgba(99, 102, 241, 0.1)'
                    : 'transparent',
                  borderBottom: isCurrent ? `3px solid ${phase.color}` : '3px solid transparent',
                  transition: 'all 0.2s ease',
                  opacity: isAccessible ? 1 : 0.4,
                }}
                onMouseEnter={() => setHoveredPhase(phase.id)}
                onMouseLeave={() => { setHoveredPhase(null); setShowRestartConfirm(null); }}
                onClick={() => {
                  if (isAccessible && !showRestart) {
                    onNavigateToPhase(phase.id);
                  }
                }}
                title={
                  !isAccessible 
                    ? `Complete previous phases to unlock ${phase.label}` 
                    : isCompleted 
                    ? `${phase.label} completed - Click to review` 
                    : `View ${phase.label} phase`
                }
              >
                {/* Phase indicator circle */}
                <div style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: isCompleted
                    ? phase.color
                    : isCurrent
                    ? `${phase.color}33`
                    : 'rgba(255,255,255,0.1)',
                  border: isCurrent ? `2px solid ${phase.color}` : '2px solid transparent',
                  transition: 'all 0.3s ease',
                  marginBottom: '4px',
                }}>
                  {isCompleted ? (
                    <i className="fas fa-check" style={{ color: 'white', fontSize: '12px' }}></i>
                  ) : (
                    <i className={`fas ${phase.icon}`} style={{
                      color: isCurrent ? phase.color : 'rgba(255,255,255,0.4)',
                      fontSize: '12px',
                    }}></i>
                  )}
                </div>

                {/* Phase label */}
                <span style={{
                  fontSize: '11px',
                  fontWeight: isCurrent ? 800 : 600,
                  color: isCurrent ? 'white' : isCompleted ? 'rgba(255,255,255,0.8)' : 'rgba(255,255,255,0.35)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px',
                  textAlign: 'center',
                  lineHeight: '1.2',
                }}>
                  {phase.label}
                </span>

                {/* Version badge */}
                {version > 1 && (
                  <span style={{
                    position: 'absolute',
                    top: '6px',
                    right: '8px',
                    fontSize: '9px',
                    fontWeight: 700,
                    color: '#A5B4FC',
                    background: 'rgba(99, 102, 241, 0.3)',
                    padding: '1px 5px',
                    borderRadius: '6px',
                  }}>
                    v{version}
                  </span>
                )}

                {/* Restart button - shows on hover for completed phases */}
                {isCompleted && isHovered && !showRestart && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowRestartConfirm(phase.id);
                    }}
                    style={{
                      position: 'absolute',
                      bottom: '-1px',
                      left: '50%',
                      transform: 'translateX(-50%)',
                      fontSize: '9px',
                      fontWeight: 700,
                      color: '#FCD34D',
                      background: 'rgba(245, 158, 11, 0.2)',
                      border: '1px solid rgba(245, 158, 11, 0.3)',
                      padding: '2px 8px',
                      borderRadius: '6px 6px 0 0',
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '3px',
                    }}
                  >
                    <i className="fas fa-redo" style={{ fontSize: '8px' }}></i>
                    Regenerate
                  </button>
                )}

                {/* Restart confirmation tooltip */}
                {showRestart && (
                  <div
                    style={{
                      position: 'absolute',
                      top: '100%',
                      left: '50%',
                      transform: 'translateX(-50%)',
                      background: '#1F2937',
                      border: '1px solid #374151',
                      borderRadius: '10px',
                      padding: '12px',
                      zIndex: 100,
                      width: '200px',
                      boxShadow: '0 10px 25px rgba(0,0,0,0.3)',
                    }}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div style={{ fontSize: '12px', fontWeight: 700, color: 'white', marginBottom: '6px' }}>
                      Regenerate {phase.label}?
                    </div>
                    <div style={{ fontSize: '10px', color: '#9CA3AF', marginBottom: '10px', lineHeight: '1.4' }}>
                      This will create a new version (v{version + 1}). Previous content is preserved.
                    </div>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setShowRestartConfirm(null);
                          onRestartPhase(phase.id);
                        }}
                        style={{
                          flex: 1,
                          padding: '6px',
                          fontSize: '11px',
                          fontWeight: 700,
                          color: 'white',
                          background: '#F59E0B',
                          border: 'none',
                          borderRadius: '6px',
                          cursor: 'pointer',
                        }}
                      >
                        Regenerate
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setShowRestartConfirm(null);
                        }}
                        style={{
                          flex: 1,
                          padding: '6px',
                          fontSize: '11px',
                          fontWeight: 600,
                          color: '#9CA3AF',
                          background: '#374151',
                          border: 'none',
                          borderRadius: '6px',
                          cursor: 'pointer',
                        }}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Connector line between phases */}
              {index < PHASES.length - 1 && (
                <div style={{
                  width: '2px',
                  alignSelf: 'center',
                  height: '20px',
                  background: isCompleted && completedPhases.has(PHASES[index + 1].id)
                    ? 'rgba(99, 102, 241, 0.5)'
                    : 'rgba(255,255,255,0.1)',
                  margin: '0 -1px',
                  flexShrink: 0,
                }} />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};

export default PhaseNavigator;
