/**
 * Social Media Analytics Service
 * Week 4: Engagement tracking and performance monitoring
 */

import { supabase } from '../config/supabase';
import { socialAuthService, SocialPlatform } from './socialAuth';
import { errorLogger } from './errorLogger';

export interface EngagementMetrics {
  id?: string;
  content_id: string;
  social_account_id: string;
  impressions: number;
  reach: number;
  likes: number;
  comments: number;
  shares: number;
  saves: number;
  clicks: number;
  video_views?: number;
  video_watch_time?: number;
  platform_metrics?: any;
  fetched_at: Date;
}

export interface PlatformMetrics {
  platform: SocialPlatform;
  total_posts: number;
  total_impressions: number;
  total_engagement: number;
  engagement_rate: number;
  follower_count?: number;
  follower_growth?: number;
}

export interface AggregatedMetrics {
  total_impressions: number;
  total_reach: number;
  total_likes: number;
  total_comments: number;
  total_shares: number;
  total_clicks: number;
  engagement_rate: number;
  ctr: number;
  by_platform: Record<string, PlatformMetrics>;
}

class SocialAnalytics {
  /**
   * Fetch engagement metrics for a specific post
   */
  async fetchPostMetrics(
    contentId: string,
    socialAccountId: string
  ): Promise<EngagementMetrics | null> {
    try {
      // Get account and content details
      const { data: account } = await supabase
        .from('social_accounts')
        .select('*')
        .eq('id', socialAccountId)
        .single();

      if (!account) {
        throw new Error('Social account not found');
      }

      const { data: content } = await supabase
        .from('generated_content')
        .select('published_post_id')
        .eq('id', contentId)
        .single();

      if (!content?.published_post_id) {
        throw new Error('Content not published yet');
      }

      // Get valid access token
      const accessToken = await socialAuthService.getValidToken(socialAccountId);

      // Fetch metrics from platform
      let metrics: EngagementMetrics | null = null;

      switch (account.platform) {
        case 'instagram':
          metrics = await this.fetchInstagramMetrics(
            content.published_post_id,
            accessToken,
            contentId,
            socialAccountId
          );
          break;
        case 'linkedin':
          metrics = await this.fetchLinkedInMetrics(
            content.published_post_id,
            accessToken,
            contentId,
            socialAccountId
          );
          break;
        case 'twitter':
          metrics = await this.fetchTwitterMetrics(
            content.published_post_id,
            accessToken,
            contentId,
            socialAccountId
          );
          break;
        case 'youtube':
          metrics = await this.fetchYouTubeMetrics(
            content.published_post_id,
            accessToken,
            contentId,
            socialAccountId
          );
          break;
        case 'facebook':
          metrics = await this.fetchFacebookMetrics(
            content.published_post_id,
            accessToken,
            contentId,
            socialAccountId
          );
          break;
        default:
          throw new Error(`Unsupported platform: ${account.platform}`);
      }

      // Save metrics to database
      if (metrics) {
        await this.saveMetrics(metrics);
      }

      console.log(`📊 Fetched metrics for ${account.platform} post ${content.published_post_id}`);
      return metrics;
    } catch (error: any) {
      console.error('❌ Failed to fetch post metrics:', error);
      await errorLogger.logApiError(
        'SocialAnalytics',
        'fetchPostMetrics',
        error.message,
        error
      );
      return null;
    }
  }

  /**
   * Fetch Instagram post metrics
   */
  private async fetchInstagramMetrics(
    postId: string,
    accessToken: string,
    contentId: string,
    accountId: string
  ): Promise<EngagementMetrics> {
    const fields = 'impressions,reach,engagement,saved,video_views,like_count,comments_count';
    const url = `https://graph.instagram.com/${postId}/insights?metric=${fields}&access_token=${accessToken}`;

    const response = await fetch(url);
    if (!response.ok) {
      throw new Error('Failed to fetch Instagram metrics');
    }

    const data = await response.json();
    const insights = data.data || [];

    const metrics: EngagementMetrics = {
      content_id: contentId,
      social_account_id: accountId,
      impressions: this.findMetricValue(insights, 'impressions'),
      reach: this.findMetricValue(insights, 'reach'),
      likes: this.findMetricValue(insights, 'like_count'),
      comments: this.findMetricValue(insights, 'comments_count'),
      shares: 0, // Instagram doesn't provide shares directly
      saves: this.findMetricValue(insights, 'saved'),
      clicks: this.findMetricValue(insights, 'engagement'),
      video_views: this.findMetricValue(insights, 'video_views'),
      platform_metrics: data,
      fetched_at: new Date(),
    };

    return metrics;
  }

  /**
   * Fetch LinkedIn post metrics
   */
  private async fetchLinkedInMetrics(
    postId: string,
    accessToken: string,
    contentId: string,
    accountId: string
  ): Promise<EngagementMetrics> {
    const url = `https://api.linkedin.com/v2/organizationalEntityShareStatistics?q=organizationalEntity&organizationalEntity=${postId}`;

    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'X-Restli-Protocol-Version': '2.0.0',
      },
    });

    if (!response.ok) {
      throw new Error('Failed to fetch LinkedIn metrics');
    }

    const data = await response.json();
    const stats = data.elements?.[0];

    const metrics: EngagementMetrics = {
      content_id: contentId,
      social_account_id: accountId,
      impressions: stats?.totalShareStatistics?.impressionCount || 0,
      reach: stats?.totalShareStatistics?.uniqueImpressionsCount || 0,
      likes: stats?.totalShareStatistics?.likeCount || 0,
      comments: stats?.totalShareStatistics?.commentCount || 0,
      shares: stats?.totalShareStatistics?.shareCount || 0,
      saves: 0,
      clicks: stats?.totalShareStatistics?.clickCount || 0,
      platform_metrics: data,
      fetched_at: new Date(),
    };

    return metrics;
  }

  /**
   * Fetch Twitter post metrics
   */
  private async fetchTwitterMetrics(
    tweetId: string,
    accessToken: string,
    contentId: string,
    accountId: string
  ): Promise<EngagementMetrics> {
    const url = `https://api.twitter.com/2/tweets/${tweetId}?tweet.fields=public_metrics`;

    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!response.ok) {
      throw new Error('Failed to fetch Twitter metrics');
    }

    const data = await response.json();
    const publicMetrics = data.data?.public_metrics || {};

    const metrics: EngagementMetrics = {
      content_id: contentId,
      social_account_id: accountId,
      impressions: publicMetrics.impression_count || 0,
      reach: publicMetrics.impression_count || 0, // Twitter uses impressions as reach
      likes: publicMetrics.like_count || 0,
      comments: publicMetrics.reply_count || 0,
      shares: publicMetrics.retweet_count || 0,
      saves: publicMetrics.bookmark_count || 0,
      clicks: publicMetrics.url_link_clicks || 0,
      platform_metrics: data,
      fetched_at: new Date(),
    };

    return metrics;
  }

  /**
   * Fetch YouTube video metrics
   */
  private async fetchYouTubeMetrics(
    videoId: string,
    accessToken: string,
    contentId: string,
    accountId: string
  ): Promise<EngagementMetrics> {
    const url = `https://www.googleapis.com/youtube/v3/videos?part=statistics&id=${videoId}`;

    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!response.ok) {
      throw new Error('Failed to fetch YouTube metrics');
    }

    const data = await response.json();
    const stats = data.items?.[0]?.statistics || {};

    const metrics: EngagementMetrics = {
      content_id: contentId,
      social_account_id: accountId,
      impressions: parseInt(stats.viewCount || '0'),
      reach: parseInt(stats.viewCount || '0'),
      likes: parseInt(stats.likeCount || '0'),
      comments: parseInt(stats.commentCount || '0'),
      shares: 0, // YouTube doesn't provide shares directly
      saves: parseInt(stats.favoriteCount || '0'),
      clicks: 0,
      video_views: parseInt(stats.viewCount || '0'),
      platform_metrics: data,
      fetched_at: new Date(),
    };

    return metrics;
  }

  /**
   * Fetch Facebook post metrics
   */
  private async fetchFacebookMetrics(
    postId: string,
    accessToken: string,
    contentId: string,
    accountId: string
  ): Promise<EngagementMetrics> {
    const url = `https://graph.facebook.com/v18.0/${postId}/insights?metric=post_impressions,post_engaged_users,post_clicks&access_token=${accessToken}`;

    const response = await fetch(url);
    if (!response.ok) {
      throw new Error('Failed to fetch Facebook metrics');
    }

    const data = await response.json();
    const insights = data.data || [];

    // Also fetch basic engagement
    const engagementUrl = `https://graph.facebook.com/v18.0/${postId}?fields=likes.summary(true),comments.summary(true),shares&access_token=${accessToken}`;
    const engagementResponse = await fetch(engagementUrl);
    const engagementData = await engagementResponse.json();

    const metrics: EngagementMetrics = {
      content_id: contentId,
      social_account_id: accountId,
      impressions: this.findMetricValue(insights, 'post_impressions'),
      reach: this.findMetricValue(insights, 'post_engaged_users'),
      likes: engagementData.likes?.summary?.total_count || 0,
      comments: engagementData.comments?.summary?.total_count || 0,
      shares: engagementData.shares?.count || 0,
      saves: 0,
      clicks: this.findMetricValue(insights, 'post_clicks'),
      platform_metrics: { insights: data, engagement: engagementData },
      fetched_at: new Date(),
    };

    return metrics;
  }

  /**
   * Save or update metrics in database
   */
  private async saveMetrics(metrics: EngagementMetrics): Promise<void> {
    const { error } = await supabase.from('engagement_metrics').upsert([metrics], {
      onConflict: 'content_id,social_account_id',
    });

    if (error) {
      console.error('❌ Failed to save metrics:', error);
      throw error;
    }
  }

  /**
   * Get metrics for content
   */
  async getMetrics(contentId: string): Promise<EngagementMetrics[]> {
    const { data, error } = await supabase
      .from('engagement_metrics')
      .select('*')
      .eq('content_id', contentId)
      .order('fetched_at', { ascending: false });

    if (error) {
      console.error('❌ Failed to fetch metrics:', error);
      return [];
    }

    return data || [];
  }

  /**
   * Get aggregated metrics for a brand
   */
  async getAggregatedMetrics(brandId: string): Promise<AggregatedMetrics> {
    // Get all content for this brand
    const { data: content } = await supabase
      .from('generated_content')
      .select('id, channel, social_account_id')
      .eq('brand_id', brandId)
      .eq('status', 'published');

    if (!content || content.length === 0) {
      return this.getEmptyMetrics();
    }

    const contentIds = content.map((c) => c.id);

    // Get all metrics for this content
    const { data: metrics } = await supabase
      .from('engagement_metrics')
      .select('*, social_accounts(platform)')
      .in('content_id', contentIds);

    if (!metrics || metrics.length === 0) {
      return this.getEmptyMetrics();
    }

    // Aggregate metrics
    const aggregated: AggregatedMetrics = {
      total_impressions: 0,
      total_reach: 0,
      total_likes: 0,
      total_comments: 0,
      total_shares: 0,
      total_clicks: 0,
      engagement_rate: 0,
      ctr: 0,
      by_platform: {},
    };

    const platformMetrics: Record<
      string,
      { posts: number; impressions: number; engagement: number }
    > = {};

    metrics.forEach((metric: any) => {
      // Aggregate totals
      aggregated.total_impressions += metric.impressions || 0;
      aggregated.total_reach += metric.reach || 0;
      aggregated.total_likes += metric.likes || 0;
      aggregated.total_comments += metric.comments || 0;
      aggregated.total_shares += metric.shares || 0;
      aggregated.total_clicks += metric.clicks || 0;

      // Aggregate by platform
      const platform = metric.social_accounts?.platform || 'unknown';
      if (!platformMetrics[platform]) {
        platformMetrics[platform] = { posts: 0, impressions: 0, engagement: 0 };
      }
      platformMetrics[platform].posts += 1;
      platformMetrics[platform].impressions += metric.impressions || 0;
      platformMetrics[platform].engagement +=
        (metric.likes || 0) + (metric.comments || 0) + (metric.shares || 0);
    });

    // Calculate rates
    const totalEngagement =
      aggregated.total_likes + aggregated.total_comments + aggregated.total_shares;
    aggregated.engagement_rate =
      aggregated.total_impressions > 0
        ? (totalEngagement / aggregated.total_impressions) * 100
        : 0;
    aggregated.ctr =
      aggregated.total_impressions > 0
        ? (aggregated.total_clicks / aggregated.total_impressions) * 100
        : 0;

    // Format platform metrics
    Object.entries(platformMetrics).forEach(([platform, stats]) => {
      aggregated.by_platform[platform] = {
        platform: platform as SocialPlatform,
        total_posts: stats.posts,
        total_impressions: stats.impressions,
        total_engagement: stats.engagement,
        engagement_rate: stats.impressions > 0 ? (stats.engagement / stats.impressions) * 100 : 0,
      };
    });

    return aggregated;
  }

  /**
   * Fetch metrics for all published content
   */
  async refreshAllMetrics(brandId: string): Promise<void> {
    console.log('🔄 Refreshing metrics for all published content...');

    const { data: content } = await supabase
      .from('generated_content')
      .select('id, social_account_id, published_post_id')
      .eq('brand_id', brandId)
      .eq('status', 'published')
      .not('social_account_id', 'is', null)
      .not('published_post_id', 'is', null);

    if (!content || content.length === 0) {
      console.log('ℹ️ No published content found');
      return;
    }

    let successCount = 0;
    let errorCount = 0;

    for (const item of content) {
      try {
        await this.fetchPostMetrics(item.id, item.social_account_id!);
        successCount++;
      } catch (error) {
        console.error(`❌ Failed to fetch metrics for content ${item.id}:`, error);
        errorCount++;
      }

      // Rate limiting: wait 1 second between requests
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }

    console.log(`✅ Metrics refresh complete: ${successCount} success, ${errorCount} errors`);
  }

  /**
   * Get follower count for account
   */
  async getFollowerCount(accountId: string): Promise<number> {
    try {
      const { data: account } = await supabase
        .from('social_accounts')
        .select('platform, account_id')
        .eq('id', accountId)
        .single();

      if (!account) return 0;

      const accessToken = await socialAuthService.getValidToken(accountId);

      switch (account.platform) {
        case 'instagram':
          return await this.getInstagramFollowers(account.account_id, accessToken);
        case 'twitter':
          return await this.getTwitterFollowers(account.account_id, accessToken);
        case 'linkedin':
          return await this.getLinkedInFollowers(account.account_id, accessToken);
        case 'youtube':
          return await this.getYouTubeSubscribers(accessToken);
        case 'facebook':
          return await this.getFacebookFollowers(account.account_id, accessToken);
        default:
          return 0;
      }
    } catch (error) {
      console.error('❌ Failed to fetch follower count:', error);
      return 0;
    }
  }

  private async getInstagramFollowers(userId: string, accessToken: string): Promise<number> {
    const url = `https://graph.instagram.com/${userId}?fields=followers_count&access_token=${accessToken}`;
    const response = await fetch(url);
    const data = await response.json();
    return data.followers_count || 0;
  }

  private async getTwitterFollowers(userId: string, accessToken: string): Promise<number> {
    const url = `https://api.twitter.com/2/users/${userId}?user.fields=public_metrics`;
    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const data = await response.json();
    return data.data?.public_metrics?.followers_count || 0;
  }

  private async getLinkedInFollowers(orgId: string, accessToken: string): Promise<number> {
    const url = `https://api.linkedin.com/v2/networkSizes/${orgId}?edgeType=CompanyFollowedByMember`;
    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const data = await response.json();
    return data.firstDegreeSize || 0;
  }

  private async getYouTubeSubscribers(accessToken: string): Promise<number> {
    const url = 'https://www.googleapis.com/youtube/v3/channels?part=statistics&mine=true';
    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const data = await response.json();
    return parseInt(data.items?.[0]?.statistics?.subscriberCount || '0');
  }

  private async getFacebookFollowers(pageId: string, accessToken: string): Promise<number> {
    const url = `https://graph.facebook.com/v18.0/${pageId}?fields=followers_count&access_token=${accessToken}`;
    const response = await fetch(url);
    const data = await response.json();
    return data.followers_count || 0;
  }

  private findMetricValue(insights: any[], metricName: string): number {
    const metric = insights.find((i) => i.name === metricName);
    return metric?.values?.[0]?.value || 0;
  }

  private getEmptyMetrics(): AggregatedMetrics {
    return {
      total_impressions: 0,
      total_reach: 0,
      total_likes: 0,
      total_comments: 0,
      total_shares: 0,
      total_clicks: 0,
      engagement_rate: 0,
      ctr: 0,
      by_platform: {},
    };
  }
}

export const socialAnalytics = new SocialAnalytics();
