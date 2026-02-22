/**
 * Social Media OAuth Authentication Service
 * Week 4: OAuth authentication for social platforms
 */

import { supabase } from '../config/supabase';

export type SocialPlatform = 'instagram' | 'linkedin' | 'twitter' | 'youtube' | 'facebook';

export interface OAuthConfig {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  scopes: string[];
  authUrl: string;
  tokenUrl: string;
}

export interface SocialAccount {
  id?: string;
  brand_id: string;
  platform: SocialPlatform;
  account_name: string;
  account_id: string;
  access_token: string;
  refresh_token?: string;
  token_expires_at?: Date;
  scope: string[];
  profile_data: any;
  is_active: boolean;
  connected_at?: string;
}

export interface OAuthTokenResponse {
  access_token: string;
  refresh_token?: string;
  expires_in?: number;
  scope?: string;
  token_type?: string;
}

class SocialAuthService {
  private configs: Record<SocialPlatform, OAuthConfig>;

  constructor() {
    this.configs = {
      instagram: {
        clientId: import.meta.env.VITE_FACEBOOK_APP_ID || '',
        clientSecret: import.meta.env.VITE_FACEBOOK_APP_SECRET || '',
        redirectUri: import.meta.env.VITE_FACEBOOK_REDIRECT_URI || `${window.location.origin}/oauth/callback/instagram`,
        scopes: ['instagram_basic', 'instagram_content_publish', 'pages_read_engagement'],
        authUrl: 'https://www.facebook.com/v18.0/dialog/oauth',
        tokenUrl: 'https://graph.facebook.com/v18.0/oauth/access_token',
      },
      linkedin: {
        clientId: import.meta.env.VITE_LINKEDIN_CLIENT_ID || '',
        clientSecret: import.meta.env.VITE_LINKEDIN_CLIENT_SECRET || '',
        redirectUri: import.meta.env.VITE_LINKEDIN_REDIRECT_URI || `${window.location.origin}/oauth/callback/linkedin`,
        scopes: ['w_member_social', 'r_basicprofile', 'r_organization_social'],
        authUrl: 'https://www.linkedin.com/oauth/v2/authorization',
        tokenUrl: 'https://www.linkedin.com/oauth/v2/accessToken',
      },
      twitter: {
        clientId: import.meta.env.VITE_TWITTER_CLIENT_ID || '',
        clientSecret: import.meta.env.VITE_TWITTER_CLIENT_SECRET || '',
        redirectUri: import.meta.env.VITE_TWITTER_REDIRECT_URI || `${window.location.origin}/oauth/callback/twitter`,
        scopes: ['tweet.read', 'tweet.write', 'users.read', 'offline.access'],
        authUrl: 'https://twitter.com/i/oauth2/authorize',
        tokenUrl: 'https://api.twitter.com/2/oauth2/token',
      },
      youtube: {
        clientId: import.meta.env.VITE_GOOGLE_CLIENT_ID || '',
        clientSecret: import.meta.env.VITE_GOOGLE_CLIENT_SECRET || '',
        redirectUri: import.meta.env.VITE_GOOGLE_REDIRECT_URI || `${window.location.origin}/oauth/callback/youtube`,
        scopes: [
          'https://www.googleapis.com/auth/youtube.upload',
          'https://www.googleapis.com/auth/youtube',
          'https://www.googleapis.com/auth/youtube.readonly',
        ],
        authUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
        tokenUrl: 'https://oauth2.googleapis.com/token',
      },
      facebook: {
        clientId: import.meta.env.VITE_FACEBOOK_APP_ID || '',
        clientSecret: import.meta.env.VITE_FACEBOOK_APP_SECRET || '',
        redirectUri: import.meta.env.VITE_FACEBOOK_REDIRECT_URI || `${window.location.origin}/oauth/callback/facebook`,
        scopes: ['pages_manage_posts', 'pages_read_engagement', 'pages_show_list'],
        authUrl: 'https://www.facebook.com/v18.0/dialog/oauth',
        tokenUrl: 'https://graph.facebook.com/v18.0/oauth/access_token',
      },
    };
  }

  /**
   * Generate OAuth authorization URL
   */
  getAuthUrl(platform: SocialPlatform, state?: string): string {
    const config = this.configs[platform];
    if (!config.clientId) {
      throw new Error(`${platform} client ID not configured`);
    }

    const params = new URLSearchParams({
      client_id: config.clientId,
      redirect_uri: config.redirectUri,
      response_type: 'code',
      scope: config.scopes.join(' '),
      state: state || this.generateState(),
    });

    // Platform-specific parameters
    if (platform === 'twitter') {
      params.append('code_challenge', 'challenge');
      params.append('code_challenge_method', 'plain');
    }

    return `${config.authUrl}?${params.toString()}`;
  }

  /**
   * Initiate OAuth flow - opens authorization window
   */
  async initiateAuth(platform: SocialPlatform, brandId: string): Promise<void> {
    const state = JSON.stringify({ platform, brandId, timestamp: Date.now() });
    const authUrl = this.getAuthUrl(platform, state);

    // Store state for verification
    sessionStorage.setItem('oauth_state', state);

    // Open OAuth window
    const width = 600;
    const height = 700;
    const left = window.screen.width / 2 - width / 2;
    const top = window.screen.height / 2 - height / 2;

    window.open(
      authUrl,
      'oauth_window',
      `width=${width},height=${height},left=${left},top=${top},toolbar=no,menubar=no`
    );
  }

  /**
   * Handle OAuth callback with authorization code
   */
  async handleCallback(
    code: string,
    state: string,
    platform: SocialPlatform
  ): Promise<SocialAccount> {
    console.log(`🔐 Handling OAuth callback for ${platform}`);

    // Verify state
    const storedState = sessionStorage.getItem('oauth_state');
    if (!storedState || storedState !== state) {
      throw new Error('Invalid OAuth state - possible CSRF attack');
    }

    const stateData = JSON.parse(state);
    const brandId = stateData.brandId;

    // Exchange code for tokens via backend
    const tokenData = await this.exchangeCodeForToken(platform, code);

    // Fetch profile data
    const profileData = await this.fetchProfileData(platform, tokenData.access_token);

    // Calculate token expiration
    const expiresAt = tokenData.expires_in
      ? new Date(Date.now() + tokenData.expires_in * 1000)
      : undefined;

    // Create social account record
    const account: SocialAccount = {
      brand_id: brandId,
      platform,
      account_name: profileData.name || profileData.username || 'Unknown',
      account_id: profileData.id,
      access_token: tokenData.access_token,
      refresh_token: tokenData.refresh_token,
      token_expires_at: expiresAt,
      scope: tokenData.scope?.split(' ') || this.configs[platform].scopes,
      profile_data: profileData,
      is_active: true,
    };

    // Save to database
    const savedAccount = await this.saveAccount(account);

    // Clear state
    sessionStorage.removeItem('oauth_state');

    console.log(`✅ Successfully connected ${platform} account:`, profileData.name);
    return savedAccount;
  }

  /**
   * Exchange authorization code for access token (via backend)
   */
  private async exchangeCodeForToken(
    platform: SocialPlatform,
    code: string
  ): Promise<OAuthTokenResponse> {
    try {
      const response = await fetch('/api/oauth/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ platform, code }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to exchange code for token');
      }

      return await response.json();
    } catch (error) {
      console.error(`❌ Token exchange failed for ${platform}:`, error);
      throw error;
    }
  }

  /**
   * Fetch user profile data from platform
   */
  private async fetchProfileData(platform: SocialPlatform, accessToken: string): Promise<any> {
    const endpoints: Record<SocialPlatform, string> = {
      instagram: 'https://graph.instagram.com/me?fields=id,username,account_type,media_count',
      linkedin: 'https://api.linkedin.com/v2/me',
      twitter: 'https://api.twitter.com/2/users/me',
      youtube: 'https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics&mine=true',
      facebook: 'https://graph.facebook.com/me?fields=id,name,email',
    };

    try {
      const response = await fetch(endpoints[platform], {
        headers: { Authorization: `Bearer ${accessToken}` },
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch profile data: ${response.statusText}`);
      }

      const data = await response.json();

      // Normalize data structure across platforms
      return this.normalizeProfileData(platform, data);
    } catch (error) {
      console.error(`❌ Failed to fetch ${platform} profile:`, error);
      throw error;
    }
  }

  /**
   * Normalize profile data structure across platforms
   */
  private normalizeProfileData(platform: SocialPlatform, data: any): any {
    switch (platform) {
      case 'instagram':
        return {
          id: data.id,
          username: data.username,
          name: data.username,
          account_type: data.account_type,
          media_count: data.media_count,
        };

      case 'linkedin':
        return {
          id: data.id,
          name: `${data.localizedFirstName} ${data.localizedLastName}`,
          firstName: data.localizedFirstName,
          lastName: data.localizedLastName,
        };

      case 'twitter':
        return {
          id: data.data?.id,
          username: data.data?.username,
          name: data.data?.name,
        };

      case 'youtube':
        const channel = data.items?.[0];
        return {
          id: channel?.id,
          name: channel?.snippet?.title,
          thumbnail: channel?.snippet?.thumbnails?.default?.url,
          subscriberCount: channel?.statistics?.subscriberCount,
          videoCount: channel?.statistics?.videoCount,
        };

      case 'facebook':
        return {
          id: data.id,
          name: data.name,
          email: data.email,
        };

      default:
        return data;
    }
  }

  /**
   * Save social account to database
   */
  private async saveAccount(account: SocialAccount): Promise<SocialAccount> {
    try {
      // First, deactivate any existing accounts for this platform/brand
      const { error: updateError } = await supabase
        .from('social_accounts')
        .update({ is_active: false })
        .eq('brand_id', account.brand_id)
        .eq('platform', account.platform)
        .eq('is_active', true);

      if (updateError) {
        console.warn('⚠️ Error deactivating old accounts:', updateError);
      }

      // Insert new account
      const { data, error } = await supabase
        .from('social_accounts')
        .insert([account])
        .select()
        .single();

      if (error) {
        throw error;
      }

      return data;
    } catch (error) {
      console.error('❌ Error saving social account:', error);
      throw error;
    }
  }

  /**
   * Refresh expired access token
   */
  async refreshToken(accountId: string): Promise<void> {
    try {
      // Get account details
      const { data: account, error: fetchError } = await supabase
        .from('social_accounts')
        .select('*')
        .eq('id', accountId)
        .single();

      if (fetchError || !account) {
        throw new Error('Account not found');
      }

      if (!account.refresh_token) {
        throw new Error('No refresh token available - re-authentication required');
      }

      // Call backend to refresh token
      const response = await fetch('/api/oauth/refresh', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          platform: account.platform,
          refresh_token: account.refresh_token,
        }),
      });

      if (!response.ok) {
        throw new Error('Token refresh failed');
      }

      const tokenData: OAuthTokenResponse = await response.json();

      // Update account with new tokens
      const expiresAt = tokenData.expires_in
        ? new Date(Date.now() + tokenData.expires_in * 1000)
        : undefined;

      const { error: updateError } = await supabase
        .from('social_accounts')
        .update({
          access_token: tokenData.access_token,
          refresh_token: tokenData.refresh_token || account.refresh_token,
          token_expires_at: expiresAt?.toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq('id', accountId);

      if (updateError) {
        throw updateError;
      }

      console.log(`✅ Token refreshed for ${account.platform} account`);
    } catch (error) {
      console.error('❌ Token refresh error:', error);
      throw error;
    }
  }

  /**
   * Revoke access and disconnect account
   */
  async revokeAccess(accountId: string): Promise<void> {
    try {
      // Get account details
      const { data: account, error: fetchError } = await supabase
        .from('social_accounts')
        .select('*')
        .eq('id', accountId)
        .single();

      if (fetchError || !account) {
        throw new Error('Account not found');
      }

      // Call platform API to revoke token (optional, platform-specific)
      try {
        await this.revokeTokenOnPlatform(account.platform, account.access_token);
      } catch (error) {
        console.warn('⚠️ Failed to revoke token on platform:', error);
      }

      // Delete account from database
      const { error: deleteError } = await supabase
        .from('social_accounts')
        .delete()
        .eq('id', accountId);

      if (deleteError) {
        throw deleteError;
      }

      console.log(`✅ Disconnected ${account.platform} account`);
    } catch (error) {
      console.error('❌ Error revoking access:', error);
      throw error;
    }
  }

  /**
   * Revoke token on platform (platform-specific)
   */
  private async revokeTokenOnPlatform(platform: SocialPlatform, accessToken: string): Promise<void> {
    const revokeUrls: Partial<Record<SocialPlatform, string>> = {
      facebook: 'https://graph.facebook.com/me/permissions',
      instagram: 'https://graph.facebook.com/me/permissions',
      linkedin: 'https://www.linkedin.com/oauth/v2/revoke',
      twitter: 'https://api.twitter.com/2/oauth2/revoke',
    };

    const url = revokeUrls[platform];
    if (!url) return;

    await fetch(url, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${accessToken}` },
    });
  }

  /**
   * Get all connected accounts for a brand
   */
  async getAccounts(brandId: string): Promise<SocialAccount[]> {
    const { data, error } = await supabase
      .from('social_accounts')
      .select('*')
      .eq('brand_id', brandId)
      .eq('is_active', true)
      .order('connected_at', { ascending: false });

    if (error) {
      throw error;
    }

    return data || [];
  }

  /**
   * Get account by platform
   */
  async getAccountByPlatform(
    brandId: string,
    platform: SocialPlatform
  ): Promise<SocialAccount | null> {
    const { data, error } = await supabase
      .from('social_accounts')
      .select('*')
      .eq('brand_id', brandId)
      .eq('platform', platform)
      .eq('is_active', true)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null; // No rows found
      throw error;
    }

    return data;
  }

  /**
   * Check if token needs refresh
   */
  needsRefresh(account: SocialAccount): boolean {
    if (!account.token_expires_at) return false;

    const expiresAt = new Date(account.token_expires_at);
    const now = new Date();
    const timeUntilExpiry = expiresAt.getTime() - now.getTime();
    const fiveMinutes = 5 * 60 * 1000;

    return timeUntilExpiry < fiveMinutes;
  }

  /**
   * Get valid access token (refresh if needed)
   */
  async getValidToken(accountId: string): Promise<string> {
    const { data: account, error } = await supabase
      .from('social_accounts')
      .select('*')
      .eq('id', accountId)
      .single();

    if (error || !account) {
      throw new Error('Account not found');
    }

    if (this.needsRefresh(account)) {
      await this.refreshToken(accountId);

      // Fetch updated account
      const { data: updated } = await supabase
        .from('social_accounts')
        .select('access_token')
        .eq('id', accountId)
        .single();

      return updated?.access_token || account.access_token;
    }

    return account.access_token;
  }

  /**
   * Generate random state for OAuth security
   */
  private generateState(): string {
    const array = new Uint8Array(32);
    crypto.getRandomValues(array);
    return Array.from(array, (byte) => byte.toString(16).padStart(2, '0')).join('');
  }

  /**
   * Test account connection
   */
  async testConnection(accountId: string): Promise<boolean> {
    try {
      const token = await this.getValidToken(accountId);
      const { data: account } = await supabase
        .from('social_accounts')
        .select('platform')
        .eq('id', accountId)
        .single();

      if (!account) return false;

      // Try to fetch profile to test connection
      await this.fetchProfileData(account.platform, token);
      return true;
    } catch (error) {
      console.error('❌ Connection test failed:', error);
      return false;
    }
  }
}

export const socialAuthService = new SocialAuthService();
