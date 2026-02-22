/**
 * Social Accounts Manager Component
 * Week 4: Manage connected social media accounts
 */

import React, { useState, useEffect } from 'react';
import { socialAuthService, SocialPlatform, SocialAccount } from '../services/socialAuth';
import { errorLogger } from '../services/errorLogger';

interface SocialAccountsManagerProps {
  brandId: string;
}

const PLATFORM_CONFIG: Record<
  SocialPlatform,
  { name: string; icon: string; color: string; description: string }
> = {
  instagram: {
    name: 'Instagram',
    icon: '📷',
    color: '#E1306C',
    description: 'Connect your Instagram Business account',
  },
  linkedin: {
    name: 'LinkedIn',
    icon: '💼',
    color: '#0077B5',
    description: 'Connect your LinkedIn profile or company page',
  },
  twitter: {
    name: 'Twitter',
    icon: '🐦',
    color: '#1DA1F2',
    description: 'Connect your Twitter/X account',
  },
  youtube: {
    name: 'YouTube',
    icon: '📺',
    color: '#FF0000',
    description: 'Connect your YouTube channel',
  },
  facebook: {
    name: 'Facebook',
    icon: '👥',
    color: '#1877F2',
    description: 'Connect your Facebook page',
  },
};

export const SocialAccountsManager: React.FC<SocialAccountsManagerProps> = ({ brandId }) => {
  const [accounts, setAccounts] = useState<SocialAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [connecting, setConnecting] = useState<SocialPlatform | null>(null);
  const [testingConnection, setTestingConnection] = useState<string | null>(null);

  useEffect(() => {
    loadAccounts();

    // Listen for OAuth callback messages
    window.addEventListener('message', handleOAuthCallback);
    return () => window.removeEventListener('message', handleOAuthCallback);
  }, [brandId]);

  const loadAccounts = async () => {
    try {
      setLoading(true);
      const data = await socialAuthService.getAccounts(brandId);
      setAccounts(data);
    } catch (error: any) {
      console.error('❌ Failed to load accounts:', error);
      await errorLogger.logApiError('SocialAccountsManager', 'loadAccounts', error.message, error);
    } finally {
      setLoading(false);
    }
  };

  const handleConnect = async (platform: SocialPlatform) => {
    try {
      setConnecting(platform);
      await socialAuthService.initiateAuth(platform, brandId);
    } catch (error: any) {
      console.error(`❌ Failed to connect ${platform}:`, error);
      await errorLogger.logOAuthError(platform, `Failed to initiate OAuth: ${error.message}`, error, brandId);
      alert(`Failed to connect ${platform}. Please try again.`);
      setConnecting(null);
    }
  };

  const handleOAuthCallback = async (event: MessageEvent) => {
    if (event.data.type === 'oauth_success') {
      const { platform, code, state } = event.data;

      try {
        await socialAuthService.handleCallback(code, state, platform);
        await loadAccounts();
        alert(`✅ Successfully connected ${platform}!`);
      } catch (error: any) {
        console.error('❌ OAuth callback error:', error);
        alert(`Failed to complete connection: ${error.message}`);
      } finally {
        setConnecting(null);
      }
    }
  };

  const handleDisconnect = async (accountId: string, platform: SocialPlatform) => {
    if (!confirm(`Are you sure you want to disconnect ${PLATFORM_CONFIG[platform].name}?`)) {
      return;
    }

    try {
      await socialAuthService.revokeAccess(accountId);
      await loadAccounts();
    } catch (error: any) {
      console.error('❌ Failed to disconnect:', error);
      alert('Failed to disconnect account. Please try again.');
    }
  };

  const handleTestConnection = async (accountId: string, platform: SocialPlatform) => {
    try {
      setTestingConnection(accountId);
      const isValid = await socialAuthService.testConnection(accountId);

      if (isValid) {
        alert(`✅ ${PLATFORM_CONFIG[platform].name} connection is working!`);
      } else {
        alert(`❌ ${PLATFORM_CONFIG[platform].name} connection failed. Please reconnect.`);
      }
    } catch (error: any) {
      console.error('❌ Connection test failed:', error);
      alert('Connection test failed. Please try reconnecting.');
    } finally {
      setTestingConnection(null);
    }
  };

  const getAccountStatus = (account: SocialAccount) => {
    if (!account.is_active) return { text: 'Inactive', color: 'gray' };

    if (account.token_expires_at) {
      const expiresAt = new Date(account.token_expires_at);
      const now = new Date();
      const hoursUntilExpiry = (expiresAt.getTime() - now.getTime()) / (1000 * 60 * 60);

      if (hoursUntilExpiry < 0) return { text: 'Expired', color: 'red' };
      if (hoursUntilExpiry < 24) return { text: 'Expiring Soon', color: 'orange' };
    }

    return { text: 'Active', color: 'green' };
  };

  const connectedPlatforms = new Set(accounts.map(a => a.platform));
  const availablePlatforms = Object.entries(PLATFORM_CONFIG).filter(
    ([platform]) => !connectedPlatforms.has(platform as SocialPlatform)
  );

  if (loading) {
    return (
      <div style={{ padding: '20px', textAlign: 'center' }}>
        <div>Loading social accounts...</div>
      </div>
    );
  }

  return (
    <div style={{ padding: '20px', maxWidth: '1200px', margin: '0 auto' }}>
      <div style={{ marginBottom: '30px' }}>
        <h2 style={{ fontSize: '24px', fontWeight: 'bold', marginBottom: '10px' }}>
          Connected Social Accounts
        </h2>
        <p style={{ color: '#666' }}>
          Manage your social media connections for auto-publishing
        </p>
      </div>

      {/* Connected Accounts */}
      {accounts.length > 0 && (
        <div style={{ marginBottom: '40px' }}>
          <h3 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '15px' }}>
            Connected Accounts
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: '15px' }}>
            {accounts.map((account) => {
              const config = PLATFORM_CONFIG[account.platform];
              const status = getAccountStatus(account);

              return (
                <div
                  key={account.id}
                  style={{
                    border: '1px solid #e0e0e0',
                    borderRadius: '8px',
                    padding: '20px',
                    backgroundColor: 'white',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1 }}>
                      <div style={{ fontSize: '32px' }}>{config.icon}</div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: '600', fontSize: '16px' }}>{config.name}</div>
                        <div style={{ fontSize: '14px', color: '#666' }}>
                          {account.account_name}
                        </div>
                        <div style={{
                          fontSize: '12px',
                          marginTop: '4px',
                          color: status.color === 'green' ? '#10b981' : status.color === 'orange' ? '#f59e0b' : '#ef4444'
                        }}>
                          {status.text}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div style={{ marginTop: '15px', display: 'flex', gap: '10px' }}>
                    <button
                      onClick={() => handleTestConnection(account.id!, account.platform)}
                      disabled={testingConnection === account.id}
                      style={{
                        padding: '8px 16px',
                        fontSize: '14px',
                        borderRadius: '6px',
                        border: '1px solid #d1d5db',
                        backgroundColor: 'white',
                        cursor: 'pointer',
                        flex: 1,
                      }}
                    >
                      {testingConnection === account.id ? 'Testing...' : 'Test Connection'}
                    </button>
                    <button
                      onClick={() => handleDisconnect(account.id!, account.platform)}
                      style={{
                        padding: '8px 16px',
                        fontSize: '14px',
                        borderRadius: '6px',
                        border: '1px solid #ef4444',
                        backgroundColor: 'white',
                        color: '#ef4444',
                        cursor: 'pointer',
                      }}
                    >
                      Disconnect
                    </button>
                  </div>

                  {account.profile_data && (
                    <div style={{
                      marginTop: '15px',
                      paddingTop: '15px',
                      borderTop: '1px solid #e0e0e0',
                      fontSize: '12px',
                      color: '#666'
                    }}>
                      <div>Connected: {account.connected_at ? new Date(account.connected_at).toLocaleDateString() : 'Unknown'}</div>
                      {account.profile_data.follower_count && (
                        <div>Followers: {account.profile_data.follower_count?.toLocaleString()}</div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Available Platforms */}
      {availablePlatforms.length > 0 && (
        <div>
          <h3 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '15px' }}>
            Connect New Account
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: '15px' }}>
            {availablePlatforms.map(([platform, config]) => (
              <div
                key={platform}
                style={{
                  border: '1px solid #e0e0e0',
                  borderRadius: '8px',
                  padding: '20px',
                  backgroundColor: 'white',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '15px' }}>
                  <div style={{ fontSize: '32px' }}>{config.icon}</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: '600', fontSize: '16px' }}>{config.name}</div>
                    <div style={{ fontSize: '14px', color: '#666' }}>
                      {config.description}
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => handleConnect(platform as SocialPlatform)}
                  disabled={connecting === platform}
                  style={{
                    width: '100%',
                    padding: '10px 20px',
                    fontSize: '14px',
                    fontWeight: '600',
                    borderRadius: '6px',
                    border: 'none',
                    backgroundColor: config.color,
                    color: 'white',
                    cursor: connecting === platform ? 'not-allowed' : 'pointer',
                    opacity: connecting === platform ? 0.6 : 1,
                  }}
                >
                  {connecting === platform ? 'Connecting...' : `Connect ${config.name}`}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {accounts.length === 0 && (
        <div style={{
          textAlign: 'center',
          padding: '40px',
          backgroundColor: '#f9fafb',
          borderRadius: '8px',
          marginBottom: '30px'
        }}>
          <div style={{ fontSize: '48px', marginBottom: '10px' }}>🔌</div>
          <h3 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '8px' }}>
            No social accounts connected
          </h3>
          <p style={{ color: '#666', fontSize: '14px' }}>
            Connect your social media accounts to enable auto-publishing
          </p>
        </div>
      )}
    </div>
  );
};

export default SocialAccountsManager;
