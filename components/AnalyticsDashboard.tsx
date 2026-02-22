import React, { useState, useMemo } from 'react';
import { AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

interface AnalyticsDashboardProps {
  strategyId: string | null;
  brandName: string;
  onBack: () => void;
}

// Generate realistic sample analytics data
const generateDailyData = (days: number) => {
  const data = [];
  const baseDate = new Date();
  baseDate.setDate(baseDate.getDate() - days);
  let impressions = 800;
  let followers = 1200;

  for (let i = 0; i < days; i++) {
    const date = new Date(baseDate);
    date.setDate(date.getDate() + i);
    const dayOfWeek = date.getDay();
    const weekendMultiplier = (dayOfWeek === 0 || dayOfWeek === 6) ? 0.7 : 1;
    const growthFactor = 1 + (i / days) * 0.5;

    impressions = Math.floor((impressions * 0.85 + Math.random() * 400 * growthFactor) * weekendMultiplier);
    const reach = Math.floor(impressions * (0.6 + Math.random() * 0.2));
    const engagement = Math.floor(reach * (0.03 + Math.random() * 0.04));
    const clicks = Math.floor(engagement * (0.2 + Math.random() * 0.3));
    const conversions = Math.floor(clicks * (0.02 + Math.random() * 0.06));
    followers += Math.floor(Math.random() * 15 * growthFactor);

    data.push({
      date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      impressions, reach, engagement, clicks, conversions, followers,
      engagement_rate: parseFloat(((engagement / reach) * 100).toFixed(2)),
      ctr: parseFloat(((clicks / impressions) * 100).toFixed(2)),
    });
  }
  return data;
};

const CHANNEL_DATA = [
  { name: 'Instagram', value: 35, color: '#E1306C', followers: 4200, growth: 12.5, posts: 28 },
  { name: 'LinkedIn', value: 25, color: '#0077B5', followers: 2800, growth: 8.3, posts: 12 },
  { name: 'Twitter', value: 20, color: '#1DA1F2', followers: 3100, growth: -2.1, posts: 84 },
  { name: 'YouTube', value: 12, color: '#FF0000', followers: 890, growth: 15.7, posts: 4 },
  { name: 'Blog', value: 8, color: '#10B981', followers: 0, growth: 0, posts: 8 },
];

const TOP_CONTENT = [
  { title: 'Product Launch Carousel', channel: 'Instagram', engagement: 847, reach: 12400, type: 'carousel' },
  { title: 'Industry Insights Thread', channel: 'Twitter', engagement: 623, reach: 8900, type: 'thread' },
  { title: 'Behind the Scenes Reel', channel: 'Instagram', engagement: 512, reach: 9200, type: 'reel' },
  { title: 'How We Built This Article', channel: 'LinkedIn', engagement: 389, reach: 5600, type: 'article' },
  { title: 'Quick Tip Video', channel: 'YouTube', engagement: 276, reach: 3400, type: 'short' },
];

const AnalyticsDashboard: React.FC<AnalyticsDashboardProps> = ({ strategyId, brandName, onBack }) => {
  const [timeRange, setTimeRange] = useState<number>(30);
  const [activeMetric, setActiveMetric] = useState<string>('impressions');

  const dailyData = useMemo(() => generateDailyData(timeRange), [timeRange]);

  const totals = useMemo(() => {
    const last = dailyData[dailyData.length - 1];
    const first = dailyData[0];
    return {
      impressions: dailyData.reduce((s, d) => s + d.impressions, 0),
      reach: dailyData.reduce((s, d) => s + d.reach, 0),
      engagement: dailyData.reduce((s, d) => s + d.engagement, 0),
      clicks: dailyData.reduce((s, d) => s + d.clicks, 0),
      conversions: dailyData.reduce((s, d) => s + d.conversions, 0),
      followers: last.followers,
      followers_gained: last.followers - first.followers,
      avg_engagement_rate: parseFloat((dailyData.reduce((s, d) => s + d.engagement_rate, 0) / dailyData.length).toFixed(2)),
      avg_ctr: parseFloat((dailyData.reduce((s, d) => s + d.ctr, 0) / dailyData.length).toFixed(2)),
    };
  }, [dailyData]);

  const formatNumber = (n: number) => {
    if (n >= 1000000) return (n / 1000000).toFixed(1) + 'M';
    if (n >= 1000) return (n / 1000).toFixed(1) + 'K';
    return n.toString();
  };

  const MetricCard = ({ label, value, suffix, trend, color }: { label: string; value: string | number; suffix?: string; trend?: number; color: string }) => (
    <div onClick={() => setActiveMetric(label.toLowerCase().replace(/ /g, '_'))} style={{
      background: activeMetric === label.toLowerCase().replace(/ /g, '_') ? '#EEF2FF' : 'white',
      border: `2px solid ${activeMetric === label.toLowerCase().replace(/ /g, '_') ? '#6366F1' : '#E5E7EB'}`,
      borderRadius: '12px', padding: '20px', cursor: 'pointer', transition: 'all 0.2s'
    }}>
      <div style={{ fontSize: '13px', color: '#6B7280', fontWeight: '600', marginBottom: '8px' }}>{label}</div>
      <div style={{ fontSize: '28px', fontWeight: '800', color: '#111827' }}>
        {typeof value === 'number' ? formatNumber(value) : value}{suffix}
      </div>
      {trend !== undefined && (
        <div style={{ fontSize: '13px', fontWeight: '700', color: trend >= 0 ? '#10B981' : '#EF4444', marginTop: '4px' }}>
          {trend >= 0 ? '+' : ''}{trend}% vs prev period
        </div>
      )}
    </div>
  );

  // Weekly data for bar chart
  const weeklyData = useMemo(() => {
    const weeks: any[] = [];
    for (let i = 0; i < dailyData.length; i += 7) {
      const weekSlice = dailyData.slice(i, i + 7);
      weeks.push({
        week: `Week ${Math.floor(i / 7) + 1}`,
        impressions: weekSlice.reduce((s, d) => s + d.impressions, 0),
        engagement: weekSlice.reduce((s, d) => s + d.engagement, 0),
        clicks: weekSlice.reduce((s, d) => s + d.clicks, 0),
        conversions: weekSlice.reduce((s, d) => s + d.conversions, 0),
      });
    }
    return weeks;
  }, [dailyData]);

  return (
    <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '20px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <div>
          <button onClick={onBack} style={{ background: 'none', border: 'none', color: '#6366F1', cursor: 'pointer', fontWeight: '600', marginBottom: '8px', fontSize: '14px' }}>
            ← Back to Command Center
          </button>
          <h1 style={{ fontSize: '28px', fontWeight: '800', color: '#111827', margin: 0 }}>Analytics Dashboard</h1>
          <p style={{ color: '#6B7280', margin: '4px 0 0' }}>{brandName} - Campaign performance at a glance</p>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          {[7, 14, 30, 60, 90].map(days => (
            <button key={days} onClick={() => setTimeRange(days)} style={{
              padding: '8px 16px', borderRadius: '8px', fontSize: '13px', fontWeight: '700', cursor: 'pointer',
              background: timeRange === days ? '#6366F1' : '#F3F4F6',
              color: timeRange === days ? 'white' : '#374151',
              border: 'none'
            }}>{days}d</button>
          ))}
        </div>
      </div>

      {/* Overview Health Badge */}
      <div style={{
        background: 'linear-gradient(135deg, #6366F1, #818CF8)', borderRadius: '16px', padding: '20px 28px',
        marginBottom: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: 'white'
      }}>
        <div>
          <div style={{ fontSize: '14px', opacity: 0.9, fontWeight: '600' }}>Campaign Health</div>
          <div style={{ fontSize: '32px', fontWeight: '800' }}>Good</div>
          <div style={{ fontSize: '14px', opacity: 0.8 }}>Engagement trending up 14% this period</div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: '48px', fontWeight: '800' }}>B+</div>
          <div style={{ fontSize: '13px', opacity: 0.8 }}>Overall Grade</div>
        </div>
      </div>

      {/* Metric Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px', marginBottom: '24px' }}>
        <MetricCard label="Impressions" value={totals.impressions} trend={14.2} color="#6366F1" />
        <MetricCard label="Reach" value={totals.reach} trend={11.8} color="#818CF8" />
        <MetricCard label="Engagement" value={totals.engagement} trend={8.5} color="#10B981" />
        <MetricCard label="Clicks" value={totals.clicks} trend={-3.2} color="#F59E0B" />
        <MetricCard label="Conversions" value={totals.conversions} trend={22.1} color="#EF4444" />
        <MetricCard label="Followers" value={totals.followers} trend={parseFloat(((totals.followers_gained / (totals.followers - totals.followers_gained)) * 100).toFixed(1))} color="#6366F1" />
        <MetricCard label="Engagement Rate" value={totals.avg_engagement_rate} suffix="%" color="#10B981" />
        <MetricCard label="CTR" value={totals.avg_ctr} suffix="%" color="#F59E0B" />
      </div>

      {/* Charts Row */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '20px', marginBottom: '24px' }}>
        {/* Main Trend Chart */}
        <div style={{ background: 'white', borderRadius: '12px', border: '2px solid #E5E7EB', padding: '20px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: '700', marginBottom: '16px', color: '#111827' }}>
            {activeMetric.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())} Over Time
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={dailyData}>
              <defs>
                <linearGradient id="colorMetric" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366F1" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#6366F1" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" />
              <XAxis dataKey="date" fontSize={11} tick={{ fill: '#6B7280' }} />
              <YAxis fontSize={11} tick={{ fill: '#6B7280' }} />
              <Tooltip
                contentStyle={{ borderRadius: '8px', border: '1px solid #E5E7EB', fontSize: '13px' }}
              />
              <Area type="monotone" dataKey={activeMetric === 'engagement_rate' ? 'engagement_rate' : activeMetric === 'ctr' ? 'ctr' : activeMetric}
                stroke="#6366F1" fill="url(#colorMetric)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Channel Distribution */}
        <div style={{ background: 'white', borderRadius: '12px', border: '2px solid #E5E7EB', padding: '20px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: '700', marginBottom: '16px', color: '#111827' }}>Channel Distribution</h3>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={CHANNEL_DATA} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={3} dataKey="value">
                {CHANNEL_DATA.map((entry, index) => (
                  <Cell key={index} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip formatter={(value: number | undefined) => value != null ? `${value}%` : ''} contentStyle={{ borderRadius: '8px', fontSize: '13px' }} />
            </PieChart>
          </ResponsiveContainer>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', justifyContent: 'center' }}>
            {CHANNEL_DATA.map((ch, i) => (
              <span key={i} style={{ fontSize: '11px', fontWeight: '600', color: ch.color, display: 'flex', alignItems: 'center', gap: '4px' }}>
                <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: ch.color, display: 'inline-block' }} />
                {ch.name} {ch.value}%
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Weekly Performance + Channel Details */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '24px' }}>
        {/* Weekly Bar Chart */}
        <div style={{ background: 'white', borderRadius: '12px', border: '2px solid #E5E7EB', padding: '20px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: '700', marginBottom: '16px', color: '#111827' }}>Weekly Performance</h3>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={weeklyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" />
              <XAxis dataKey="week" fontSize={11} tick={{ fill: '#6B7280' }} />
              <YAxis fontSize={11} tick={{ fill: '#6B7280' }} />
              <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #E5E7EB', fontSize: '13px' }} />
              <Legend />
              <Bar dataKey="engagement" fill="#6366F1" radius={[4, 4, 0, 0]} />
              <Bar dataKey="clicks" fill="#818CF8" radius={[4, 4, 0, 0]} />
              <Bar dataKey="conversions" fill="#10B981" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Channel Growth */}
        <div style={{ background: 'white', borderRadius: '12px', border: '2px solid #E5E7EB', padding: '20px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: '700', marginBottom: '16px', color: '#111827' }}>Channel Performance</h3>
          {CHANNEL_DATA.map((ch, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 0', borderBottom: i < CHANNEL_DATA.length - 1 ? '1px solid #F3F4F6' : 'none' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: ch.color }} />
                <div>
                  <div style={{ fontSize: '14px', fontWeight: '700', color: '#111827' }}>{ch.name}</div>
                  <div style={{ fontSize: '12px', color: '#6B7280' }}>{ch.posts} posts | {formatNumber(ch.followers)} followers</div>
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '14px', fontWeight: '700', color: ch.growth >= 0 ? '#10B981' : '#EF4444' }}>
                  {ch.growth >= 0 ? '+' : ''}{ch.growth}%
                </div>
                <div style={{ fontSize: '11px', color: '#6B7280' }}>growth</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Top Performing Content */}
      <div style={{ background: 'white', borderRadius: '12px', border: '2px solid #E5E7EB', padding: '20px', marginBottom: '24px' }}>
        <h3 style={{ fontSize: '16px', fontWeight: '700', marginBottom: '16px', color: '#111827' }}>Top Performing Content</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '12px' }}>
          {TOP_CONTENT.map((content, i) => (
            <div key={i} style={{ padding: '16px', borderRadius: '10px', border: '2px solid #E5E7EB', background: '#FAFAFE' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <span style={{ fontSize: '11px', fontWeight: '700', color: '#6366F1', textTransform: 'uppercase' }}>{content.channel}</span>
                <span style={{ fontSize: '11px', color: '#6B7280', fontWeight: '600' }}>{content.type}</span>
              </div>
              <h4 style={{ fontSize: '14px', fontWeight: '700', color: '#111827', marginBottom: '8px' }}>{content.title}</h4>
              <div style={{ display: 'flex', gap: '16px' }}>
                <div>
                  <div style={{ fontSize: '18px', fontWeight: '800', color: '#6366F1' }}>{formatNumber(content.engagement)}</div>
                  <div style={{ fontSize: '11px', color: '#6B7280' }}>engagements</div>
                </div>
                <div>
                  <div style={{ fontSize: '18px', fontWeight: '800', color: '#818CF8' }}>{formatNumber(content.reach)}</div>
                  <div style={{ fontSize: '11px', color: '#6B7280' }}>reach</div>
                </div>
                <div>
                  <div style={{ fontSize: '18px', fontWeight: '800', color: '#10B981' }}>{((content.engagement / content.reach) * 100).toFixed(1)}%</div>
                  <div style={{ fontSize: '11px', color: '#6B7280' }}>eng. rate</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Follower Growth Chart */}
      <div style={{ background: 'white', borderRadius: '12px', border: '2px solid #E5E7EB', padding: '20px' }}>
        <h3 style={{ fontSize: '16px', fontWeight: '700', marginBottom: '16px', color: '#111827' }}>Follower Growth</h3>
        <ResponsiveContainer width="100%" height={250}>
          <LineChart data={dailyData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" />
            <XAxis dataKey="date" fontSize={11} tick={{ fill: '#6B7280' }} />
            <YAxis fontSize={11} tick={{ fill: '#6B7280' }} />
            <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #E5E7EB', fontSize: '13px' }} />
            <Line type="monotone" dataKey="followers" stroke="#6366F1" strokeWidth={3} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default AnalyticsDashboard;
