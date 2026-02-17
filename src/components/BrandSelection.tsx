import React, { useEffect, useState } from 'react';
import { authDb } from '../services/authDatabase';
import { useAuth } from '../hooks/useAuth';

interface Brand {
  id: string;
  brand_name: string;
  brand_slug: string;
  industry?: string;
  description?: string;
  logo_url?: string;
  created_at: string;
}

interface BrandWithStats extends Brand {
  strategy_count: number;
  latest_strategy?: string;
}

interface BrandSelectionProps {
  onSelectBrand: (brandId: string, brandName: string) => void;
  onCreateNew: () => void;
}

export const BrandSelection: React.FC<BrandSelectionProps> = ({
  onSelectBrand,
  onCreateNew
}) => {
  const [brands, setBrands] = useState<BrandWithStats[]>([]);
  const [loading, setLoading] = useState(true);
  const { signOut, user } = useAuth();

  useEffect(() => {
    loadBrands();
  }, []);

  const loadBrands = async () => {
    setLoading(true);

    try {
      // Load only brands owned by the authenticated user
      const brandsData = await authDb.brands.getAll();

      // Load strategy counts for each brand (also scoped to user)
      const brandsWithStats = await Promise.all(
        brandsData.map(async (brand) => {
          try {
            const strategies = await authDb.strategies.getAll(brand.id);
            return {
              ...brand,
              strategy_count: strategies.length,
              latest_strategy: strategies[0]?.strategy_name
            };
          } catch {
            return {
              ...brand,
              strategy_count: 0,
              latest_strategy: undefined
            };
          }
        })
      );

      setBrands(brandsWithStats);
    } catch (error) {
      console.error('Failed to load brands:', error);
    } finally {
      setLoading(false);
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
            Loading your brands...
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
          justifyContent: 'flex-end',
          alignItems: 'center',
          marginBottom: '20px',
          gap: '12px'
        }}>
          {user?.email && (
            <span style={{
              color: 'rgba(255, 255, 255, 0.85)',
              fontSize: '14px'
            }}>
              {user.email}
            </span>
          )}
          <button
            onClick={signOut}
            style={{
              padding: '8px 20px',
              borderRadius: '8px',
              border: '2px solid rgba(255, 255, 255, 0.5)',
              background: 'rgba(255, 255, 255, 0.1)',
              color: 'white',
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: '600',
              backdropFilter: 'blur(10px)',
              transition: 'all 0.2s'
            }}
          >
            Sign Out
          </button>
        </div>
        <div style={{
          textAlign: 'center',
          marginBottom: '60px',
          color: 'white'
        }}>
          <h1 style={{
            fontSize: '48px',
            fontWeight: '800',
            marginBottom: '16px',
            textShadow: '0 4px 12px rgba(0,0,0,0.2)'
          }}>
            MarketMind Pro
          </h1>
          <p style={{
            fontSize: '20px',
            opacity: 0.95
          }}>
            Select a brand to view strategies or create a new one
          </p>
        </div>

        {/* Brands Grid */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
          gap: '24px',
          marginBottom: '24px'
        }}>
          {/* Add New Brand Card */}
          <div
            onClick={onCreateNew}
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.15)',
              border: '3px dashed rgba(255, 255, 255, 0.5)',
              borderRadius: '16px',
              padding: '40px',
              cursor: 'pointer',
              transition: 'all 0.3s',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              minHeight: '280px',
              backdropFilter: 'blur(10px)'
            }}
            onMouseOver={(e) => {
              e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.25)';
              e.currentTarget.style.transform = 'translateY(-4px)';
              e.currentTarget.style.boxShadow = '0 12px 40px rgba(0,0,0,0.3)';
            }}
            onMouseOut={(e) => {
              e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.15)';
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = 'none';
            }}
          >
            <div style={{
              fontSize: '72px',
              marginBottom: '20px',
              opacity: 0.9
            }}>
              ➕
            </div>
            <div style={{
              fontSize: '24px',
              fontWeight: '700',
              color: 'white',
              marginBottom: '8px'
            }}>
              Create New Brand
            </div>
            <div style={{
              fontSize: '14px',
              color: 'rgba(255, 255, 255, 0.8)',
              textAlign: 'center'
            }}>
              Start a new marketing strategy
            </div>
          </div>

          {/* Existing Brands */}
          {brands.map((brand) => (
            <div
              key={brand.id}
              onClick={() => onSelectBrand(brand.id, brand.brand_name)}
              style={{
                backgroundColor: 'white',
                borderRadius: '16px',
                padding: '32px',
                cursor: 'pointer',
                transition: 'all 0.3s',
                boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                display: 'flex',
                flexDirection: 'column',
                minHeight: '280px'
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
              {/* Brand Icon/Logo */}
              <div style={{
                width: '80px',
                height: '80px',
                borderRadius: '16px',
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '36px',
                marginBottom: '20px',
                boxShadow: '0 4px 12px rgba(102, 126, 234, 0.4)'
              }}>
                {brand.logo_url ? (
                  <img src={brand.logo_url} alt={brand.brand_name} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '16px' }} />
                ) : (
                  <span style={{ color: 'white' }}>
                    {brand.brand_name.charAt(0).toUpperCase()}
                  </span>
                )}
              </div>

              {/* Brand Info */}
              <div style={{ flex: 1 }}>
                <h3 style={{
                  fontSize: '22px',
                  fontWeight: '700',
                  color: '#1F2937',
                  marginBottom: '8px',
                  lineHeight: '1.3'
                }}>
                  {brand.brand_name}
                </h3>

                {brand.industry && (
                  <div style={{
                    fontSize: '13px',
                    color: '#6B7280',
                    marginBottom: '12px',
                    fontWeight: '500'
                  }}>
                    {brand.industry}
                  </div>
                )}

                {brand.description && (
                  <p style={{
                    fontSize: '14px',
                    color: '#6B7280',
                    lineHeight: '1.5',
                    marginBottom: '16px',
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden'
                  }}>
                    {brand.description}
                  </p>
                )}
              </div>

              {/* Stats */}
              <div style={{
                display: 'flex',
                gap: '16px',
                paddingTop: '16px',
                borderTop: '1px solid #E5E7EB'
              }}>
                <div>
                  <div style={{
                    fontSize: '24px',
                    fontWeight: '700',
                    color: '#667eea'
                  }}>
                    {brand.strategy_count}
                  </div>
                  <div style={{
                    fontSize: '12px',
                    color: '#6B7280',
                    fontWeight: '500'
                  }}>
                    {brand.strategy_count === 1 ? 'Strategy' : 'Strategies'}
                  </div>
                </div>
                
                {brand.latest_strategy && (
                  <div style={{ flex: 1 }}>
                    <div style={{
                      fontSize: '11px',
                      color: '#9CA3AF',
                      marginBottom: '4px'
                    }}>
                      Latest:
                    </div>
                    <div style={{
                      fontSize: '12px',
                      color: '#4B5563',
                      fontWeight: '500',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap'
                    }}>
                      {brand.latest_strategy}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Empty State */}
        {brands.length === 0 && (
          <div style={{
            textAlign: 'center',
            padding: '60px 20px',
            color: 'white'
          }}>
            <div style={{ fontSize: '64px', marginBottom: '20px', opacity: 0.7 }}>
              🎯
            </div>
            <h2 style={{ fontSize: '28px', fontWeight: '700', marginBottom: '12px' }}>
              No brands yet
            </h2>
            <p style={{ fontSize: '18px', opacity: 0.9, marginBottom: '32px' }}>
              Click "Create New Brand" to get started with your first marketing strategy
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
