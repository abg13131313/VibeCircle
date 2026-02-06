import React, { useState, useEffect } from 'react';
import type { CompetitorProfile, CompetitorActivity } from '../types';

interface CompetitorMonitorProps {
  strategyId: string | null;
  brandName: string;
  competitors?: string[];
  onBack: () => void;
}

const generateId = () => Math.random().toString(36).substring(2, 11);

const ACTIVITY_TYPES: CompetitorActivity['type'][] = ['new_feature', 'campaign', 'pricing_change', 'content', 'partnership', 'hiring', 'funding'];
const ACTIVITY_ICONS: Record<string, string> = {
  new_feature: '&#9881;', campaign: '&#128227;', pricing_change: '&#128176;',
  content: '&#128196;', partnership: '&#129309;', hiring: '&#128101;', funding: '&#128178;'
};
const IMPACT_COLORS: Record<string, string> = { low: '#10B981', medium: '#F59E0B', high: '#EF4444' };

const CompetitorMonitor: React.FC<CompetitorMonitorProps> = ({ strategyId, brandName, competitors: initialCompetitors, onBack }) => {
  const [profiles, setProfiles] = useState<CompetitorProfile[]>([]);
  const [selectedProfile, setSelectedProfile] = useState<CompetitorProfile | null>(null);
  const [showAddCompetitor, setShowAddCompetitor] = useState(false);
  const [newCompetitor, setNewCompetitor] = useState({ name: '', website: '', description: '' });
  const [activeTab, setActiveTab] = useState<'overview' | 'activity' | 'comparison'>('overview');

  useEffect(() => {
    const saved = localStorage.getItem(`mm_competitors_${strategyId}`);
    if (saved) {
      setProfiles(JSON.parse(saved));
    } else {
      setProfiles(generateSampleProfiles(initialCompetitors || []));
    }
  }, [strategyId]);

  useEffect(() => {
    if (profiles.length > 0 && strategyId) {
      localStorage.setItem(`mm_competitors_${strategyId}`, JSON.stringify(profiles));
    }
  }, [profiles, strategyId]);

  const generateSampleProfiles = (names: string[]): CompetitorProfile[] => {
    const defaults = names.length > 0 ? names : ['CompetitorA', 'CompetitorB', 'CompetitorC'];
    return defaults.map((name, i) => ({
      id: generateId(), name, website: `https://${name.toLowerCase().replace(/\s+/g, '')}.com`,
      social_profiles: { instagram: `@${name.toLowerCase()}`, linkedin: name.toLowerCase(), twitter: `@${name.toLowerCase()}` },
      description: `A competing ${brandName ? 'product to ' + brandName : 'solution'} focused on similar market segments.`,
      strengths: ['Strong brand recognition', 'Large user base', 'Well-funded'][i] ? ['Strong brand recognition', 'Large user base', 'Well-funded'].slice(0, 2 + i % 2) : ['Established market presence'],
      weaknesses: ['Higher pricing', 'Slow to innovate', 'Poor mobile experience'].slice(0, 1 + i % 3),
      recent_moves: [
        { id: generateId(), competitor_id: '', type: ACTIVITY_TYPES[i % ACTIVITY_TYPES.length], title: `${name} launched new feature`, description: `New capability targeting enterprise customers`, impact: (['low', 'medium', 'high'] as const)[i % 3], detected_at: new Date(Date.now() - Math.random() * 86400000 * 14).toISOString(), action_needed: 'Monitor impact on our positioning' },
        { id: generateId(), competitor_id: '', type: 'content' as const, title: `${name} published viral content`, description: 'Blog post gained significant traction on LinkedIn', impact: 'medium' as const, detected_at: new Date(Date.now() - Math.random() * 86400000 * 7).toISOString() },
      ],
      social_stats: {
        instagram_followers: Math.floor(Math.random() * 50000) + 5000,
        linkedin_followers: Math.floor(Math.random() * 30000) + 2000,
        twitter_followers: Math.floor(Math.random() * 40000) + 3000,
      },
      content_frequency: { posts_per_week: Math.floor(Math.random() * 10) + 3, platforms_active: ['Instagram', 'LinkedIn', 'Twitter'].slice(0, 2 + i % 2) },
      last_updated: new Date().toISOString(),
    }));
  };

  const addCompetitor = () => {
    if (!newCompetitor.name) return;
    const profile: CompetitorProfile = {
      id: generateId(), ...newCompetitor,
      social_profiles: {}, strengths: [], weaknesses: [], recent_moves: [],
      social_stats: {}, content_frequency: { posts_per_week: 0, platforms_active: [] },
      last_updated: new Date().toISOString()
    };
    setProfiles(prev => [...prev, profile]);
    setShowAddCompetitor(false);
    setNewCompetitor({ name: '', website: '', description: '' });
  };

  const allActivities = profiles.flatMap(p => p.recent_moves.map(a => ({ ...a, competitor_name: p.name })))
    .sort((a, b) => new Date(b.detected_at).getTime() - new Date(a.detected_at).getTime());

  const formatNumber = (n: number) => n >= 1000 ? (n / 1000).toFixed(1) + 'K' : n.toString();

  return (
    <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '20px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <div>
          <button onClick={onBack} style={{ background: 'none', border: 'none', color: '#6366F1', cursor: 'pointer', fontWeight: '600', marginBottom: '8px', fontSize: '14px' }}>← Back to Command Center</button>
          <h1 style={{ fontSize: '28px', fontWeight: '800', color: '#111827', margin: 0 }}>Competitor Monitor</h1>
          <p style={{ color: '#6B7280', margin: '4px 0 0' }}>{brandName} - Track competitors, spot opportunities, stay ahead</p>
        </div>
        <button onClick={() => setShowAddCompetitor(true)} style={{ background: '#6366F1', color: 'white', border: 'none', padding: '12px 24px', borderRadius: '10px', fontWeight: '700', cursor: 'pointer' }}>+ Add Competitor</button>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '4px', marginBottom: '24px', background: '#F3F4F6', borderRadius: '10px', padding: '4px' }}>
        {(['overview', 'activity', 'comparison'] as const).map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)} style={{
            flex: 1, padding: '10px', borderRadius: '8px', border: 'none', fontSize: '14px', fontWeight: '700', cursor: 'pointer',
            background: activeTab === tab ? 'white' : 'transparent', color: activeTab === tab ? '#6366F1' : '#6B7280',
            boxShadow: activeTab === tab ? '0 2px 8px rgba(0,0,0,0.08)' : 'none'
          }}>{tab.charAt(0).toUpperCase() + tab.slice(1)}</button>
        ))}
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))', gap: '16px' }}>
          {profiles.map(profile => (
            <div key={profile.id} onClick={() => setSelectedProfile(profile)} style={{
              background: 'white', borderRadius: '12px', border: `2px solid ${selectedProfile?.id === profile.id ? '#6366F1' : '#E5E7EB'}`,
              padding: '24px', cursor: 'pointer', transition: 'all 0.2s'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
                <div>
                  <h3 style={{ fontSize: '18px', fontWeight: '800', color: '#111827', margin: '0 0 4px' }}>{profile.name}</h3>
                  <a style={{ fontSize: '13px', color: '#6366F1', textDecoration: 'none' }}>{profile.website}</a>
                </div>
                <div style={{ fontSize: '12px', color: '#6B7280' }}>{new Date(profile.last_updated).toLocaleDateString()}</div>
              </div>

              <p style={{ fontSize: '13px', color: '#6B7280', marginBottom: '16px', lineHeight: '1.5' }}>{profile.description}</p>

              {/* Social Stats */}
              <div style={{ display: 'flex', gap: '12px', marginBottom: '16px' }}>
                {profile.social_stats.instagram_followers && (
                  <div style={{ fontSize: '12px', color: '#E1306C', fontWeight: '700' }}>IG: {formatNumber(profile.social_stats.instagram_followers)}</div>
                )}
                {profile.social_stats.linkedin_followers && (
                  <div style={{ fontSize: '12px', color: '#0077B5', fontWeight: '700' }}>LI: {formatNumber(profile.social_stats.linkedin_followers)}</div>
                )}
                {profile.social_stats.twitter_followers && (
                  <div style={{ fontSize: '12px', color: '#1DA1F2', fontWeight: '700' }}>X: {formatNumber(profile.social_stats.twitter_followers)}</div>
                )}
              </div>

              {/* Strengths & Weaknesses */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '16px' }}>
                <div>
                  <div style={{ fontSize: '11px', fontWeight: '700', color: '#10B981', marginBottom: '4px' }}>STRENGTHS</div>
                  {profile.strengths.map((s, i) => (
                    <div key={i} style={{ fontSize: '12px', color: '#374151', marginBottom: '2px' }}>+ {s}</div>
                  ))}
                </div>
                <div>
                  <div style={{ fontSize: '11px', fontWeight: '700', color: '#EF4444', marginBottom: '4px' }}>WEAKNESSES</div>
                  {profile.weaknesses.map((w, i) => (
                    <div key={i} style={{ fontSize: '12px', color: '#374151', marginBottom: '2px' }}>- {w}</div>
                  ))}
                </div>
              </div>

              {/* Recent Activity */}
              {profile.recent_moves.length > 0 && (
                <div style={{ borderTop: '1px solid #E5E7EB', paddingTop: '12px' }}>
                  <div style={{ fontSize: '11px', fontWeight: '700', color: '#6B7280', marginBottom: '8px' }}>RECENT ACTIVITY</div>
                  {profile.recent_moves.slice(0, 2).map((move, i) => (
                    <div key={i} style={{ display: 'flex', gap: '8px', alignItems: 'flex-start', marginBottom: '6px' }}>
                      <span style={{ fontSize: '13px', color: IMPACT_COLORS[move.impact], fontWeight: '700' }} dangerouslySetInnerHTML={{ __html: ACTIVITY_ICONS[move.type] || '&#9679;' }} />
                      <div>
                        <div style={{ fontSize: '13px', fontWeight: '600', color: '#111827' }}>{move.title}</div>
                        <div style={{ fontSize: '11px', color: '#6B7280' }}>{new Date(move.detected_at).toLocaleDateString()}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div style={{ marginTop: '12px', fontSize: '12px', color: '#6B7280' }}>
                Posts: ~{profile.content_frequency.posts_per_week}/week across {profile.content_frequency.platforms_active.join(', ')}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Activity Feed Tab */}
      {activeTab === 'activity' && (
        <div style={{ background: 'white', borderRadius: '12px', border: '2px solid #E5E7EB', padding: '20px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: '700', marginBottom: '20px', color: '#111827' }}>Activity Feed</h3>
          {allActivities.length === 0 ? (
            <p style={{ color: '#9CA3AF', textAlign: 'center', padding: '40px' }}>No competitor activities tracked yet.</p>
          ) : (
            allActivities.map((activity, i) => (
              <div key={i} style={{ display: 'flex', gap: '16px', padding: '16px 0', borderBottom: i < allActivities.length - 1 ? '1px solid #F3F4F6' : 'none' }}>
                <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: IMPACT_COLORS[activity.impact] + '20', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '18px', flexShrink: 0 }}
                  dangerouslySetInnerHTML={{ __html: ACTIVITY_ICONS[activity.type] || '&#9679;' }} />
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                    <span style={{ fontSize: '14px', fontWeight: '700', color: '#111827' }}>{(activity as any).competitor_name}</span>
                    <span style={{ fontSize: '12px', fontWeight: '600', padding: '2px 8px', borderRadius: '10px', background: IMPACT_COLORS[activity.impact] + '20', color: IMPACT_COLORS[activity.impact] }}>{activity.impact} impact</span>
                  </div>
                  <div style={{ fontSize: '14px', fontWeight: '600', color: '#374151', marginBottom: '2px' }}>{activity.title}</div>
                  <div style={{ fontSize: '13px', color: '#6B7280' }}>{activity.description}</div>
                  {activity.action_needed && (
                    <div style={{ marginTop: '8px', padding: '8px 12px', background: '#FEF3C7', borderRadius: '6px', fontSize: '13px', color: '#92400E', fontWeight: '600' }}>
                      Action: {activity.action_needed}
                    </div>
                  )}
                  <div style={{ fontSize: '11px', color: '#9CA3AF', marginTop: '4px' }}>{new Date(activity.detected_at).toLocaleDateString()}</div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Comparison Tab */}
      {activeTab === 'comparison' && (
        <div style={{ background: 'white', borderRadius: '12px', border: '2px solid #E5E7EB', overflow: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '600px' }}>
            <thead>
              <tr style={{ background: '#F9FAFB' }}>
                <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '13px', fontWeight: '700', color: '#6B7280' }}>Metric</th>
                <th style={{ padding: '12px 16px', textAlign: 'center', fontSize: '13px', fontWeight: '700', color: '#6366F1' }}>{brandName || 'You'}</th>
                {profiles.map(p => (
                  <th key={p.id} style={{ padding: '12px 16px', textAlign: 'center', fontSize: '13px', fontWeight: '700', color: '#374151' }}>{p.name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[
                { metric: 'Instagram Followers', you: '-', getData: (p: CompetitorProfile) => formatNumber(p.social_stats.instagram_followers || 0) },
                { metric: 'LinkedIn Followers', you: '-', getData: (p: CompetitorProfile) => formatNumber(p.social_stats.linkedin_followers || 0) },
                { metric: 'Twitter Followers', you: '-', getData: (p: CompetitorProfile) => formatNumber(p.social_stats.twitter_followers || 0) },
                { metric: 'Posts/Week', you: '-', getData: (p: CompetitorProfile) => p.content_frequency.posts_per_week.toString() },
                { metric: 'Platforms Active', you: '-', getData: (p: CompetitorProfile) => p.content_frequency.platforms_active.length.toString() },
                { metric: 'Strengths', you: '-', getData: (p: CompetitorProfile) => p.strengths.length.toString() },
                { metric: 'Weaknesses', you: '-', getData: (p: CompetitorProfile) => p.weaknesses.length.toString() },
              ].map((row, i) => (
                <tr key={i} style={{ borderTop: '1px solid #F3F4F6' }}>
                  <td style={{ padding: '10px 16px', fontSize: '14px', fontWeight: '600', color: '#374151' }}>{row.metric}</td>
                  <td style={{ padding: '10px 16px', textAlign: 'center', fontSize: '14px', fontWeight: '700', color: '#6366F1' }}>{row.you}</td>
                  {profiles.map(p => (
                    <td key={p.id} style={{ padding: '10px 16px', textAlign: 'center', fontSize: '14px', color: '#374151' }}>{row.getData(p)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <div style={{ padding: '16px', textAlign: 'center', color: '#9CA3AF', fontSize: '13px' }}>
            Connect your social accounts to auto-populate the "You" column with real data
          </div>
        </div>
      )}

      {/* Add Competitor Modal */}
      {showAddCompetitor && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div style={{ background: 'white', borderRadius: '16px', padding: '32px', width: '450px', maxWidth: '90vw' }}>
            <h3 style={{ fontSize: '20px', fontWeight: '800', marginBottom: '20px' }}>Add Competitor</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <input value={newCompetitor.name} onChange={e => setNewCompetitor(p => ({ ...p, name: e.target.value }))} placeholder="Competitor Name *" style={{ padding: '10px', borderRadius: '8px', border: '2px solid #E5E7EB' }} />
              <input value={newCompetitor.website} onChange={e => setNewCompetitor(p => ({ ...p, website: e.target.value }))} placeholder="Website URL" style={{ padding: '10px', borderRadius: '8px', border: '2px solid #E5E7EB' }} />
              <textarea value={newCompetitor.description} onChange={e => setNewCompetitor(p => ({ ...p, description: e.target.value }))} placeholder="Description..." rows={3} style={{ padding: '10px', borderRadius: '8px', border: '2px solid #E5E7EB', resize: 'vertical' }} />
              <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                <button onClick={() => setShowAddCompetitor(false)} style={{ padding: '10px 20px', borderRadius: '8px', border: '2px solid #E5E7EB', background: 'white', cursor: 'pointer', fontWeight: '600' }}>Cancel</button>
                <button onClick={addCompetitor} style={{ padding: '10px 20px', borderRadius: '8px', border: 'none', background: '#6366F1', color: 'white', cursor: 'pointer', fontWeight: '700' }}>Add</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CompetitorMonitor;
