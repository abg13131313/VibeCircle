import React, { useState, useEffect } from 'react';
import { authDb } from '../src/services/authDatabase';
import type { Campaign, CampaignPhase } from '../types';
import { colors, getStatusColor, getPhaseColor, withOpacity } from '../src/styles/colors';

interface CampaignDashboardProps {
  brandId: string;
  brandName: string;
  onCreateCampaign: () => void;
  onSelectCampaign: (campaignId: string) => void;
  onBack?: () => void;
}

export const CampaignDashboard: React.FC<CampaignDashboardProps> = ({
  brandId,
  brandName,
  onCreateCampaign,
  onSelectCampaign,
  onBack
}) => {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [phasesMap, setPhasesMap] = useState<{ [key: string]: CampaignPhase[] }>({});

  useEffect(() => {
    loadCampaigns();
  }, [brandId]);

  const loadCampaigns = async () => {
    try {
      console.log('📊 Loading campaigns for brand:', brandId);
      const data = await authDb.strategies.getAll(brandId) as any as Campaign[];
      console.log('✅ Loaded', data.length, 'campaigns');
      setCampaigns(data);

      // Load phases for each campaign
      const phases: { [key: string]: CampaignPhase[] } = {};
      await Promise.all(
        data.map(async (campaign) => {
          const campaignPhases = await authDb.phases.getAllByStrategy(campaign.id);
          phases[campaign.id] = campaignPhases;
        })
      );
      setPhasesMap(phases);
    } catch (error) {
      console.error('❌ Failed to load campaigns:', error);
    } finally {
      setLoading(false);
    }
  };



  const getProgressPercentage = (campaign: Campaign) => {
    if (!campaign.current_week || !campaign.total_weeks) return 0;
    return Math.round((campaign.current_week / campaign.total_weeks) * 100);
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'in_progress': return '▶️';
      case 'completed': return '✅';
      case 'draft': return '📝';
      case 'archived': return '📦';
      default: return '📊';
    }
  };

  if (loading) {
    return (
      <div style={{ padding: '40px', textAlign: 'center' }}>
        <div style={{ fontSize: '48px', marginBottom: '20px' }}>⏳</div>
        <div style={{ color: colors.primary, fontSize: '18px' }}>Loading campaigns...</div>
      </div>
    );
  }

  return (
    <div style={{ 
      padding: '30px',
      maxWidth: '1400px',
      margin: '0 auto'
    }}>
      {/* Header */}
      <div style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center',
        marginBottom: '30px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          {onBack && (
            <button
              onClick={onBack}
              style={{
                background: colors.bgWhite,
                color: colors.primary,
                border: `2px solid ${colors.border}`,
                padding: '10px 20px',
                borderRadius: '8px',
                fontSize: '14px',
                fontWeight: 'bold',
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}
              onMouseOver={(e) => {
                e.currentTarget.style.background = colors.bgLighter;
              }}
              onMouseOut={(e) => {
                e.currentTarget.style.background = colors.bgWhite;
              }}
            >
              ← Back to Brands
            </button>
          )}
          <div>
            <h1 style={{ 
              fontSize: '32px', 
              margin: '0 0 10px 0',
              color: colors.textPrimary,
              fontWeight: 'bold'
            }}>
              {brandName}
            </h1>
            <p style={{ 
              fontSize: '16px', 
              color: colors.textSecondary, 
              margin: 0 
            }}>
              Marketing Campaigns
            </p>
          </div>
        </div>
        <button
          onClick={onCreateCampaign}
          style={{
            background: colors.primary,
            color: colors.textWhite,
            border: 'none',
            padding: '15px 30px',
            borderRadius: '8px',
            fontSize: '16px',
            fontWeight: 'bold',
            cursor: 'pointer',
            boxShadow: `0 4px 15px ${withOpacity(colors.primary, 0.3)}`,
            transition: 'transform 0.2s'
          }}
          onMouseOver={(e) => e.currentTarget.style.transform = 'scale(1.05)'}
          onMouseOut={(e) => e.currentTarget.style.transform = 'scale(1)'}
        >
          + Create New Campaign
        </button>
      </div>

      {/* Campaigns Grid */}
      {campaigns.length === 0 ? (
        <div style={{
          textAlign: 'center',
          padding: '80px 20px',
          background: colors.bgLight,
          borderRadius: '12px',
          border: `2px dashed ${colors.border}`
        }}>
          <div style={{ fontSize: '64px', marginBottom: '20px' }}>🚀</div>
          <h2 style={{ 
            color: colors.primary, 
            marginBottom: '10px',
            fontSize: '24px'
          }}>
            No Campaigns Yet
          </h2>
          <p style={{ color: '#999', marginBottom: '30px' }}>
            Create your first marketing campaign to get started
          </p>
          <button
            onClick={onCreateCampaign}
            style={{
              background: colors.success,
              color: colors.textWhite,
              border: 'none',
              padding: '15px 40px',
              borderRadius: '8px',
              fontSize: '16px',
              fontWeight: 'bold',
              cursor: 'pointer',
              boxShadow: `0 4px 15px ${withOpacity(colors.success, 0.4)}`
            }}
          >
            Create First Campaign
          </button>
        </div>
      ) : (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(400px, 1fr))',
          gap: '25px'
        }}>
          {campaigns.map((campaign) => {
            const progress = getProgressPercentage(campaign);
            const phases = phasesMap[campaign.id] || [];
            const currentPhase = phases.find(p => p.phase_number === campaign.current_week);

            return (
              <div
                key={campaign.id}
                onClick={() => onSelectCampaign(campaign.id)}
                style={{
                  background: 'linear-gradient(135deg, rgba(0,240,255,0.1), rgba(191,0,255,0.1))',
                  border: `2px solid ${getStatusColor(campaign.status)}`,
                  borderRadius: '12px',
                  padding: '25px',
                  cursor: 'pointer',
                  transition: 'all 0.3s',
                  boxShadow: `0 4px 20px ${getStatusColor(campaign.status)}33`
                }}
                onMouseOver={(e) => {
                  e.currentTarget.style.transform = 'translateY(-5px)';
                  e.currentTarget.style.boxShadow = `0 8px 30px ${getStatusColor(campaign.status)}66`;
                }}
                onMouseOut={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = `0 4px 20px ${getStatusColor(campaign.status)}33`;
                }}
              >
                {/* Campaign Header */}
                <div style={{ 
                  display: 'flex', 
                  justifyContent: 'space-between', 
                  alignItems: 'flex-start',
                  marginBottom: '15px'
                }}>
                  <div style={{ flex: 1 }}>
                    <h3 style={{ 
                      fontSize: '20px', 
                      margin: '0 0 8px 0',
                      color: '#fff',
                      fontWeight: 'bold'
                    }}>
                      {campaign.strategy_name}
                    </h3>
                    {campaign.campaign_description && (
                      <p style={{ 
                        fontSize: '14px', 
                        color: '#aaa', 
                        margin: 0,
                        lineHeight: '1.4'
                      }}>
                        {campaign.campaign_description.slice(0, 80)}
                        {campaign.campaign_description.length > 80 && '...'}
                      </p>
                    )}
                  </div>
                  <div style={{
                    fontSize: '24px',
                    marginLeft: '15px'
                  }}>
                    {getStatusIcon(campaign.status)}
                  </div>
                </div>

                {/* Status Badge */}
                <div style={{ 
                  display: 'inline-block',
                  background: getStatusColor(campaign.status),
                  color: '#000',
                  padding: '4px 12px',
                  borderRadius: '12px',
                  fontSize: '12px',
                  fontWeight: 'bold',
                  marginBottom: '15px',
                  textTransform: 'uppercase'
                }}>
                  {campaign.status.replace('_', ' ')}
                </div>

                {/* Current Phase */}
                {campaign.status === 'in_progress' && currentPhase && (
                  <div style={{
                    background: colors.bgLighter,
                    padding: '12px',
                    borderRadius: '8px',
                    marginBottom: '15px',
                    border: `2px solid ${getPhaseColor(campaign.current_phase)}`
                  }}>
                    <div style={{ 
                      fontSize: '12px', 
                      color: colors.textSecondary, 
                      marginBottom: '5px',
                      textTransform: 'uppercase',
                      letterSpacing: '1px'
                    }}>
                      Current Phase
                    </div>
                    <div style={{ 
                      color: getPhaseColor(campaign.current_phase),
                      fontSize: '16px',
                      fontWeight: 'bold'
                    }}>
                      Week {campaign.current_week} of {campaign.total_weeks}: {currentPhase.phase_name}
                    </div>
                    {currentPhase.strategic_focus?.theme && (
                      <div style={{ 
                        fontSize: '13px', 
                        color: '#aaa', 
                        marginTop: '5px',
                        fontStyle: 'italic'
                      }}>
                        "{currentPhase.strategic_focus.theme}"
                      </div>
                    )}
                  </div>
                )}

                {/* Progress Bar */}
                {campaign.status === 'in_progress' && (
                  <div style={{ marginBottom: '15px' }}>
                    <div style={{ 
                      display: 'flex', 
                      justifyContent: 'space-between',
                      marginBottom: '8px'
                    }}>
                      <span style={{ fontSize: '13px', color: '#999' }}>Progress</span>
                      <span style={{ 
                        fontSize: '13px', 
                        color: colors.success,
                        fontWeight: 'bold'
                      }}>
                        {progress}%
                      </span>
                    </div>
                    <div style={{
                      width: '100%',
                      height: '8px',
                      background: withOpacity(colors.gray, 0.1),
                      borderRadius: '4px',
                      overflow: 'hidden'
                    }}>
                      <div style={{
                        width: `${progress}%`,
                        height: '100%',
                        background: colors.success,
                        borderRadius: '4px',
                        boxShadow: '0 0 10px rgba(0,255,136,0.5)',
                        transition: 'width 0.5s'
                      }} />
                    </div>
                  </div>
                )}

                {/* Objectives */}
                {campaign.campaign_objectives && campaign.campaign_objectives.length > 0 && (
                  <div style={{ marginTop: '15px' }}>
                    <div style={{ 
                      fontSize: '12px', 
                      color: colors.textSecondary, 
                      marginBottom: '8px',
                      textTransform: 'uppercase',
                      letterSpacing: '1px'
                    }}>
                      Key Objectives
                    </div>
                    {campaign.campaign_objectives.slice(0, 2).map((obj, idx) => (
                      <div 
                        key={idx}
                        style={{ 
                          fontSize: '13px', 
                          color: '#ccc',
                          marginBottom: '5px',
                          display: 'flex',
                          alignItems: 'center'
                        }}
                      >
                        <span style={{ color: colors.success, marginRight: '8px' }}>▸</span>
                        {obj.objective}
                      </div>
                    ))}
                  </div>
                )}

                {/* Dates */}
                {campaign.start_date && (
                  <div style={{ 
                    marginTop: '15px',
                    paddingTop: '15px',
                    borderTop: `1px solid ${colors.border}`,
                    fontSize: '12px',
                    color: colors.textSecondary,
                    display: 'flex',
                    justifyContent: 'space-between'
                  }}>
                    <span>Started: {new Date(campaign.start_date).toLocaleDateString()}</span>
                    {campaign.end_date && (
                      <span>Ends: {new Date(campaign.end_date).toLocaleDateString()}</span>
                    )}
                  </div>
                )}

                {/* Completed Badge */}
                {campaign.status === 'completed' && campaign.completed_at && (
                  <div style={{
                    marginTop: '15px',
                    paddingTop: '15px',
                    borderTop: `1px solid ${colors.border}`,
                    fontSize: '13px',
                    color: colors.primary,
                    textAlign: 'center'
                  }}>
                    ✅ Completed: {new Date(campaign.completed_at).toLocaleDateString()}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
