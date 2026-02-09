import React, { useState } from 'react';

interface ToneOption {
  tone_id: string;
  name: string;
  description: string;
  example_post?: { content: string };
  voice_characteristics?: string[];
  best_for?: string[];
  recommended?: boolean;
}

interface BrandToneSelectorProps {
  toneOptions: ToneOption[];
  onSelectTone: (tone: ToneOption) => void;
  onBack: () => void;
  onSkip: () => void;
  brandName?: string;
}

const TONE_ICONS: Record<string, string> = {
  trustworthy: 'fa-shield-alt',
  educational: 'fa-graduation-cap',
  reassuring: 'fa-hand-holding-heart',
  innovative: 'fa-rocket',
  approachable: 'fa-smile-beam',
  professional: 'fa-briefcase',
  bold: 'fa-bolt',
  playful: 'fa-star',
  authoritative: 'fa-crown',
  inspirational: 'fa-lightbulb',
};

const TONE_COLORS: string[] = [
  '#6366F1', // indigo
  '#8B5CF6', // violet
  '#EC4899', // pink
  '#F59E0B', // amber
  '#10B981', // emerald
  '#3B82F6', // blue
];

const BrandToneSelector: React.FC<BrandToneSelectorProps> = ({
  toneOptions,
  onSelectTone,
  onBack,
  onSkip,
  brandName,
}) => {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const getIconClass = (name: string): string => {
    const key = name.toLowerCase();
    for (const [k, v] of Object.entries(TONE_ICONS)) {
      if (key.includes(k)) return v;
    }
    return 'fa-palette';
  };

  const handleSelect = (tone: ToneOption) => {
    setSelectedId(tone.tone_id || tone.name);
    // Small delay for visual feedback before triggering
    setTimeout(() => onSelectTone(tone), 300);
  };

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '0 24px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '32px' }}>
        <button
          onClick={onBack}
          style={{
            padding: '10px 20px',
            background: 'white',
            border: '2px solid #E2E8F0',
            color: '#475569',
            fontWeight: '700',
            borderRadius: '12px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: '14px',
            transition: 'all 0.2s',
          }}
          onMouseOver={e => (e.currentTarget.style.background = '#F8FAFC')}
          onMouseOut={e => (e.currentTarget.style.background = 'white')}
        >
          <i className="fas fa-arrow-left" style={{ fontSize: '12px' }} />
          Back to Review
        </button>

        <div style={{ textAlign: 'center', flex: 1 }}>
          <h2 style={{ fontSize: '28px', fontWeight: '900', color: '#0F172A', margin: 0 }}>
            Select Your Brand Tone
          </h2>
          <p style={{ fontSize: '15px', color: '#64748B', marginTop: '6px' }}>
            Choose the tone that best reflects {brandName ? `${brandName}'s` : 'your brand\'s'} identity and values. This will guide the content creation process.
          </p>
        </div>

        <button
          onClick={onSkip}
          style={{
            padding: '10px 20px',
            background: '#6366F1',
            border: 'none',
            color: 'white',
            fontWeight: '700',
            borderRadius: '12px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: '14px',
            boxShadow: '0 4px 14px rgba(99,102,241,0.3)',
            transition: 'all 0.2s',
          }}
          onMouseOver={e => (e.currentTarget.style.background = '#4F46E5')}
          onMouseOut={e => (e.currentTarget.style.background = '#6366F1')}
        >
          Skip & Use Default
          <i className="fas fa-arrow-right" style={{ fontSize: '12px' }} />
        </button>
      </div>

      {/* Tone Cards Grid */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {toneOptions.map((tone, index) => {
          const color = TONE_COLORS[index % TONE_COLORS.length];
          const toneId = tone.tone_id || tone.name;
          const isSelected = selectedId === toneId;
          const isHovered = hoveredId === toneId;

          return (
            <div
              key={toneId}
              onMouseEnter={() => setHoveredId(toneId)}
              onMouseLeave={() => setHoveredId(null)}
              onClick={() => handleSelect(tone)}
              style={{
                background: isSelected ? `linear-gradient(135deg, ${color}08, ${color}15)` : 'white',
                border: isSelected
                  ? `2px solid ${color}`
                  : isHovered
                  ? `2px solid ${color}80`
                  : '2px solid #E2E8F0',
                borderRadius: '20px',
                padding: '28px 32px',
                cursor: 'pointer',
                transition: 'all 0.25s ease',
                transform: isHovered ? 'translateY(-2px)' : 'none',
                boxShadow: isHovered
                  ? `0 12px 32px ${color}20`
                  : isSelected
                  ? `0 8px 24px ${color}25`
                  : '0 2px 8px rgba(0,0,0,0.04)',
                position: 'relative',
                overflow: 'hidden',
              }}
            >
              {/* Recommended badge */}
              {tone.recommended && (
                <div style={{
                  position: 'absolute',
                  top: '16px',
                  right: '16px',
                  background: `${color}15`,
                  color: color,
                  fontSize: '11px',
                  fontWeight: '800',
                  padding: '4px 12px',
                  borderRadius: '20px',
                  letterSpacing: '0.5px',
                  textTransform: 'uppercase',
                }}>
                  Recommended
                </div>
              )}

              {/* Selected checkmark */}
              {isSelected && (
                <div style={{
                  position: 'absolute',
                  top: '16px',
                  left: '16px',
                  width: '28px',
                  height: '28px',
                  borderRadius: '50%',
                  background: color,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'white',
                  fontSize: '14px',
                  animation: 'fadeIn 0.3s ease',
                }}>
                  <i className="fas fa-check" />
                </div>
              )}

              {/* Tone Header */}
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '20px', marginBottom: '16px' }}>
                <div style={{
                  width: '52px',
                  height: '52px',
                  borderRadius: '16px',
                  background: `linear-gradient(135deg, ${color}, ${color}CC)`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'white',
                  fontSize: '22px',
                  flexShrink: 0,
                  boxShadow: `0 4px 12px ${color}40`,
                }}>
                  <i className={`fas ${getIconClass(tone.name)}`} />
                </div>
                <div style={{ flex: 1 }}>
                  <h3 style={{ fontSize: '20px', fontWeight: '800', color: '#0F172A', margin: '0 0 6px 0' }}>
                    {tone.name}
                  </h3>
                  <p style={{ fontSize: '14px', color: '#64748B', margin: 0, lineHeight: '1.6' }}>
                    {tone.description}
                  </p>
                </div>
              </div>

              {/* Example Post */}
              {tone.example_post?.content && (
                <div style={{
                  background: '#F8FAFC',
                  border: '1px solid #E2E8F0',
                  borderRadius: '12px',
                  padding: '16px 20px',
                  marginBottom: '16px',
                  borderLeft: `4px solid ${color}`,
                }}>
                  <div style={{ fontSize: '11px', fontWeight: '700', color: '#94A3B8', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '8px' }}>
                    Example Post
                  </div>
                  <p style={{ fontSize: '14px', color: '#334155', margin: 0, lineHeight: '1.7', fontStyle: 'italic' }}>
                    "{tone.example_post.content}"
                  </p>
                </div>
              )}

              {/* Voice Characteristics & Best For */}
              <div style={{ display: 'flex', gap: '24px', flexWrap: 'wrap' }}>
                {tone.voice_characteristics && tone.voice_characteristics.length > 0 && (
                  <div style={{ flex: 1, minWidth: '200px' }}>
                    <div style={{ fontSize: '11px', fontWeight: '700', color: '#94A3B8', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '8px' }}>
                      Voice Characteristics
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                      {tone.voice_characteristics.map((char, i) => (
                        <span key={i} style={{
                          background: `${color}10`,
                          color: color,
                          fontSize: '12px',
                          fontWeight: '700',
                          padding: '4px 12px',
                          borderRadius: '20px',
                          border: `1px solid ${color}25`,
                        }}>
                          {char}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {tone.best_for && tone.best_for.length > 0 && (
                  <div style={{ flex: 1, minWidth: '200px' }}>
                    <div style={{ fontSize: '11px', fontWeight: '700', color: '#94A3B8', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '8px' }}>
                      Best For
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                      {tone.best_for.map((bf, i) => (
                        <span key={i} style={{
                          background: '#F1F5F9',
                          color: '#475569',
                          fontSize: '12px',
                          fontWeight: '600',
                          padding: '4px 12px',
                          borderRadius: '20px',
                          border: '1px solid #E2E8F0',
                        }}>
                          {bf}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Select button */}
              <div style={{ marginTop: '20px', display: 'flex', justifyContent: 'flex-end' }}>
                <div style={{
                  padding: '8px 24px',
                  borderRadius: '10px',
                  background: isSelected ? color : isHovered ? `${color}10` : 'transparent',
                  color: isSelected ? 'white' : color,
                  fontWeight: '700',
                  fontSize: '13px',
                  border: `2px solid ${isSelected ? color : isHovered ? color : 'transparent'}`,
                  transition: 'all 0.2s',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                }}>
                  {isSelected ? (
                    <>
                      <i className="fas fa-check" /> Selected - Generating...
                    </>
                  ) : (
                    <>
                      <i className="fas fa-hand-pointer" /> Click to Select This Tone
                    </>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default BrandToneSelector;
