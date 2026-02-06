import React, { useState, useEffect } from 'react';
import type { ScheduledPost } from '../types';

interface SchedulingQueueProps {
  strategyId: string | null;
  brandName: string;
  onBack: () => void;
}

const generateId = () => Math.random().toString(36).substring(2, 11);
const CHANNELS = ['Instagram', 'LinkedIn', 'Twitter', 'YouTube', 'Blog', 'Email'];
const CHANNEL_COLORS: Record<string, string> = {
  Instagram: '#E1306C', LinkedIn: '#0077B5', Twitter: '#1DA1F2', YouTube: '#FF0000', Blog: '#10B981', Email: '#F59E0B'
};

const OPTIMAL_TIMES: Record<string, string[]> = {
  Instagram: ['9:00 AM', '12:00 PM', '7:00 PM'],
  LinkedIn: ['8:00 AM', '10:00 AM', '5:00 PM'],
  Twitter: ['8:00 AM', '12:00 PM', '5:00 PM', '9:00 PM'],
  YouTube: ['2:00 PM', '5:00 PM'],
  Blog: ['10:00 AM'],
  Email: ['6:00 AM', '10:00 AM', '2:00 PM'],
};

const SchedulingQueue: React.FC<SchedulingQueueProps> = ({ strategyId, brandName, onBack }) => {
  const [posts, setPosts] = useState<ScheduledPost[]>([]);
  const [viewMode, setViewMode] = useState<'queue' | 'calendar'>('queue');
  const [selectedWeek, setSelectedWeek] = useState(0);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [newPost, setNewPost] = useState({ channel: 'Instagram', content_preview: '', scheduled_time: '', auto_publish: false });

  useEffect(() => {
    const saved = localStorage.getItem(`mm_schedule_${strategyId}`);
    if (saved) {
      setPosts(JSON.parse(saved));
    } else {
      setPosts(generateSampleSchedule());
    }
  }, [strategyId]);

  useEffect(() => {
    if (posts.length > 0 && strategyId) {
      localStorage.setItem(`mm_schedule_${strategyId}`, JSON.stringify(posts));
    }
  }, [posts, strategyId]);

  const generateSampleSchedule = (): ScheduledPost[] => {
    const schedule: ScheduledPost[] = [];
    const baseDate = new Date();
    for (let day = 0; day < 28; day++) {
      const date = new Date(baseDate);
      date.setDate(date.getDate() + day);
      const postsPerDay = Math.floor(Math.random() * 3) + 1;
      for (let p = 0; p < postsPerDay; p++) {
        const channel = CHANNELS[Math.floor(Math.random() * 4)]; // Focus on first 4
        const times = OPTIMAL_TIMES[channel] || ['10:00 AM'];
        const time = times[Math.floor(Math.random() * times.length)];
        const hour = parseInt(time) + (time.includes('PM') && !time.includes('12') ? 12 : 0);
        date.setHours(hour, 0, 0, 0);

        schedule.push({
          id: generateId(), content_id: generateId(), channel,
          scheduled_time: date.toISOString(), timezone: 'America/New_York',
          status: day < 0 ? 'published' : day < 2 ? 'scheduled' : 'queued',
          content_preview: getContentPreview(channel, day),
          auto_publish: false,
          engagement_prediction: {
            estimated_reach: Math.floor(Math.random() * 5000) + 500,
            best_time_score: Math.floor(Math.random() * 30) + 70,
            audience_overlap: Math.floor(Math.random() * 20) + 10
          }
        });
      }
    }
    return schedule.sort((a, b) => new Date(a.scheduled_time).getTime() - new Date(b.scheduled_time).getTime());
  };

  const addScheduledPost = () => {
    if (!newPost.content_preview || !newPost.scheduled_time) return;
    const post: ScheduledPost = {
      id: generateId(), content_id: generateId(), channel: newPost.channel,
      scheduled_time: new Date(newPost.scheduled_time).toISOString(), timezone: 'America/New_York',
      status: 'queued', content_preview: newPost.content_preview, auto_publish: newPost.auto_publish,
      engagement_prediction: { estimated_reach: Math.floor(Math.random() * 3000) + 500, best_time_score: Math.floor(Math.random() * 30) + 60, audience_overlap: 0 }
    };
    setPosts(prev => [...prev, post].sort((a, b) => new Date(a.scheduled_time).getTime() - new Date(b.scheduled_time).getTime()));
    setShowScheduleModal(false);
    setNewPost({ channel: 'Instagram', content_preview: '', scheduled_time: '', auto_publish: false });
  };

  const updatePostStatus = (id: string, status: ScheduledPost['status']) => {
    setPosts(prev => prev.map(p => p.id === id ? { ...p, status } : p));
  };

  const removePost = (id: string) => {
    setPosts(prev => prev.filter(p => p.id !== id));
  };

  // Group by date for calendar view
  const getWeekDates = (weekOffset: number) => {
    const dates = [];
    const start = new Date();
    start.setDate(start.getDate() + weekOffset * 7 - start.getDay() + 1);
    for (let i = 0; i < 7; i++) {
      const d = new Date(start);
      d.setDate(d.getDate() + i);
      dates.push(d);
    }
    return dates;
  };

  const weekDates = getWeekDates(selectedWeek);
  const statusColors: Record<string, string> = { queued: '#6B7280', scheduled: '#6366F1', publishing: '#F59E0B', published: '#10B981', failed: '#EF4444' };

  const queuedPosts = posts.filter(p => p.status === 'queued' || p.status === 'scheduled');
  const upcomingToday = posts.filter(p => {
    const d = new Date(p.scheduled_time);
    const now = new Date();
    return d.toDateString() === now.toDateString() && p.status !== 'published';
  });

  return (
    <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '20px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <div>
          <button onClick={onBack} style={{ background: 'none', border: 'none', color: '#6366F1', cursor: 'pointer', fontWeight: '600', marginBottom: '8px', fontSize: '14px' }}>← Back to Command Center</button>
          <h1 style={{ fontSize: '28px', fontWeight: '800', color: '#111827', margin: 0 }}>Scheduling Queue</h1>
          <p style={{ color: '#6B7280', margin: '4px 0 0' }}>{brandName} - Schedule, queue, and publish content</p>
        </div>
        <button onClick={() => setShowScheduleModal(true)} style={{ background: '#6366F1', color: 'white', border: 'none', padding: '12px 24px', borderRadius: '10px', fontWeight: '700', cursor: 'pointer' }}>+ Schedule Post</button>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px', marginBottom: '24px' }}>
        <div style={{ background: 'white', borderRadius: '12px', padding: '20px', border: '2px solid #E5E7EB' }}>
          <div style={{ fontSize: '13px', color: '#6B7280', fontWeight: '600' }}>In Queue</div>
          <div style={{ fontSize: '28px', fontWeight: '800', color: '#6366F1' }}>{queuedPosts.length}</div>
        </div>
        <div style={{ background: 'white', borderRadius: '12px', padding: '20px', border: '2px solid #E5E7EB' }}>
          <div style={{ fontSize: '13px', color: '#6B7280', fontWeight: '600' }}>Today</div>
          <div style={{ fontSize: '28px', fontWeight: '800', color: '#F59E0B' }}>{upcomingToday.length}</div>
        </div>
        <div style={{ background: 'white', borderRadius: '12px', padding: '20px', border: '2px solid #E5E7EB' }}>
          <div style={{ fontSize: '13px', color: '#6B7280', fontWeight: '600' }}>Published</div>
          <div style={{ fontSize: '28px', fontWeight: '800', color: '#10B981' }}>{posts.filter(p => p.status === 'published').length}</div>
        </div>
        <div style={{ background: 'white', borderRadius: '12px', padding: '20px', border: '2px solid #E5E7EB' }}>
          <div style={{ fontSize: '13px', color: '#6B7280', fontWeight: '600' }}>This Week</div>
          <div style={{ fontSize: '28px', fontWeight: '800', color: '#374151' }}>{posts.filter(p => { const d = new Date(p.scheduled_time); const now = new Date(); const weekEnd = new Date(now); weekEnd.setDate(weekEnd.getDate() + 7); return d >= now && d <= weekEnd; }).length}</div>
        </div>
      </div>

      {/* View Toggle */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <div style={{ display: 'flex', gap: '4px', background: '#F3F4F6', borderRadius: '8px', padding: '3px' }}>
          {(['queue', 'calendar'] as const).map(mode => (
            <button key={mode} onClick={() => setViewMode(mode)} style={{
              padding: '8px 16px', borderRadius: '6px', border: 'none', fontSize: '13px', fontWeight: '700', cursor: 'pointer',
              background: viewMode === mode ? 'white' : 'transparent', color: viewMode === mode ? '#6366F1' : '#6B7280'
            }}>{mode === 'queue' ? 'Queue View' : 'Calendar View'}</button>
          ))}
        </div>
        {viewMode === 'calendar' && (
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <button onClick={() => setSelectedWeek(w => w - 1)} style={{ background: '#F3F4F6', border: 'none', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer', fontWeight: '700' }}>←</button>
            <span style={{ fontSize: '14px', fontWeight: '600', color: '#374151' }}>
              {weekDates[0].toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - {weekDates[6].toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
            </span>
            <button onClick={() => setSelectedWeek(w => w + 1)} style={{ background: '#F3F4F6', border: 'none', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer', fontWeight: '700' }}>→</button>
          </div>
        )}
      </div>

      {/* Queue View */}
      {viewMode === 'queue' && (
        <div style={{ background: 'white', borderRadius: '12px', border: '2px solid #E5E7EB' }}>
          {queuedPosts.length === 0 ? (
            <div style={{ padding: '60px', textAlign: 'center', color: '#9CA3AF' }}>
              <div style={{ fontSize: '48px', marginBottom: '12px' }}>&#128197;</div>
              <p>No posts in queue. Click "Schedule Post" to add content.</p>
            </div>
          ) : (
            queuedPosts.map((post, i) => (
              <div key={post.id} style={{ display: 'flex', alignItems: 'center', gap: '16px', padding: '16px 20px', borderBottom: i < queuedPosts.length - 1 ? '1px solid #F3F4F6' : 'none' }}>
                <div style={{ width: '4px', height: '50px', borderRadius: '2px', background: CHANNEL_COLORS[post.channel] || '#6B7280' }} />
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                    <span style={{ fontSize: '12px', fontWeight: '700', color: CHANNEL_COLORS[post.channel], textTransform: 'uppercase' }}>{post.channel}</span>
                    <span style={{ fontSize: '12px', fontWeight: '600', color: statusColors[post.status], background: statusColors[post.status] + '20', padding: '1px 8px', borderRadius: '10px' }}>{post.status}</span>
                  </div>
                  <div style={{ fontSize: '14px', color: '#111827', marginBottom: '2px' }}>{post.content_preview.substring(0, 100)}{post.content_preview.length > 100 ? '...' : ''}</div>
                  <div style={{ fontSize: '12px', color: '#6B7280' }}>
                    {new Date(post.scheduled_time).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })} at {new Date(post.scheduled_time).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
                  </div>
                </div>
                {post.engagement_prediction && (
                  <div style={{ textAlign: 'right', minWidth: '120px' }}>
                    <div style={{ fontSize: '14px', fontWeight: '700', color: '#6366F1' }}>~{post.engagement_prediction.estimated_reach.toLocaleString()} reach</div>
                    <div style={{ fontSize: '11px', color: '#6B7280' }}>Best time score: {post.engagement_prediction.best_time_score}%</div>
                  </div>
                )}
                <div style={{ display: 'flex', gap: '6px' }}>
                  {post.status === 'queued' && (
                    <button onClick={() => updatePostStatus(post.id, 'scheduled')} style={{ background: '#6366F1', color: 'white', border: 'none', padding: '6px 12px', borderRadius: '6px', fontSize: '12px', fontWeight: '700', cursor: 'pointer' }}>Schedule</button>
                  )}
                  {post.status === 'scheduled' && (
                    <button onClick={() => updatePostStatus(post.id, 'published')} style={{ background: '#10B981', color: 'white', border: 'none', padding: '6px 12px', borderRadius: '6px', fontSize: '12px', fontWeight: '700', cursor: 'pointer' }}>Publish</button>
                  )}
                  <button onClick={() => removePost(post.id)} style={{ background: '#FEE2E2', color: '#EF4444', border: 'none', padding: '6px 12px', borderRadius: '6px', fontSize: '12px', fontWeight: '700', cursor: 'pointer' }}>Remove</button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Calendar View */}
      {viewMode === 'calendar' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '8px' }}>
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day => (
            <div key={day} style={{ textAlign: 'center', fontSize: '12px', fontWeight: '700', color: '#6B7280', padding: '8px' }}>{day}</div>
          ))}
          {weekDates.map((date, i) => {
            const dayPosts = posts.filter(p => new Date(p.scheduled_time).toDateString() === date.toDateString());
            const isToday = date.toDateString() === new Date().toDateString();
            return (
              <div key={i} style={{
                background: isToday ? '#EEF2FF' : 'white', borderRadius: '10px',
                border: `2px solid ${isToday ? '#6366F1' : '#E5E7EB'}`, padding: '12px', minHeight: '140px'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <span style={{ fontSize: '16px', fontWeight: '800', color: isToday ? '#6366F1' : '#111827' }}>{date.getDate()}</span>
                  <span style={{ fontSize: '11px', color: '#6B7280' }}>{dayPosts.length} posts</span>
                </div>
                {dayPosts.map(post => (
                  <div key={post.id} style={{
                    padding: '6px 8px', borderRadius: '6px', marginBottom: '4px', cursor: 'pointer',
                    background: CHANNEL_COLORS[post.channel] + '15', borderLeft: `3px solid ${CHANNEL_COLORS[post.channel]}`
                  }}>
                    <div style={{ fontSize: '11px', fontWeight: '700', color: CHANNEL_COLORS[post.channel] }}>{post.channel}</div>
                    <div style={{ fontSize: '11px', color: '#374151', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {post.content_preview.substring(0, 30)}...
                    </div>
                    <div style={{ fontSize: '10px', color: '#6B7280' }}>{new Date(post.scheduled_time).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}</div>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      )}

      {/* Schedule Modal */}
      {showScheduleModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div style={{ background: 'white', borderRadius: '16px', padding: '32px', width: '500px', maxWidth: '90vw' }}>
            <h3 style={{ fontSize: '20px', fontWeight: '800', marginBottom: '20px' }}>Schedule New Post</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <select value={newPost.channel} onChange={e => setNewPost(p => ({ ...p, channel: e.target.value }))} style={{ padding: '10px', borderRadius: '8px', border: '2px solid #E5E7EB' }}>
                {CHANNELS.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
              <textarea value={newPost.content_preview} onChange={e => setNewPost(p => ({ ...p, content_preview: e.target.value }))} placeholder="Post content..." rows={4} style={{ padding: '10px', borderRadius: '8px', border: '2px solid #E5E7EB', resize: 'vertical' }} />
              <input type="datetime-local" value={newPost.scheduled_time} onChange={e => setNewPost(p => ({ ...p, scheduled_time: e.target.value }))} style={{ padding: '10px', borderRadius: '8px', border: '2px solid #E5E7EB' }} />
              <div style={{ fontSize: '12px', color: '#6B7280' }}>
                Best times for {newPost.channel}: {(OPTIMAL_TIMES[newPost.channel] || []).join(', ')}
              </div>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                <input type="checkbox" checked={newPost.auto_publish} onChange={e => setNewPost(p => ({ ...p, auto_publish: e.target.checked }))} />
                <span style={{ fontSize: '14px', color: '#374151' }}>Auto-publish at scheduled time</span>
              </label>
              <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                <button onClick={() => setShowScheduleModal(false)} style={{ padding: '10px 20px', borderRadius: '8px', border: '2px solid #E5E7EB', background: 'white', cursor: 'pointer', fontWeight: '600' }}>Cancel</button>
                <button onClick={addScheduledPost} style={{ padding: '10px 20px', borderRadius: '8px', border: 'none', background: '#6366F1', color: 'white', cursor: 'pointer', fontWeight: '700' }}>Schedule</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

function getContentPreview(channel: string, dayIndex: number): string {
  const previews: Record<string, string[]> = {
    Instagram: ['Behind the scenes of our product development journey', 'Customer success story spotlight', '5 tips to boost your productivity', 'New feature announcement with demo', 'Team culture highlight reel'],
    LinkedIn: ['Thought leadership: The future of our industry', 'Case study: How we helped a client achieve 3x growth', 'Lessons learned from scaling a startup', 'Industry trends analysis for 2026'],
    Twitter: ['Quick tip: Here\'s how to get more from your workflow', 'Thread: 7 mistakes most startups make', 'Our take on the latest industry news', 'Poll: What\'s your biggest challenge right now?'],
    YouTube: ['Full product walkthrough tutorial', 'Interview with industry expert', 'Weekly tips and tricks compilation', 'Customer testimonial video'],
  };
  const channelPreviews = previews[channel] || ['Content post'];
  return channelPreviews[dayIndex % channelPreviews.length];
}

export default SchedulingQueue;
