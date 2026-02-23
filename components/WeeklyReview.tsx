import React, { useState, useMemo, useCallback } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import type { WeeklyReviewData } from '../types';

interface WeeklyReviewProps {
  strategyId: string | null;
  brandName: string;
  currentWeek?: number;
  onBack: () => void;
}

const generateReview = (week: number): WeeklyReviewData => {
  const gradeNum = Math.random();
  const grade = gradeNum > 0.7 ? 'A' : gradeNum > 0.4 ? 'B' : gradeNum > 0.15 ? 'C' : 'D';
  const baseDate = new Date();
  baseDate.setDate(baseDate.getDate() - (week - 1) * 7);
  const endDate = new Date(baseDate);
  endDate.setDate(endDate.getDate() + 6);

  return {
    week_number: week,
    date_range: `${baseDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - ${endDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`,
    overall_grade: grade as any,
    executive_summary: `Week ${week} showed ${grade === 'A' || grade === 'B' ? 'strong' : 'moderate'} performance across channels. Engagement ${grade === 'A' ? 'exceeded targets' : grade === 'B' ? 'met most targets' : 'needs improvement'} with notable results from social media content.`,
    wins: [
      'Instagram carousel posts achieved 2.5x average engagement',
      'LinkedIn thought leadership article reached 5,000+ impressions',
      'Email open rates increased by 8% vs previous week',
      'New blog post ranked page 2 for target keyword',
    ].slice(0, Math.floor(Math.random() * 2) + 2),
    challenges: [
      'Twitter engagement declined 12% - algorithm change suspected',
      'YouTube upload delayed due to production issues',
      'Google Ads CPC increased 15% in competitive keywords',
    ].slice(0, Math.floor(Math.random() * 2) + 1),
    metrics_vs_targets: [
      { metric: 'Impressions', target: 50000, actual: Math.floor(50000 * (0.7 + Math.random() * 0.6)), status: 'met' as const },
      { metric: 'Engagement Rate', target: 4.0, actual: parseFloat((3.0 + Math.random() * 2.5).toFixed(1)), status: 'exceeded' as const },
      { metric: 'Clicks', target: 2000, actual: Math.floor(2000 * (0.6 + Math.random() * 0.8)), status: 'met' as const },
      { metric: 'Conversions', target: 50, actual: Math.floor(50 * (0.5 + Math.random() * 1.0)), status: 'missed' as const },
      { metric: 'New Followers', target: 200, actual: Math.floor(200 * (0.6 + Math.random() * 0.8)), status: 'met' as const },
    ].map(m => ({ ...m, status: (m.actual >= m.target * 1.1 ? 'exceeded' : m.actual >= m.target * 0.85 ? 'met' : 'missed') as any })),
    top_performing_content: [
      { title: 'Product Launch Carousel', channel: 'Instagram', engagement: Math.floor(Math.random() * 500) + 200, why_it_worked: 'Strong visual storytelling + timely topic' },
      { title: 'Industry Insights Thread', channel: 'Twitter', engagement: Math.floor(Math.random() * 300) + 100, why_it_worked: 'Tapped into trending conversation' },
      { title: 'How-To Blog Post', channel: 'Blog', engagement: Math.floor(Math.random() * 200) + 50, why_it_worked: 'Addressed common pain point with actionable steps' },
    ],
    recommendations_for_next_week: [
      { action: 'Double down on carousel format - it clearly resonates', priority: 'high' as const, expected_impact: '15-20% engagement increase' },
      { action: 'Adjust Twitter posting time to 9 AM based on data', priority: 'medium' as const, expected_impact: '8-12% impression increase' },
      { action: 'Create video version of top blog post', priority: 'high' as const, expected_impact: 'Cross-platform amplification' },
      { action: 'A/B test email subject lines with urgency vs curiosity', priority: 'medium' as const, expected_impact: '5-10% open rate improvement' },
      { action: 'Increase LinkedIn posting frequency to 4x/week', priority: 'low' as const, expected_impact: 'Gradual audience growth' },
    ],
    budget_status: {
      spent: Math.floor(1000 + Math.random() * 500),
      budget: 1500,
      roi: parseFloat((2.0 + Math.random() * 3.0).toFixed(1)),
    },
    competitor_highlights: [
      'CompetitorA launched a new feature targeting our audience segment',
      'CompetitorB increased social posting frequency to 2x/day',
      'New player entered the market with aggressive pricing',
    ].slice(0, Math.floor(Math.random() * 2) + 1),
  };
};

const GRADE_COLORS: Record<string, string> = { A: '#10B981', B: '#6366F1', C: '#F59E0B', D: '#EF4444', F: '#EF4444' };
const STATUS_COLORS: Record<string, string> = { exceeded: '#10B981', met: '#6366F1', missed: '#EF4444' };
const PRIORITY_COLORS: Record<string, string> = { high: '#EF4444', medium: '#F59E0B', low: '#10B981' };

const WeeklyReview: React.FC<WeeklyReviewProps> = ({ strategyId, brandName, currentWeek = 4, onBack }) => {
  const [selectedWeek, setSelectedWeek] = useState(currentWeek);
  const [refreshKey, setRefreshKey] = useState(0);
  const [lastRefreshed, setLastRefreshed] = useState<Date>(new Date());
  const [isRefreshing, setIsRefreshing] = useState(false);

  const reviews = useMemo(() => {
    const r: WeeklyReviewData[] = [];
    for (let w = 1; w <= currentWeek; w++) {
      r.push(generateReview(w));
    }
    return r;
  // refreshKey triggers a re-generation of reviews
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentWeek, refreshKey]);

  const handleRefresh = useCallback(() => {
    setIsRefreshing(true);
    // Brief loading state, then refresh
    setTimeout(() => {
      setRefreshKey(k => k + 1);
      setLastRefreshed(new Date());
      setIsRefreshing(false);
    }, 600);
  }, []);

  const minutesSinceRefresh = Math.floor((Date.now() - lastRefreshed.getTime()) / 60000);

  const review = reviews.find(r => r.week_number === selectedWeek) || reviews[reviews.length - 1];

  const metricsChartData = review.metrics_vs_targets.map(m => ({
    metric: m.metric, Target: m.target, Actual: m.actual
  }));

  const weeklyGradeData = reviews.map(r => ({
    week: `W${r.week_number}`,
    score: r.overall_grade === 'A' ? 95 : r.overall_grade === 'B' ? 80 : r.overall_grade === 'C' ? 65 : r.overall_grade === 'D' ? 50 : 30,
    grade: r.overall_grade,
  }));

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '20px' }}>
      {/* Header */}
      <div style={{ marginBottom: '24px' }}>
        <button onClick={onBack} style={{ background: 'none', border: 'none', color: '#6366F1', cursor: 'pointer', fontWeight: '600', marginBottom: '8px', fontSize: '14px' }}>← Back to Command Center</button>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <h1 style={{ fontSize: '28px', fontWeight: '800', color: '#111827', margin: 0 }}>Weekly Performance Review</h1>
            <p style={{ color: '#6B7280', margin: '4px 0 0' }}>{brandName} - AI-powered weekly marketing digest</p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            {/* Last updated label */}
            <span style={{ fontSize: '12px', color: '#9CA3AF', fontStyle: 'italic' }}>
              {minutesSinceRefresh === 0 ? 'Updated just now' : `Last updated ${minutesSinceRefresh} min ago`}
            </span>
            {/* Refresh button */}
            <button
              onClick={handleRefresh}
              disabled={isRefreshing}
              style={{
                display: 'flex', alignItems: 'center', gap: '6px',
                background: isRefreshing ? '#F3F4F6' : 'white',
                border: '1.5px solid #E5E7EB',
                borderRadius: '8px',
                padding: '7px 14px',
                fontSize: '13px',
                fontWeight: '600',
                color: isRefreshing ? '#9CA3AF' : '#374151',
                cursor: isRefreshing ? 'not-allowed' : 'pointer',
              }}
            >
              <svg
                width="13" height="13"
                viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
                style={{ animation: isRefreshing ? 'spin 0.7s linear infinite' : 'none' }}
              >
                <polyline points="23 4 23 10 17 10" />
                <polyline points="1 20 1 14 7 14" />
                <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
              </svg>
              {isRefreshing ? 'Refreshing…' : 'Refresh'}
            </button>
          </div>
        </div>
      </div>
      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>

      {/* Week Selector */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '24px', overflowX: 'auto' }}>
        {reviews.map(r => (
          <button key={r.week_number} onClick={() => setSelectedWeek(r.week_number)} style={{
            padding: '12px 20px', borderRadius: '10px', border: 'none', cursor: 'pointer', transition: 'all 0.2s',
            background: selectedWeek === r.week_number ? '#6366F1' : 'white',
            color: selectedWeek === r.week_number ? 'white' : '#374151',
            boxShadow: selectedWeek === r.week_number ? '0 4px 12px rgba(99,102,241,0.3)' : '0 1px 3px rgba(0,0,0,0.1)',
            minWidth: '120px', textAlign: 'center'
          }}>
            <div style={{ fontSize: '14px', fontWeight: '700' }}>Week {r.week_number}</div>
            <div style={{ fontSize: '11px', opacity: 0.8 }}>{r.date_range}</div>
            <div style={{ fontSize: '24px', fontWeight: '800', marginTop: '4px' }}>{r.overall_grade}</div>
          </button>
        ))}
      </div>

      {/* Executive Summary */}
      <div style={{
        background: `linear-gradient(135deg, ${GRADE_COLORS[review.overall_grade]}15, ${GRADE_COLORS[review.overall_grade]}05)`,
        border: `2px solid ${GRADE_COLORS[review.overall_grade]}40`,
        borderRadius: '16px', padding: '24px', marginBottom: '24px'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <h2 style={{ fontSize: '20px', fontWeight: '800', color: '#111827', margin: 0 }}>Week {review.week_number} Summary</h2>
          <div style={{
            width: '60px', height: '60px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: GRADE_COLORS[review.overall_grade], color: 'white', fontSize: '28px', fontWeight: '800'
          }}>{review.overall_grade}</div>
        </div>
        <p style={{ fontSize: '15px', color: '#374151', lineHeight: '1.6', margin: 0 }}>{review.executive_summary}</p>
      </div>

      {/* Wins & Challenges */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '24px' }}>
        <div style={{ background: 'white', borderRadius: '12px', border: '2px solid #E5E7EB', padding: '20px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#10B981', marginBottom: '12px' }}>Wins</h3>
          {review.wins.map((win, i) => (
            <div key={i} style={{ display: 'flex', gap: '8px', marginBottom: '10px', fontSize: '14px', color: '#374151' }}>
              <span style={{ color: '#10B981', fontWeight: '800' }}>+</span> {win}
            </div>
          ))}
        </div>
        <div style={{ background: 'white', borderRadius: '12px', border: '2px solid #E5E7EB', padding: '20px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#EF4444', marginBottom: '12px' }}>Challenges</h3>
          {review.challenges.map((ch, i) => (
            <div key={i} style={{ display: 'flex', gap: '8px', marginBottom: '10px', fontSize: '14px', color: '#374151' }}>
              <span style={{ color: '#EF4444', fontWeight: '800' }}>!</span> {ch}
            </div>
          ))}
        </div>
      </div>

      {/* Metrics vs Targets */}
      <div style={{ background: 'white', borderRadius: '12px', border: '2px solid #E5E7EB', padding: '20px', marginBottom: '24px' }}>
        <h3 style={{ fontSize: '16px', fontWeight: '700', marginBottom: '16px', color: '#111827' }}>Metrics vs Targets</h3>
        <ResponsiveContainer width="100%" height={250}>
          <BarChart data={metricsChartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" />
            <XAxis dataKey="metric" fontSize={11} tick={{ fill: '#6B7280' }} />
            <YAxis fontSize={11} tick={{ fill: '#6B7280' }} />
            <Tooltip contentStyle={{ borderRadius: '8px', fontSize: '13px' }} />
            <Bar dataKey="Target" fill="#E5E7EB" radius={[4, 4, 0, 0]} />
            <Bar dataKey="Actual" fill="#6366F1" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
        <div style={{ marginTop: '16px' }}>
          {review.metrics_vs_targets.map((m, i) => (
            <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: i < review.metrics_vs_targets.length - 1 ? '1px solid #F3F4F6' : 'none' }}>
              <span style={{ fontSize: '14px', fontWeight: '600', color: '#374151' }}>{m.metric}</span>
              <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                <span style={{ fontSize: '13px', color: '#6B7280' }}>Target: {m.target}</span>
                <span style={{ fontSize: '14px', fontWeight: '700', color: STATUS_COLORS[m.status] }}>{m.actual}</span>
                <span style={{ fontSize: '11px', fontWeight: '700', color: STATUS_COLORS[m.status], background: STATUS_COLORS[m.status] + '20', padding: '2px 8px', borderRadius: '10px', textTransform: 'uppercase' }}>{m.status}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Top Content + Recommendations */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '24px' }}>
        <div style={{ background: 'white', borderRadius: '12px', border: '2px solid #E5E7EB', padding: '20px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: '700', marginBottom: '12px', color: '#111827' }}>Top Performing Content</h3>
          {review.top_performing_content.map((content, i) => (
            <div key={i} style={{ padding: '12px 0', borderBottom: i < review.top_performing_content.length - 1 ? '1px solid #F3F4F6' : 'none' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                <span style={{ fontSize: '14px', fontWeight: '600', color: '#111827' }}>{content.title}</span>
                <span style={{ fontSize: '14px', fontWeight: '700', color: '#6366F1' }}>{content.engagement} eng.</span>
              </div>
              <div style={{ fontSize: '12px', color: '#6B7280' }}>{content.channel} | {content.why_it_worked}</div>
            </div>
          ))}
        </div>

        <div style={{ background: 'white', borderRadius: '12px', border: '2px solid #E5E7EB', padding: '20px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: '700', marginBottom: '12px', color: '#111827' }}>Recommendations for Next Week</h3>
          {review.recommendations_for_next_week.map((rec, i) => (
            <div key={i} style={{ padding: '10px 0', borderBottom: i < review.recommendations_for_next_week.length - 1 ? '1px solid #F3F4F6' : 'none' }}>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
                <span style={{ fontSize: '11px', fontWeight: '700', color: PRIORITY_COLORS[rec.priority], background: PRIORITY_COLORS[rec.priority] + '20', padding: '2px 6px', borderRadius: '6px', textTransform: 'uppercase', whiteSpace: 'nowrap', marginTop: '2px' }}>{rec.priority}</span>
                <div>
                  <div style={{ fontSize: '13px', fontWeight: '600', color: '#111827' }}>{rec.action}</div>
                  <div style={{ fontSize: '12px', color: '#6B7280' }}>Expected: {rec.expected_impact}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Budget + Competitor */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
        <div style={{ background: 'white', borderRadius: '12px', border: '2px solid #E5E7EB', padding: '20px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: '700', marginBottom: '12px', color: '#111827' }}>Budget Status</h3>
          <div style={{ display: 'flex', gap: '16px' }}>
            <div style={{ flex: 1, textAlign: 'center' }}>
              <div style={{ fontSize: '24px', fontWeight: '800', color: '#EF4444' }}>${review.budget_status.spent}</div>
              <div style={{ fontSize: '12px', color: '#6B7280' }}>Spent</div>
            </div>
            <div style={{ flex: 1, textAlign: 'center' }}>
              <div style={{ fontSize: '24px', fontWeight: '800', color: '#374151' }}>${review.budget_status.budget}</div>
              <div style={{ fontSize: '12px', color: '#6B7280' }}>Budget</div>
            </div>
            <div style={{ flex: 1, textAlign: 'center' }}>
              <div style={{ fontSize: '24px', fontWeight: '800', color: '#10B981' }}>{review.budget_status.roi}x</div>
              <div style={{ fontSize: '12px', color: '#6B7280' }}>ROI</div>
            </div>
          </div>
          <div style={{ width: '100%', height: '8px', background: '#E5E7EB', borderRadius: '4px', overflow: 'hidden', marginTop: '16px' }}>
            <div style={{ width: `${Math.min(100, (review.budget_status.spent / review.budget_status.budget) * 100)}%`, height: '100%', background: review.budget_status.spent > review.budget_status.budget ? '#EF4444' : '#6366F1', borderRadius: '4px' }} />
          </div>
        </div>
        <div style={{ background: 'white', borderRadius: '12px', border: '2px solid #E5E7EB', padding: '20px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: '700', marginBottom: '12px', color: '#111827' }}>Competitor Highlights</h3>
          {review.competitor_highlights.map((highlight, i) => (
            <div key={i} style={{ display: 'flex', gap: '8px', marginBottom: '10px', fontSize: '14px', color: '#374151' }}>
              <span style={{ color: '#F59E0B', fontWeight: '800' }}>&#9888;</span> {highlight}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default WeeklyReview;
