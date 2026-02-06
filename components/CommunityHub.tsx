import React, { useState, useEffect } from 'react';
import type { CommunityTask, InfluencerProfile } from '../types';

interface CommunityHubProps {
  strategyId: string | null;
  brandName: string;
  onBack: () => void;
}

const generateId = () => Math.random().toString(36).substring(2, 11);

const PLATFORMS = ['Instagram', 'LinkedIn', 'Twitter', 'Reddit', 'Discord', 'YouTube', 'Facebook Groups'];
const TASK_TYPES: CommunityTask['task_type'][] = ['respond_comment', 'engage_post', 'share_content', 'join_discussion', 'dm_outreach', 'review_mention'];
const TASK_LABELS: Record<string, string> = {
  respond_comment: 'Respond to Comment', engage_post: 'Engage with Post', share_content: 'Share Content',
  join_discussion: 'Join Discussion', dm_outreach: 'DM Outreach', review_mention: 'Review Mention'
};
const PRIORITY_COLORS: Record<string, string> = { low: '#10B981', medium: '#F59E0B', high: '#EF4444' };

const CommunityHub: React.FC<CommunityHubProps> = ({ strategyId, brandName, onBack }) => {
  const [tasks, setTasks] = useState<CommunityTask[]>([]);
  const [influencers, setInfluencers] = useState<InfluencerProfile[]>([]);
  const [activeTab, setActiveTab] = useState<'tasks' | 'influencers' | 'templates'>('tasks');
  const [filterPlatform, setFilterPlatform] = useState<string>('all');
  const [showAddTask, setShowAddTask] = useState(false);
  const [showAddInfluencer, setShowAddInfluencer] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem(`mm_community_${strategyId}`);
    if (saved) {
      const data = JSON.parse(saved);
      setTasks(data.tasks || []);
      setInfluencers(data.influencers || []);
    } else {
      setTasks(generateSampleTasks());
      setInfluencers(generateSampleInfluencers());
    }
  }, [strategyId]);

  useEffect(() => {
    if (strategyId) {
      localStorage.setItem(`mm_community_${strategyId}`, JSON.stringify({ tasks, influencers }));
    }
  }, [tasks, influencers, strategyId]);

  const generateSampleTasks = (): CommunityTask[] => [
    { id: generateId(), platform: 'Instagram', task_type: 'respond_comment', title: 'Reply to product question', description: 'User asked about pricing on latest post', priority: 'high', suggested_response: 'Thanks for your interest! Our pricing starts at $X/mo. Check the link in our bio for full details.', status: 'pending', due_date: new Date().toISOString() },
    { id: generateId(), platform: 'LinkedIn', task_type: 'engage_post', title: 'Comment on industry thread', description: 'Trending post about AI in marketing - add thoughtful comment', priority: 'medium', status: 'pending' },
    { id: generateId(), platform: 'Twitter', task_type: 'share_content', title: 'Retweet customer testimonial', description: 'Customer posted positive feedback - share and amplify', priority: 'low', status: 'pending' },
    { id: generateId(), platform: 'Reddit', task_type: 'join_discussion', title: 'Answer question in r/marketing', description: 'Someone asking for tool recommendations - relevant thread', priority: 'high', suggested_response: 'Great question! When I was looking for a solution, I found...', status: 'pending' },
    { id: generateId(), platform: 'LinkedIn', task_type: 'dm_outreach', title: 'Connect with potential partner', description: 'CEO of complementary product liked our post', priority: 'medium', status: 'in_progress' },
    { id: generateId(), platform: 'Instagram', task_type: 'review_mention', title: 'Check brand mention in story', description: 'Influencer tagged us in their story', priority: 'high', status: 'pending' },
    { id: generateId(), platform: 'Discord', task_type: 'join_discussion', title: 'Answer community question', description: 'Member asked for best practices', priority: 'low', suggested_response: 'Here are 3 tips that work well...', status: 'completed', completed_at: new Date().toISOString() },
  ];

  const generateSampleInfluencers = (): InfluencerProfile[] => [
    { id: generateId(), name: 'Alex Marketing', handle: '@alexmarketing', platform: 'Instagram', followers: 45000, engagement_rate: 4.2, relevance_score: 92, niche: 'Marketing', contact_status: 'identified' },
    { id: generateId(), name: 'Sarah Growth', handle: '@sarahgrowth', platform: 'LinkedIn', followers: 32000, engagement_rate: 3.8, relevance_score: 88, niche: 'Growth Hacking', contact_status: 'contacted' },
    { id: generateId(), name: 'Mike Tech', handle: '@miketech', platform: 'Twitter', followers: 78000, engagement_rate: 2.1, relevance_score: 75, niche: 'Tech', contact_status: 'responded' },
    { id: generateId(), name: 'Lisa Creator', handle: '@lisacreator', platform: 'YouTube', followers: 120000, engagement_rate: 5.5, relevance_score: 95, niche: 'SaaS', contact_status: 'collaborating' },
    { id: generateId(), name: 'David Startup', handle: '@davidstartup', platform: 'Instagram', followers: 25000, engagement_rate: 6.1, relevance_score: 82, niche: 'Startups', contact_status: 'identified' },
  ];

  const updateTaskStatus = (id: string, status: CommunityTask['status']) => {
    setTasks(prev => prev.map(t => t.id === id ? { ...t, status, completed_at: status === 'completed' ? new Date().toISOString() : undefined } : t));
  };

  const filteredTasks = tasks.filter(t => filterPlatform === 'all' || t.platform === filterPlatform);
  const pendingTasks = filteredTasks.filter(t => t.status === 'pending');
  const inProgressTasks = filteredTasks.filter(t => t.status === 'in_progress');
  const completedTasks = filteredTasks.filter(t => t.status === 'completed');

  const CONTACT_COLORS: Record<string, string> = {
    identified: '#6B7280', contacted: '#F59E0B', responded: '#6366F1', collaborating: '#10B981', declined: '#EF4444'
  };

  const responseTemplates = [
    { title: 'Thank You Reply', template: "Thanks so much for your kind words! We're thrilled to hear that [product] has been helpful. If you ever need anything, don't hesitate to reach out!" },
    { title: 'Question Response', template: "Great question! [Answer here]. Feel free to DM us if you'd like more details. We're always happy to help!" },
    { title: 'Feature Request', template: "We love this suggestion! We've added it to our roadmap. Would you mind sharing a bit more about your use case? It helps us prioritize." },
    { title: 'Negative Feedback', template: "We're sorry to hear about your experience. We take this feedback seriously. Could you DM us the details? We'd love to make this right." },
    { title: 'Collaboration DM', template: "Hi [Name]! We've been following your content on [topic] and love what you're doing. Would you be open to exploring a collaboration? We think our audiences would benefit from it." },
    { title: 'Community Welcome', template: "Welcome to the community! We're excited to have you here. Check out [resource] to get started, and don't hesitate to ask questions!" },
  ];

  return (
    <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '20px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <div>
          <button onClick={onBack} style={{ background: 'none', border: 'none', color: '#6366F1', cursor: 'pointer', fontWeight: '600', marginBottom: '8px', fontSize: '14px' }}>← Back to Command Center</button>
          <h1 style={{ fontSize: '28px', fontWeight: '800', color: '#111827', margin: 0 }}>Community Hub</h1>
          <p style={{ color: '#6B7280', margin: '4px 0 0' }}>{brandName} - Engage, respond, build relationships</p>
        </div>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px', marginBottom: '24px' }}>
        <div style={{ background: 'white', borderRadius: '12px', padding: '20px', border: '2px solid #E5E7EB' }}>
          <div style={{ fontSize: '13px', color: '#6B7280', fontWeight: '600' }}>Pending Tasks</div>
          <div style={{ fontSize: '28px', fontWeight: '800', color: '#EF4444' }}>{tasks.filter(t => t.status === 'pending').length}</div>
        </div>
        <div style={{ background: 'white', borderRadius: '12px', padding: '20px', border: '2px solid #E5E7EB' }}>
          <div style={{ fontSize: '13px', color: '#6B7280', fontWeight: '600' }}>Completed Today</div>
          <div style={{ fontSize: '28px', fontWeight: '800', color: '#10B981' }}>{tasks.filter(t => t.status === 'completed' && t.completed_at && new Date(t.completed_at).toDateString() === new Date().toDateString()).length}</div>
        </div>
        <div style={{ background: 'white', borderRadius: '12px', padding: '20px', border: '2px solid #E5E7EB' }}>
          <div style={{ fontSize: '13px', color: '#6B7280', fontWeight: '600' }}>Influencers Tracked</div>
          <div style={{ fontSize: '28px', fontWeight: '800', color: '#6366F1' }}>{influencers.length}</div>
        </div>
        <div style={{ background: 'white', borderRadius: '12px', padding: '20px', border: '2px solid #E5E7EB' }}>
          <div style={{ fontSize: '13px', color: '#6B7280', fontWeight: '600' }}>Active Collabs</div>
          <div style={{ fontSize: '28px', fontWeight: '800', color: '#8B5CF6' }}>{influencers.filter(i => i.contact_status === 'collaborating').length}</div>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '4px', marginBottom: '24px', background: '#F3F4F6', borderRadius: '10px', padding: '4px' }}>
        {(['tasks', 'influencers', 'templates'] as const).map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)} style={{
            flex: 1, padding: '10px', borderRadius: '8px', border: 'none', fontSize: '14px', fontWeight: '700', cursor: 'pointer',
            background: activeTab === tab ? 'white' : 'transparent', color: activeTab === tab ? '#6366F1' : '#6B7280',
            boxShadow: activeTab === tab ? '0 2px 8px rgba(0,0,0,0.08)' : 'none'
          }}>{tab === 'tasks' ? 'Engagement Tasks' : tab === 'influencers' ? 'Influencers' : 'Response Templates'}</button>
        ))}
      </div>

      {/* Tasks Tab */}
      {activeTab === 'tasks' && (
        <div>
          <div style={{ display: 'flex', gap: '8px', marginBottom: '16px', flexWrap: 'wrap' }}>
            <select value={filterPlatform} onChange={e => setFilterPlatform(e.target.value)} style={{ padding: '8px 14px', borderRadius: '8px', border: '2px solid #E5E7EB', fontSize: '13px', fontWeight: '600' }}>
              <option value="all">All Platforms</option>
              {PLATFORMS.map(p => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>

          {/* Task Columns */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px' }}>
            {[{ title: 'Pending', items: pendingTasks, color: '#EF4444' }, { title: 'In Progress', items: inProgressTasks, color: '#F59E0B' }, { title: 'Completed', items: completedTasks, color: '#10B981' }].map(col => (
              <div key={col.title}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                  <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: col.color }} />
                  <span style={{ fontSize: '14px', fontWeight: '700', color: '#111827' }}>{col.title}</span>
                  <span style={{ fontSize: '12px', fontWeight: '600', color: '#6B7280', background: '#F3F4F6', padding: '2px 8px', borderRadius: '10px' }}>{col.items.length}</span>
                </div>
                {col.items.map(task => (
                  <div key={task.id} style={{ background: 'white', borderRadius: '10px', border: '2px solid #E5E7EB', padding: '14px', marginBottom: '8px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                      <span style={{ fontSize: '11px', fontWeight: '700', color: PRIORITY_COLORS[task.priority], textTransform: 'uppercase' }}>{task.priority}</span>
                      <span style={{ fontSize: '11px', fontWeight: '600', color: '#6B7280' }}>{task.platform}</span>
                    </div>
                    <div style={{ fontSize: '14px', fontWeight: '700', color: '#111827', marginBottom: '4px' }}>{task.title}</div>
                    <div style={{ fontSize: '12px', color: '#6B7280', marginBottom: '8px' }}>{task.description}</div>
                    {task.suggested_response && (
                      <div style={{ fontSize: '12px', color: '#6366F1', background: '#EEF2FF', padding: '8px', borderRadius: '6px', marginBottom: '8px', fontStyle: 'italic' }}>
                        Suggested: "{task.suggested_response.substring(0, 80)}..."
                      </div>
                    )}
                    <div style={{ display: 'flex', gap: '6px' }}>
                      {task.status === 'pending' && (
                        <button onClick={() => updateTaskStatus(task.id, 'in_progress')} style={{ background: '#F59E0B', color: 'white', border: 'none', padding: '4px 10px', borderRadius: '6px', fontSize: '11px', fontWeight: '700', cursor: 'pointer' }}>Start</button>
                      )}
                      {task.status !== 'completed' && (
                        <button onClick={() => updateTaskStatus(task.id, 'completed')} style={{ background: '#10B981', color: 'white', border: 'none', padding: '4px 10px', borderRadius: '6px', fontSize: '11px', fontWeight: '700', cursor: 'pointer' }}>Done</button>
                      )}
                      {task.status !== 'completed' && (
                        <button onClick={() => updateTaskStatus(task.id, 'skipped')} style={{ background: '#F3F4F6', color: '#6B7280', border: 'none', padding: '4px 10px', borderRadius: '6px', fontSize: '11px', fontWeight: '700', cursor: 'pointer' }}>Skip</button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Influencers Tab */}
      {activeTab === 'influencers' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '16px' }}>
            <button onClick={() => setShowAddInfluencer(true)} style={{ background: '#6366F1', color: 'white', border: 'none', padding: '10px 20px', borderRadius: '8px', fontWeight: '700', cursor: 'pointer' }}>+ Add Influencer</button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '12px' }}>
            {influencers.map(inf => (
              <div key={inf.id} style={{ background: 'white', borderRadius: '12px', border: '2px solid #E5E7EB', padding: '20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                  <div>
                    <div style={{ fontSize: '16px', fontWeight: '700', color: '#111827' }}>{inf.name}</div>
                    <div style={{ fontSize: '13px', color: '#6366F1' }}>{inf.handle}</div>
                  </div>
                  <span style={{ fontSize: '11px', fontWeight: '700', color: CONTACT_COLORS[inf.contact_status], background: CONTACT_COLORS[inf.contact_status] + '20', padding: '3px 10px', borderRadius: '10px', textTransform: 'uppercase' }}>
                    {inf.contact_status}
                  </span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px', marginBottom: '12px' }}>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '16px', fontWeight: '800', color: '#111827' }}>{(inf.followers / 1000).toFixed(1)}K</div>
                    <div style={{ fontSize: '10px', color: '#6B7280' }}>followers</div>
                  </div>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '16px', fontWeight: '800', color: '#10B981' }}>{inf.engagement_rate}%</div>
                    <div style={{ fontSize: '10px', color: '#6B7280' }}>eng. rate</div>
                  </div>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '16px', fontWeight: '800', color: '#6366F1' }}>{inf.relevance_score}</div>
                    <div style={{ fontSize: '10px', color: '#6B7280' }}>relevance</div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '6px', fontSize: '12px' }}>
                  <span style={{ background: '#F3F4F6', padding: '3px 8px', borderRadius: '6px', color: '#374151' }}>{inf.platform}</span>
                  <span style={{ background: '#F3F4F6', padding: '3px 8px', borderRadius: '6px', color: '#374151' }}>{inf.niche}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Templates Tab */}
      {activeTab === 'templates' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))', gap: '12px' }}>
          {responseTemplates.map((tmpl, i) => (
            <div key={i} style={{ background: 'white', borderRadius: '12px', border: '2px solid #E5E7EB', padding: '20px' }}>
              <h4 style={{ fontSize: '15px', fontWeight: '700', color: '#111827', marginBottom: '8px' }}>{tmpl.title}</h4>
              <div style={{ fontSize: '13px', color: '#374151', lineHeight: '1.6', marginBottom: '12px', whiteSpace: 'pre-wrap' }}>{tmpl.template}</div>
              <button onClick={() => navigator.clipboard.writeText(tmpl.template)} style={{
                background: '#EEF2FF', color: '#6366F1', border: 'none', padding: '6px 14px', borderRadius: '6px',
                fontSize: '12px', fontWeight: '700', cursor: 'pointer'
              }}>Copy Template</button>
            </div>
          ))}
        </div>
      )}

      {/* Add Influencer Modal */}
      {showAddInfluencer && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div style={{ background: 'white', borderRadius: '16px', padding: '32px', width: '450px', maxWidth: '90vw' }}>
            <h3 style={{ fontSize: '20px', fontWeight: '800', marginBottom: '20px' }}>Add Influencer</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <input placeholder="Name *" style={{ padding: '10px', borderRadius: '8px', border: '2px solid #E5E7EB' }} id="inf-name" />
              <input placeholder="Handle (e.g., @username)" style={{ padding: '10px', borderRadius: '8px', border: '2px solid #E5E7EB' }} id="inf-handle" />
              <select style={{ padding: '10px', borderRadius: '8px', border: '2px solid #E5E7EB' }} id="inf-platform">
                {PLATFORMS.slice(0, 5).map(p => <option key={p} value={p}>{p}</option>)}
              </select>
              <input placeholder="Niche" style={{ padding: '10px', borderRadius: '8px', border: '2px solid #E5E7EB' }} id="inf-niche" />
              <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                <button onClick={() => setShowAddInfluencer(false)} style={{ padding: '10px 20px', borderRadius: '8px', border: '2px solid #E5E7EB', background: 'white', cursor: 'pointer', fontWeight: '600' }}>Cancel</button>
                <button onClick={() => {
                  const name = (document.getElementById('inf-name') as HTMLInputElement).value;
                  const handle = (document.getElementById('inf-handle') as HTMLInputElement).value;
                  const platform = (document.getElementById('inf-platform') as HTMLSelectElement).value;
                  const niche = (document.getElementById('inf-niche') as HTMLInputElement).value;
                  if (name) {
                    setInfluencers(prev => [...prev, {
                      id: generateId(), name, handle, platform, niche, followers: 0, engagement_rate: 0,
                      relevance_score: 50, contact_status: 'identified'
                    }]);
                    setShowAddInfluencer(false);
                  }
                }} style={{ padding: '10px 20px', borderRadius: '8px', border: 'none', background: '#6366F1', color: 'white', cursor: 'pointer', fontWeight: '700' }}>Add</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CommunityHub;
