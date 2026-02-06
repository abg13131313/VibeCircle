import React, { useState } from 'react';
import { colors } from '../src/styles/colors';

interface Content360DashboardProps {
  roadmap: any;
  generatedContent: any;
  onGenerateChannel: (channelId: string, channelType: string, channelData: any) => void;
  onViewCalendar?: () => void;
}

export const Content360Dashboard: React.FC<Content360DashboardProps> = ({
  roadmap,
  generatedContent,
  onGenerateChannel,
  onViewCalendar
}) => {
  const [expandedChannel, setExpandedChannel] = useState<string | null>(null);

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return colors.grayDarker;
      case 'medium': return colors.grayDark;
      case 'low': return colors.gray;
      default: return colors.gray;
    }
  };
  
  const getPriorityBg = (priority: string) => {
    switch (priority) {
      case 'high': return colors.bgLighter;
      case 'medium': return colors.bgLight;
      case 'low': return colors.bgLight;
      default: return colors.bgLight;
    }
  };

  const isGenerated = (channelName: string) => {
    const channelId = channelName.toLowerCase().replace(/\s+/g, '_');
    return generatedContent && generatedContent[channelId];
  };

  const renderChannel = (channel: any, channelType: string) => {
    const channelId = channel.channel_name.toLowerCase().replace(/\s+/g, '_');
    const generated = isGenerated(channel.channel_name);
    const isExpanded = expandedChannel === channelId;

    return (
      <div
        key={channelId}
        style={{
          backgroundColor: 'white',
          border: `2px solid ${generated ? colors.primary : colors.border}`,
          borderRadius: '12px',
          padding: '20px',
          marginBottom: '15px',
          transition: 'all 0.3s',
          boxShadow: generated ? `0 4px 12px ${colors.primary}33` : 'none'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '15px' }}>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
              <span style={{ fontSize: '24px' }}>{channel.icon}</span>
              <h3 style={{ fontSize: '18px', fontWeight: '700', margin: 0 }}>
                {channel.channel_name}
              </h3>
              <span style={{
                backgroundColor: getPriorityBg(channel.priority),
                color: getPriorityColor(channel.priority),
                padding: '4px 10px',
                borderRadius: '6px',
                fontSize: '12px',
                fontWeight: '600',
                textTransform: 'uppercase'
              }}>
                {channel.priority} Priority
              </span>
              {generated && (
                <span style={{
                  backgroundColor: colors.bgLighter,
                  color: colors.primary,
                  padding: '4px 10px',
                  borderRadius: '6px',
                  fontSize: '12px',
                  fontWeight: '600'
                }}>
                  ✓ Generated
                </span>
              )}
            </div>
            <p style={{ color: colors.textSecondary, fontSize: '14px', marginBottom: '8px' }}>
              {channel.purpose}
            </p>
          </div>
          
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <button
              onClick={() => setExpandedChannel(isExpanded ? null : channelId)}
              style={{
                backgroundColor: colors.bgLight,
                color: colors.grayDarker,
                padding: '8px 16px',
                border: 'none',
                borderRadius: '6px',
                fontSize: '13px',
                fontWeight: '600',
                cursor: 'pointer'
              }}
            >
              {isExpanded ? '▲ Hide' : '▼ Details'}
            </button>
            
            {!generated && (
              <button
                onClick={() => onGenerateChannel(channelId, channelType, channel)}
                style={{
                  backgroundColor: '#3B82F6',
                  color: 'white',
                  padding: '8px 20px',
                  border: 'none',
                  borderRadius: '6px',
                  fontSize: '13px',
                  fontWeight: '600',
                  cursor: 'pointer',
                  boxShadow: '0 2px 8px rgba(59, 130, 246, 0.3)'
                }}
              >
                🚀 Generate
              </button>
            )}
          </div>
        </div>

        {isExpanded && (
          <div style={{
            backgroundColor: '#F9FAFB',
            padding: '20px',
            borderRadius: '8px',
            marginTop: '15px'
          }}>
            <div style={{ marginBottom: '15px' }}>
              <strong style={{ fontSize: '14px', color: '#374151' }}>Why This Channel:</strong>
              <p style={{ marginTop: '8px', lineHeight: '1.6', color: '#6B7280' }}>
                {channel.why_this_channel}
              </p>
            </div>

            <div style={{ marginBottom: '15px' }}>
              <strong style={{ fontSize: '14px', color: '#374151' }}>Content Suggestions:</strong>
              <div style={{ marginTop: '10px', display: 'grid', gap: '10px' }}>
                {channel.content_suggestions?.map((suggestion: any, idx: number) => (
                  <div
                    key={idx}
                    style={{
                      backgroundColor: 'white',
                      padding: '12px',
                      borderRadius: '6px',
                      border: '1px solid #E5E7EB'
                    }}
                  >
                    <div style={{ fontWeight: '600', fontSize: '13px', marginBottom: '4px', color: '#1F2937' }}>
                      {suggestion.type}: {suggestion.topic}
                    </div>
                    <div style={{ fontSize: '12px', color: '#6B7280' }}>
                      {suggestion.description}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ fontSize: '13px', color: '#6B7280' }}>
              ⏱️ <strong>Estimated Time:</strong> {channel.estimated_time}
            </div>
          </div>
        )}
      </div>
    );
  };

  const sections = [
    { key: 'owned_media', title: '📝 Owned Media', color: '#10B981' },
    { key: 'paid_media', title: '💰 Paid Media', color: '#F59E0B' },
    { key: 'social_media', title: '📱 Social Media', color: '#3B82F6' },
    { key: 'lifecycle', title: '🔄 Lifecycle Marketing', color: '#8B5CF6' },
    { key: 'earned_media', title: '🏆 Earned Media', color: '#EC4899' }
  ];

  // Handle measurement separately as it's a single item, not an array
  const measurementChannel = roadmap?.measurement;

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '20px' }}>
      <div style={{
        backgroundColor: '#4C1D95',
        color: 'white',
        padding: '40px',
        borderRadius: '16px',
        marginBottom: '30px',
        textAlign: 'center'
      }}>
        <h1 style={{ fontSize: '32px', fontWeight: '700', marginBottom: '10px' }}>
          🎯 360° Content Strategy Roadmap
        </h1>
        <p style={{ fontSize: '16px', opacity: 0.9, marginBottom: '20px' }}>
          Your personalized marketing content recommendations across all channels
        </p>
        <p style={{ fontSize: '14px', opacity: 0.8, marginBottom: '20px' }}>
          Click "Generate" on any channel to create ready-to-use content
        </p>
        {onViewCalendar && (
          <button
            onClick={onViewCalendar}
            style={{
              backgroundColor: 'white',
              color: '#4C1D95',
              padding: '14px 32px',
              border: 'none',
              borderRadius: '12px',
              fontSize: '16px',
              fontWeight: '700',
              cursor: 'pointer',
              boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
              transition: 'transform 0.2s'
            }}
            onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.05)'}
            onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
          >
            🗓️ View Master Content Calendar
          </button>
        )}
      </div>

      {sections.map(section => {
        const channels = roadmap?.[section.key] || [];
        if (channels.length === 0) return null;

        return (
          <div key={section.key} style={{ marginBottom: '40px' }}>
            <h2 style={{
              fontSize: '24px',
              fontWeight: '700',
              marginBottom: '20px',
              color: section.color,
              display: 'flex',
              alignItems: 'center',
              gap: '10px'
            }}>
              {section.title}
              <span style={{
                backgroundColor: `${section.color}20`,
                color: section.color,
                padding: '4px 12px',
                borderRadius: '20px',
                fontSize: '14px',
                fontWeight: '600'
              }}>
                {channels.length} channels
              </span>
            </h2>
            {channels.map((channel: any) => renderChannel(channel, section.key))}
          </div>
        );
      })}

      {/* Measurement Section - Single Channel */}
      {measurementChannel && (
        <div style={{ marginBottom: '40px' }}>
          <h2 style={{
            fontSize: '24px',
            fontWeight: '700',
            marginBottom: '20px',
            color: '#10B981',
            display: 'flex',
            alignItems: 'center',
            gap: '10px'
          }}>
            📊 Measurement & Analytics
          </h2>
          {renderChannel(measurementChannel, 'measurement')}
        </div>
      )}
    </div>
  );
};

export default Content360Dashboard;
