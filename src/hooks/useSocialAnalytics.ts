/**
 * Social Analytics Hook
 * Week 4: Real-time analytics with fallback to mock data
 */

import { useState, useEffect } from 'react';
import { socialAnalytics, AggregatedMetrics } from '../services/socialAnalytics';
import { errorLogger } from '../services/errorLogger';

export interface AnalyticsData {
  impressions: number;
  reach: number;
  engagement: number;
  clicks: number;
  followers: number;
  engagement_rate: number;
  ctr: number;
  by_platform: Record<string, any>;
  isRealData: boolean; // Flag to indicate if data is from APIs or mock
}

export const useSocialAnalytics = (brandId: string | null, useRealData: boolean = false) => {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!brandId) {
      setData(getMockData());
      return;
    }

    if (!useRealData) {
      setData(getMockData());
      return;
    }

    fetchRealData();
  }, [brandId, useRealData]);

  const fetchRealData = async () => {
    if (!brandId) return;

    setLoading(true);
    setError(null);

    try {
      const metrics = await socialAnalytics.getAggregatedMetrics(brandId);

      const analyticsData: AnalyticsData = {
        impressions: metrics.total_impressions,
        reach: metrics.total_reach,
        engagement: metrics.total_likes + metrics.total_comments + metrics.total_shares,
        clicks: metrics.total_clicks,
        followers: 0, // Will be fetched separately for each account
        engagement_rate: metrics.engagement_rate,
        ctr: metrics.ctr,
        by_platform: metrics.by_platform,
        isRealData: true,
      };

      setData(analyticsData);
    } catch (err: any) {
      console.error('❌ Failed to fetch analytics:', err);
      await errorLogger.logApiError(
        'useSocialAnalytics',
        'fetchRealData',
        err.message,
        err,
        brandId
      );
      setError(err.message);

      // Fallback to mock data on error
      setData(getMockData());
    } finally {
      setLoading(false);
    }
  };

  const refreshMetrics = async () => {
    if (!brandId || !useRealData) return;

    try {
      await socialAnalytics.refreshAllMetrics(brandId);
      await fetchRealData();
    } catch (err: any) {
      console.error('❌ Failed to refresh metrics:', err);
      setError(err.message);
    }
  };

  return {
    data,
    loading,
    error,
    refreshMetrics,
  };
};

function getMockData(): AnalyticsData {
  return {
    impressions: 45000,
    reach: 32000,
    engagement: 2800,
    clicks: 1200,
    followers: 12000,
    engagement_rate: 8.75,
    ctr: 2.67,
    by_platform: {
      instagram: {
        platform: 'instagram',
        total_posts: 28,
        total_impressions: 18000,
        total_engagement: 1400,
        engagement_rate: 7.78,
      },
      linkedin: {
        platform: 'linkedin',
        total_posts: 12,
        total_impressions: 12000,
        total_engagement: 800,
        engagement_rate: 6.67,
      },
      twitter: {
        platform: 'twitter',
        total_posts: 45,
        total_impressions: 10000,
        total_engagement: 400,
        engagement_rate: 4.0,
      },
      youtube: {
        platform: 'youtube',
        total_posts: 4,
        total_impressions: 5000,
        total_engagement: 200,
        engagement_rate: 4.0,
      },
    },
    isRealData: false,
  };
}
