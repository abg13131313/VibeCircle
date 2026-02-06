import React, { useState } from 'react';
import { exportToCSV, downloadPackage } from '../utils/localStorage';

interface StrategyDisplayProps {
  plan: any;
  execution: any;
}

const StrategyDisplay: React.FC<StrategyDisplayProps> = ({ plan, execution }) => {
  const [activeTab, setActiveTab] = useState<'execution' | 'summary' | 'research' | 'strategy' | 'roadmap'>('execution');

  const dailyContent = execution?.daily_content?.week_1_content_calendar || [];
  const visualConcepts = execution?.visual_concepts?.instagram_visuals || {};
  const executionPackage = execution?.final_package?.execution_package || {};

  console.log('📊 StrategyDisplay received:', { plan, execution, dailyContent, dailyContentLength: dailyContent.length });

  const tabs = [
    { id: 'execution', label: 'Week 1 Execution', icon: '🚀' },
    { id: 'summary', label: 'Executive Summary', icon: '⭐' },
    { id: 'research', label: 'Research', icon: '🔍' },
    { id: 'strategy', label: 'Strategy', icon: '📊' },
    { id: 'roadmap', label: 'Roadmap', icon: '📅' }
  ];

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '20px' }}>
      {/* Header */}
      <div style={{
        backgroundColor: '#4C1D95',
        color: 'white',
        padding: '40px',
        borderRadius: '16px',
        marginBottom: '30px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
          <span style={{
            backgroundColor: '#10B981',
            color: 'white',
            padding: '4px 12px',
            borderRadius: '20px',
            fontSize: '12px',
            fontWeight: '600'
          }}>
            V2.1 EXECUTION READY
          </span>
          <span style={{ fontSize: '14px', opacity: 0.8 }}>
            Generated {new Date().toLocaleDateString()}
          </span>
        </div>
        <h1 style={{ fontSize: '36px', fontWeight: '700', marginBottom: '10px' }}>
          Strategy Unlocked
        </h1>
        <p style={{ fontSize: '18px', opacity: 0.9 }}>Strategic Intelligence Package</p>

        <div style={{ display: 'flex', gap: '15px', marginTop: '25px' }}>
          <button
            onClick={() => exportToCSV(dailyContent)}
            style={{
              backgroundColor: 'white',
              color: '#4C1D95',
              padding: '12px 24px',
              border: 'none',
              borderRadius: '8px',
              fontSize: '16px',
              fontWeight: '600',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}
          >
            📄 Export CSV
          </button>
          <button
            onClick={() => downloadPackage(execution)}
            style={{
              backgroundColor: '#10B981',
              color: 'white',
              padding: '12px 24px',
              border: 'none',
              borderRadius: '8px',
              fontSize: '16px',
              fontWeight: '600',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}
          >
            ☁️ Download Package
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div style={{
        display: 'flex',
        gap: '10px',
        marginBottom: '30px',
        borderBottom: '2px solid #E5E7EB',
        overflowX: 'auto'
      }}>
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            style={{
              padding: '12px 24px',
              border: 'none',
              backgroundColor: activeTab === tab.id ? '#4C1D95' : 'transparent',
              color: activeTab === tab.id ? 'white' : '#6B7280',
              borderRadius: '8px 8px 0 0',
              cursor: 'pointer',
              fontSize: '15px',
              fontWeight: '600',
              whiteSpace: 'nowrap',
              transition: 'all 0.2s'
            }}
          >
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      {/* Content */}
      {activeTab === 'execution' && (
        <div>
          <h2 style={{ fontSize: '28px', fontWeight: '700', marginBottom: '10px' }}>
            📅 WEEK 1 CONTENT CALENDAR
          </h2>
          <p style={{ color: '#6B7280', marginBottom: '30px' }}>
            {dailyContent.length} days of optimized social media content ready to execute.
          </p>

          {dailyContent.length === 0 ? (
            <div style={{
              backgroundColor: '#FEF3C7',
              border: '2px solid #F59E0B',
              borderRadius: '12px',
              padding: '30px',
              textAlign: 'center'
            }}>
              <h3 style={{ color: '#92400E', marginBottom: '10px' }}>⚠️ No Content Generated</h3>
              <p style={{ color: '#78350F' }}>
                The daily content calendar is empty. Please check the data structure.
              </p>
              <pre style={{ marginTop: '20px', textAlign: 'left', fontSize: '12px', backgroundColor: '#FEF9C3', padding: '10px', borderRadius: '6px', overflow: 'auto' }}>
                {JSON.stringify({ execution }, null, 2)}
              </pre>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: '20px' }}>
              {dailyContent.map((day: any, index: number) => (
                <div
                  key={index}
                  style={{
                    backgroundColor: 'white',
                    border: '2px solid #E5E7EB',
                    borderRadius: '12px',
                    padding: '24px',
                    transition: 'all 0.2s'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '15px' }}>
                    <div>
                      <div style={{ display: 'flex', gap: '10px', alignItems: 'center', marginBottom: '8px' }}>
                        <span style={{
                          backgroundColor: '#4C1D95',
                          color: 'white',
                          padding: '4px 12px',
                          borderRadius: '6px',
                          fontSize: '14px',
                          fontWeight: '600'
                        }}>
                          Day {day.day_number || index + 1}
                        </span>
                        <span style={{ color: '#6B7280', fontSize: '14px' }}>
                          {day.date || `Day ${index + 1}`}
                        </span>
                        <span style={{
                          backgroundColor: '#F3F4F6',
                          color: '#374151',
                          padding: '4px 10px',
                          borderRadius: '6px',
                          fontSize: '12px',
                          fontWeight: '500'
                        }}>
                          {day.platform || 'Instagram'}
                        </span>
                      </div>
                      <div style={{ fontSize: '20px', fontWeight: '700', color: '#111827', marginBottom: '4px' }}>
                        {day.topic || 'Content Topic'}
                      </div>
                      <div style={{ fontSize: '12px', color: '#9CA3AF', fontWeight: '500' }}>
                        {day.content_type || 'Post Type'}
                      </div>
                    </div>
                  </div>

                  <div style={{ marginBottom: '16px' }}>
                    <div style={{ fontSize: '12px', fontWeight: '600', color: '#6B7280', textTransform: 'uppercase', marginBottom: '6px' }}>
                      Hook
                    </div>
                    <div style={{
                      backgroundColor: '#F9FAFB',
                      padding: '12px',
                      borderRadius: '8px',
                      fontSize: '14px',
                      color: '#374151',
                      border: '1px solid #E5E7EB',
                      fontWeight: '500'
                    }}>
                      {day.hook || 'Hook line to grab attention'}
                    </div>
                  </div>

                  <div style={{ marginBottom: '16px' }}>
                    <div style={{ fontSize: '12px', fontWeight: '600', color: '#6B7280', textTransform: 'uppercase', marginBottom: '6px' }}>
                      Body Content
                    </div>
                    <div style={{
                      backgroundColor: '#F9FAFB',
                      padding: '12px',
                      borderRadius: '8px',
                      fontSize: '14px',
                      color: '#374151',
                      lineHeight: '1.6',
                      border: '1px solid #E5E7EB'
                    }}>
                      {day.body || 'Main content body'}
                    </div>
                  </div>

                  <div style={{ marginBottom: '16px' }}>
                    <div style={{ fontSize: '12px', fontWeight: '600', color: '#6B7280', textTransform: 'uppercase', marginBottom: '6px' }}>
                      Call to Action
                    </div>
                    <div style={{
                      backgroundColor: '#EEF2FF',
                      padding: '12px',
                      borderRadius: '8px',
                      fontSize: '14px',
                      color: '#4C1D95',
                      border: '1px solid #C7D2FE',
                      fontWeight: '600'
                    }}>
                      {day.cta || 'Call to action'}
                    </div>
                  </div>

                  {day.hashtags && day.hashtags.length > 0 && (
                    <div style={{ marginBottom: '16px' }}>
                      <div style={{ fontSize: '12px', fontWeight: '600', color: '#6B7280', textTransform: 'uppercase', marginBottom: '6px' }}>
                        Hashtags
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                        {day.hashtags.map((tag: string, i: number) => (
                          <span
                            key={i}
                            style={{
                              backgroundColor: '#DBEAFE',
                              color: '#1E40AF',
                              padding: '4px 10px',
                              borderRadius: '6px',
                              fontSize: '12px',
                              fontWeight: '500'
                            }}
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {day.notes && (
                    <div style={{
                      backgroundColor: '#FFFBEB',
                      border: '1px solid #FDE68A',
                      borderRadius: '8px',
                      padding: '12px',
                      fontSize: '13px',
                      color: '#92400E'
                    }}>
                      <strong>📝 Creator Notes:</strong> {day.notes}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'summary' && (
        <div style={{ padding: '40px', backgroundColor: 'white', borderRadius: '12px' }}>
          <h2 style={{ fontSize: '28px', fontWeight: '700', marginBottom: '20px' }}>
            Executive Summary
          </h2>
          <p style={{ color: '#6B7280', fontSize: '16px', lineHeight: '1.6' }}>
            Your strategic marketing plan has been generated with {dailyContent.length} days of content.
            Export the CSV to get started with your Week 1 execution.
          </p>
        </div>
      )}

      {(activeTab === 'research' || activeTab === 'strategy' || activeTab === 'roadmap') && (
        <div style={{
          padding: '80px 40px',
          textAlign: 'center',
          backgroundColor: 'white',
          borderRadius: '12px'
        }}>
          <div style={{ fontSize: '48px', marginBottom: '20px', opacity: 0.2 }}>📋</div>
          <h3 style={{ fontSize: '20px', fontWeight: '700', color: '#9CA3AF', marginBottom: '10px' }}>
            ACCESSING STRATEGY ARCHIVE
          </h3>
          <p style={{ fontSize: '14px', color: '#D1D5DB' }}>
            Fetching detailed reports from multi-agent synthesis...
          </p>
        </div>
      )}
    </div>
  );
};

export default StrategyDisplay;
