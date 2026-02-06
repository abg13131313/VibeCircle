import React, { useEffect, useState } from 'react';
import { supabase } from '../config/supabase';

interface Strategy {
  id: string;
  strategy_name: string;
  status: string;
  created_at: string;
  completed_at?: string;
  user_input: any;
}

interface BrandDashboardProps {
  brandId: string;
  brandName: string;
  onCreateNewStrategy: () => void;
  onViewStrategy: (strategyId: string) => void;
  onBack: () => void;
}

export const BrandDashboard: React.FC<BrandDashboardProps> = ({
  brandId,
  brandName,
  onCreateNewStrategy,
  onViewStrategy,
  onBack
}) => {
  const [strategies, setStrategies] = useState<Strategy[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStrategies();
  }, [brandId]);

  const loadStrategies = async () => {
    setLoading(true);
    
    const { data, error } = await supabase
      .from('strategies')
      .select('*')
      .eq('brand_id', brandId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Failed to load strategies:', error);
    } else {
      setStrategies(data || []);
    }
    
    setLoading(false);
  };

  const getStatusColor = (status: string) => {
    switch(status) {
      case 'completed': return '#10B981';
      case 'in_progress': return '#F59E0B';
      case 'draft': return '#6B7280';
      case 'archived': return '#9CA3AF';
      default: return '#6B7280';
    }
  };

  const getStatusLabel = (status: string) => {
    switch(status) {
      case 'completed': return '✓ Completed';
      case 'in_progress': return '⏳ In Progress';
      case 'draft': return '📝 Draft';
      case 'archived': return '📦 Archived';
      default: return status;
    }
  };

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
      }}>
        <div style={{
          textAlign: 'center',
          color: 'white'
        }}>
          <div style={{
            fontSize: '48px',
            marginBottom: '20px'
          }}>
            🔄
          </div>
          <div style={{ fontSize: '20px', fontWeight: '600' }}>
            Loading strategies...
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      padding: '40px 20px'
    }}>
      <div style={{
        maxWidth: '1400px',
        margin: '0 auto'
      }}>
        {/* Header */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '40px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
            <button
              onClick={onBack}
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.2)',
                color: 'white',
                border: 'none',
                borderRadius: '12px',
                padding: '12px 24px',
                fontSize: '16px',
                fontWeight: '600',
                cursor: 'pointer',
                transition: 'all 0.3s',
                backdropFilter: 'blur(10px)'
              }}
              onMouseOver={(e) => e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.3)'}
              onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.2)'}
            >
              ← Back to Brands
            </button>
            
            <div style={{ color: 'white' }}>
              <h1 style={{
                fontSize: '36px',
                fontWeight: '800',
                marginBottom: '4px'
              }}>
                {brandName}
              </h1>
              <p style={{
                fontSize: '16px',
                opacity: 0.9
              }}>
                {strategies.length} {strategies.length === 1 ? 'strategy' : 'strategies'}
              </p>
            </div>
          </div>

          <button
            onClick={onCreateNewStrategy}
            style={{
              backgroundColor: 'white',
              color: '#667eea',
              border: 'none',
              borderRadius: '12px',
              padding: '16px 32px',
              fontSize: '18px',
              fontWeight: '700',
              cursor: 'pointer',
              transition: 'all 0.3s',
              boxShadow: '0 4px 12px rgba(0,0,0,0.2)'
            }}
            onMouseOver={(e) => {
              e.currentTarget.style.transform = 'translateY(-2px)';
              e.currentTarget.style.boxShadow = '0 8px 20px rgba(0,0,0,0.3)';
            }}
            onMouseOut={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.2)';
            }}
          >
            + New Strategy
          </button>
        </div>

        {/* Strategies Grid */}
        {strategies.length > 0 ? (
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))',
            gap: '24px'
          }}>
            {strategies.map((strategy) => (
              <div
                key={strategy.id}
                onClick={() => onViewStrategy(strategy.id)}
                style={{
                  backgroundColor: 'white',
                  borderRadius: '16px',
                  padding: '32px',
                  cursor: 'pointer',
                  transition: 'all 0.3s',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                  display: 'flex',
                  flexDirection: 'column'
                }}
                onMouseOver={(e) => {
                  e.currentTarget.style.transform = 'translateY(-8px)';
                  e.currentTarget.style.boxShadow = '0 16px 48px rgba(0,0,0,0.2)';
                }}
                onMouseOut={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.1)';
                }}
              >
                {/* Status Badge */}
                <div style={{
                  display: 'inline-block',
                  alignSelf: 'flex-start',
                  backgroundColor: `${getStatusColor(strategy.status)}20`,
                  color: getStatusColor(strategy.status),
                  padding: '6px 12px',
                  borderRadius: '8px',
                  fontSize: '12px',
                  fontWeight: '600',
                  marginBottom: '16px'
                }}>
                  {getStatusLabel(strategy.status)}
                </div>

                {/* Strategy Name */}
                <h3 style={{
                  fontSize: '22px',
                  fontWeight: '700',
                  color: '#1F2937',
                  marginBottom: '12px',
                  lineHeight: '1.3'
                }}>
                  {strategy.strategy_name}
                </h3>

                {/* Product Description */}
                {strategy.user_input?.product_description && (
                  <p style={{
                    fontSize: '14px',
                    color: '#6B7280',
                    lineHeight: '1.6',
                    marginBottom: '16px',
                    display: '-webkit-box',
                    WebkitLineClamp: 3,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden'
                  }}>
                    {strategy.user_input.product_description}
                  </p>
                )}

                {/* Metadata */}
                <div style={{
                  marginTop: 'auto',
                  paddingTop: '16px',
                  borderTop: '1px solid #E5E7EB'
                }}>
                  <div style={{
                    fontSize: '12px',
                    color: '#9CA3AF',
                    marginBottom: '4px'
                  }}>
                    Created: {new Date(strategy.created_at).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric'
                    })}
                  </div>
                  {strategy.completed_at && (
                    <div style={{
                      fontSize: '12px',
                      color: '#10B981',
                      fontWeight: '500'
                    }}>
                      ✓ Completed: {new Date(strategy.completed_at).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric'
                      })}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div style={{
            textAlign: 'center',
            padding: '80px 20px',
            backgroundColor: 'rgba(255, 255, 255, 0.1)',
            borderRadius: '16px',
            backdropFilter: 'blur(10px)'
          }}>
            <div style={{
              fontSize: '64px',
              marginBottom: '20px',
              opacity: 0.7
            }}>
              📊
            </div>
            <h2 style={{
              fontSize: '28px',
              fontWeight: '700',
              color: 'white',
              marginBottom: '12px'
            }}>
              No strategies yet
            </h2>
            <p style={{
              fontSize: '18px',
              color: 'rgba(255, 255, 255, 0.9)',
              marginBottom: '32px'
            }}>
              Create your first marketing strategy for {brandName}
            </p>
            <button
              onClick={onCreateNewStrategy}
              style={{
                backgroundColor: 'white',
                color: '#667eea',
                border: 'none',
                borderRadius: '12px',
                padding: '16px 32px',
                fontSize: '18px',
                fontWeight: '700',
                cursor: 'pointer',
                transition: 'all 0.3s',
                boxShadow: '0 4px 12px rgba(0,0,0,0.2)'
              }}
            >
              + Create Strategy
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default BrandDashboard;
