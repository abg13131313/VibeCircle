import React, { useEffect, useState } from 'react';

interface DailyContentProgressProps {
  currentDay: number;
  totalDays: number;
  completedDays: any[];
  /** Day numbers (1-indexed) that failed to generate */
  failedDays?: number[];
  /** When content generation started (for ETA calculation) */
  startTime?: Date;
  /** Current background agent status to surface to the user */
  currentAgentStatus?: 'quality_gate' | 'image_briefs' | null;
  /** True when starred posts are being injected as style references into prompts */
  hasStarredPosts?: boolean;
}

function formatETA(ms: number): string {
  if (ms <= 0) return 'Almost done';
  const totalSeconds = Math.round(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  if (minutes === 0) return `~${seconds}s remaining`;
  if (seconds === 0) return `~${minutes}m remaining`;
  return `~${minutes}m ${seconds}s remaining`;
}

export const DailyContentProgress: React.FC<DailyContentProgressProps> = ({
  currentDay,
  totalDays,
  completedDays,
  failedDays = [],
  startTime,
  currentAgentStatus = null,
  hasStarredPosts = false,
}) => {
  // Context-aware generation: whenever we're past day 1 and have completed days,
  // the AI is using previous days as context (always true by design).
  const isUsingPreviousDays = currentDay > 1 && completedDays.length > 0;
  const [now, setNow] = useState<Date>(new Date());

  // Tick every second to update elapsed/ETA
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const progress = Math.min((currentDay / totalDays) * 100, 100);

  // ETA calculation: avg ms per day * days remaining
  let etaText: string | null = null;
  if (startTime && currentDay > 1) {
    const elapsed = now.getTime() - startTime.getTime();
    const msPerDay = elapsed / (currentDay - 1);
    const daysRemaining = totalDays - currentDay + 1;
    const estimatedMs = msPerDay * daysRemaining;
    etaText = formatETA(estimatedMs);
  }

  return (
    <div style={{
      maxWidth: '800px',
      margin: '0 auto',
      padding: '40px 20px',
      textAlign: 'center'
    }}>
      <h2 style={{ fontSize: '28px', fontWeight: '700', marginBottom: '8px', color: '#1F2937' }}>
        Generating Your Week 1 Content Calendar
      </h2>

      {/* ETA */}
      {etaText && (
        <p style={{ fontSize: '13px', color: '#6B7280', marginBottom: '16px' }}>{etaText}</p>
      )}

      {/* Background agent status messages */}
      {currentAgentStatus === 'quality_gate' && (
        <div style={{
          display: 'inline-flex', alignItems: 'center', gap: '8px',
          background: '#EFF6FF', border: '1px solid #BFDBFE',
          borderRadius: '8px', padding: '6px 14px', marginBottom: '16px'
        }}>
          <span style={{ fontSize: '14px' }}>🔍</span>
          <span style={{ fontSize: '13px', fontWeight: '600', color: '#1D4ED8' }}>Improving content quality…</span>
        </div>
      )}
      {currentAgentStatus === 'image_briefs' && (
        <div style={{
          display: 'inline-flex', alignItems: 'center', gap: '8px',
          background: '#F5F3FF', border: '1px solid #DDD6FE',
          borderRadius: '8px', padding: '6px 14px', marginBottom: '16px'
        }}>
          <span style={{ fontSize: '14px' }}>🎨</span>
          <span style={{ fontSize: '13px', fontWeight: '600', color: '#6D28D9' }}>Creating image briefs…</span>
        </div>
      )}

      {/* Context-aware generation: always shown from day 2 onward */}
      {isUsingPreviousDays && (
        <div style={{
          display: 'inline-flex', alignItems: 'center', gap: '8px',
          background: '#F0FDF4', border: '1px solid #BBF7D0',
          borderRadius: '8px', padding: '6px 14px', marginBottom: '8px'
        }}>
          <span style={{ fontSize: '14px' }}>🔗</span>
          <span style={{ fontSize: '13px', fontWeight: '600', color: '#15803D' }}>
            Using previous days for context
          </span>
        </div>
      )}

      {/* Style references from starred posts */}
      {hasStarredPosts && (
        <div style={{
          display: 'inline-flex', alignItems: 'center', gap: '8px',
          background: '#FFF7ED', border: '1px solid #FED7AA',
          borderRadius: '8px', padding: '6px 14px', marginBottom: '8px'
        }}>
          <span style={{ fontSize: '14px' }}>⭐</span>
          <span style={{ fontSize: '13px', fontWeight: '600', color: '#C2410C' }}>
            Applying your starred style references
          </span>
        </div>
      )}

      {/* Progress bar */}
      <div style={{
        width: '100%',
        height: '12px',
        backgroundColor: '#E5E7EB',
        borderRadius: '999px',
        overflow: 'hidden',
        marginBottom: '20px'
      }}>
        <div style={{
          width: `${progress}%`,
          height: '100%',
          backgroundColor: failedDays.length > 0 ? '#F59E0B' : '#10B981',
          transition: 'width 0.5s ease'
        }} />
      </div>

      <p style={{ fontSize: '18px', fontWeight: '600', marginBottom: '30px', color: '#374151' }}>
        Crafting Day {currentDay} of {totalDays}
        {failedDays.length > 0 && (
          <span style={{ fontSize: '13px', fontWeight: '600', color: '#EF4444', marginLeft: '12px' }}>
            ({failedDays.length} day{failedDays.length > 1 ? 's' : ''} failed)
          </span>
        )}
      </p>

      {/* Day grid */}
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        gap: '12px',
        flexWrap: 'wrap'
      }}>
        {Array.from({ length: totalDays }, (_, i) => {
          const dayNum = i + 1;
          const isCompleted = i < completedDays.length;
          const isCurrent = i === currentDay - 1;
          const isFailed = failedDays.includes(dayNum);

          let bg = '#F3F4F6';
          let color = '#6B7280';
          let icon = '○';
          let border = 'none';
          let boxShadow = 'none';

          if (isFailed) {
            bg = '#FEE2E2';
            color = '#DC2626';
            icon = '✕';
            border = '3px solid #FCA5A5';
          } else if (isCompleted) {
            bg = '#10B981';
            color = 'white';
            icon = '✓';
          } else if (isCurrent) {
            bg = '#3B82F6';
            color = 'white';
            icon = '⏳';
            border = '3px solid #1D4ED8';
            boxShadow = '0 4px 12px rgba(59, 130, 246, 0.3)';
          }

          return (
            <div
              key={i}
              title={isFailed ? `Day ${dayNum} failed to generate` : undefined}
              style={{
                width: '80px',
                height: '80px',
                borderRadius: '12px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: bg,
                color,
                fontWeight: '600',
                transition: 'all 0.3s ease',
                border,
                boxShadow,
              }}
            >
              <div style={{ fontSize: '24px' }}>{icon}</div>
              <div style={{ fontSize: '14px', marginTop: '4px' }}>Day {dayNum}</div>
            </div>
          );
        })}
      </div>

      {/* Failed days notice */}
      {failedDays.length > 0 && (
        <div style={{
          marginTop: '20px',
          background: '#FEF2F2',
          border: '1px solid #FCA5A5',
          borderRadius: '8px',
          padding: '10px 16px',
          fontSize: '13px',
          color: '#DC2626',
          fontWeight: '600',
        }}>
          Days {failedDays.join(', ')} failed to generate. They will be retried automatically.
        </div>
      )}

      <p style={{ marginTop: '24px', color: '#6B7280', fontSize: '14px' }}>
        Generating content one day at a time for better quality and reliability
      </p>
    </div>
  );
};
