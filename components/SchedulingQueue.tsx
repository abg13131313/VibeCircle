import React, { useState, useEffect, useCallback } from 'react';
import type { ScheduledPost } from '../types';
import { scheduler } from '../src/services/scheduler';
import { jobQueue } from '../src/services/jobQueue';
import type { Job } from '../src/services/jobQueue';
import { showToast } from './ToastNotification';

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

const PRIORITY_COLORS: Record<string, { bg: string; text: string; label: string; dot: string }> = {
  critical: { bg: '#FEE2E2', text: '#DC2626', label: 'Critical', dot: '🔴' },
  high:     { bg: '#FEF3C7', text: '#D97706', label: 'High',     dot: '🟡' },
  medium:   { bg: '#EDE9FE', text: '#7C3AED', label: 'Medium',   dot: '🔵' },
  low:      { bg: '#F0FDF4', text: '#16A34A', label: 'Low',      dot: '🟢' },
};

/** Infer publish priority from how soon the post is scheduled */
function inferPriority(scheduledTime: string): string {
  const msUntil = new Date(scheduledTime).getTime() - Date.now();
  if (msUntil <= 60 * 60 * 1000)       return 'critical'; // ≤ 1 hour
  if (msUntil <= 6 * 60 * 60 * 1000)  return 'high';     // ≤ 6 hours
  if (msUntil <= 24 * 60 * 60 * 1000) return 'medium';   // ≤ 24 hours
  return 'low';
}

const SchedulingQueue: React.FC<SchedulingQueueProps> = ({ strategyId, brandName, onBack }) => {
  const [posts, setPosts] = useState<ScheduledPost[]>([]);
  const [viewMode, setViewMode] = useState<'queue' | 'calendar'>('queue');
  const [selectedWeek, setSelectedWeek] = useState(0);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [newPost, setNewPost] = useState({ channel: 'Instagram', content_preview: '', scheduled_time: '', auto_publish: false });
  const [publishingPosts, setPublishingPosts] = useState<Set<string>>(new Set());
  const [schedulerStats, setSchedulerStats] = useState(scheduler.getStats());
  const [jobQueueStats, setJobQueueStats] = useState(jobQueue.getStats());
  const [failedJobs, setFailedJobs] = useState<Job[]>([]);
  const [retryingJobs, setRetryingJobs] = useState<Record<string, { attempt: number; max: number }>>({});
  // postId → channel label, for showing a brief "Completed" flash before the job disappears
  const [recentlyCompletedPosts, setRecentlyCompletedPosts] = useState<Record<string, string>>({});

  useEffect(() => {
    const saved = localStorage.getItem(`mm_schedule_${strategyId}`);
    if (saved) {
      setPosts(JSON.parse(saved));
    } else {
      setPosts([]);
    }
  }, [strategyId]);

  useEffect(() => {
    if (posts.length > 0 && strategyId) {
      localStorage.setItem(`mm_schedule_${strategyId}`, JSON.stringify(posts));
    }
  }, [posts, strategyId]);

  // Refresh stats every 5 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setSchedulerStats(scheduler.getStats());
      setJobQueueStats(jobQueue.getStats());
      setFailedJobs(jobQueue.getJobsByStatus('failed'));
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  // Listen to job queue events for toast notifications
  useEffect(() => {
    const handleJobEvent = (event: string, job: Job) => {
      if (event === 'job:completed' && job.type === 'publish_post') {
        const channel = (job.data as any)?.channel || 'social';
        const postId = (job.data as any)?.postId as string | undefined;
        showToast('success', `Post published to ${channel} successfully`);
        // Flash "Completed" badge on the post row, then remove after 5s
        if (postId) {
          setRecentlyCompletedPosts(prev => ({ ...prev, [postId]: channel }));
          setTimeout(() => {
            setRecentlyCompletedPosts(prev => {
              const next = { ...prev };
              delete next[postId];
              return next;
            });
          }, 5000);
        }
      }
      if (event === 'job:failed') {
        const channel = (job.data as any)?.channel || 'platform';
        showToast('error', `Failed to publish post to ${channel}: ${job.error || 'Unknown error'}`);
        setFailedJobs(jobQueue.getJobsByStatus('failed'));
      }
      if (event === 'job:retry') {
        setRetryingJobs(prev => ({
          ...prev,
          [job.id]: { attempt: job.retryCount, max: job.maxRetries },
        }));
        const channel = (job.data as any)?.channel || 'platform';
        showToast('warning', `Retrying post to ${channel} (attempt ${job.retryCount}/${job.maxRetries})…`);
      }
      if (event === 'job:cancelled') {
        showToast('info', 'Job cancelled');
      }
    };
    jobQueue.addEventListener(handleJobEvent);
    return () => jobQueue.removeEventListener(handleJobEvent);
  }, []);

  const addScheduledPost = () => {
    if (!newPost.content_preview || !newPost.scheduled_time) return;
    const post: ScheduledPost = {
      id: generateId(), content_id: generateId(), channel: newPost.channel,
      scheduled_time: new Date(newPost.scheduled_time).toISOString(), timezone: 'America/New_York',
      status: 'queued', content_preview: newPost.content_preview, auto_publish: newPost.auto_publish,
      engagement_prediction: { estimated_reach: Math.floor(Math.random() * 3000) + 500, best_time_score: Math.floor(Math.random() * 30) + 60, audience_overlap: 0 }
    };
    setPosts(prev => [...prev, post].sort((a, b) => new Date(a.scheduled_time).getTime() - new Date(b.scheduled_time).getTime()));

    if (newPost.auto_publish) {
      scheduler.schedulePost(post, async (postId) => {
        await publishPost(postId);
      });
    }

    setShowScheduleModal(false);
    setNewPost({ channel: 'Instagram', content_preview: '', scheduled_time: '', auto_publish: false });
    showToast('success', `Post scheduled for ${newPost.channel}`);
  };

  const updatePostStatus = (id: string, status: ScheduledPost['status']) => {
    setPosts(prev => prev.map(p => p.id === id ? { ...p, status } : p));
  };

  const removePost = (id: string) => {
    setPosts(prev => prev.filter(p => p.id !== id));
  };

  const publishPost = async (postId: string) => {
    const post = posts.find(p => p.id === postId);
    if (!post) return;

    setPublishingPosts(prev => new Set(prev).add(postId));
    updatePostStatus(postId, 'publishing');

    jobQueue.addJob('publish_post', {
      postId: post.id,
      channel: post.channel,
      content: post.content_preview,
    }, {
      priority: 'high',
      maxRetries: 3,
    });

    setTimeout(() => {
      updatePostStatus(postId, 'published');
      setPublishingPosts(prev => {
        const next = new Set(prev);
        next.delete(postId);
        return next;
      });
      showToast('success', `Post published to ${post.channel}`);
    }, 3000);
  };

  const handlePublishNow = (postId: string) => {
    const post = posts.find(p => p.id === postId);
    if (!post) return;
    const confirmed = window.confirm(
      `Publish this post to ${post.channel} now?\n\n"${post.content_preview.substring(0, 100)}..."`
    );
    if (confirmed) {
      publishPost(postId);
    }
  };

  const handleCancelJob = useCallback((jobId: string) => {
    const cancelled = jobQueue.cancelJob(jobId);
    if (cancelled) {
      showToast('info', 'Job cancelled');
      setFailedJobs(jobQueue.getJobsByStatus('failed'));
    } else {
      showToast('warning', 'Cannot cancel — job is already running');
    }
  }, []);

  const handleDismissFailedJob = useCallback((jobId: string) => {
    jobQueue.removeJob(jobId);
    setFailedJobs(prev => prev.filter(j => j.id !== jobId));
  }, []);

  const toggleScheduler = () => {
    if (schedulerStats.isRunning) {
      scheduler.stop();
      showToast('info', 'Auto-publish scheduler paused');
    } else {
      scheduler.start();
      showToast('info', 'Auto-publish scheduler resumed');
    }
    setSchedulerStats(scheduler.getStats());
  };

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

  const activeSlots = jobQueueStats.processing;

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

      {/* Failed Jobs Alert */}
      {failedJobs.length > 0 && (
        <div style={{ background: '#FEF2F2', border: '2px solid #FCA5A5', borderRadius: '12px', padding: '16px 20px', marginBottom: '20px' }}>
          <div style={{ fontSize: '14px', fontWeight: '700', color: '#DC2626', marginBottom: '10px' }}>
            {failedJobs.length === 1 ? '1 job failed permanently' : `${failedJobs.length} jobs failed permanently`} — posts were not published
          </div>
          {failedJobs.map(job => (
            <div key={job.id} style={{ display: 'flex', alignItems: 'center', gap: '10px', background: 'white', borderRadius: '8px', padding: '10px 14px', marginBottom: '6px' }}>
              <span style={{ fontSize: '16px' }}>✕</span>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: '13px', fontWeight: '600', color: '#374151' }}>
                  Post to {(job.data as any)?.channel || 'unknown'} — failed after {job.maxRetries} retries
                </div>
                {job.error && (
                  <div style={{ fontSize: '12px', color: '#EF4444', marginTop: '2px' }}>{job.error}</div>
                )}
              </div>
              <button
                onClick={() => handleDismissFailedJob(job.id)}
                style={{ background: '#FEE2E2', border: 'none', color: '#DC2626', padding: '4px 10px', borderRadius: '6px', fontSize: '12px', fontWeight: '600', cursor: 'pointer' }}
              >
                Dismiss
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Background Services Status */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px', marginBottom: '24px' }}>
        {/* Scheduler panel */}
        <div style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', borderRadius: '12px', padding: '20px', color: 'white' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
            <div style={{ fontSize: '14px', fontWeight: '700', opacity: 0.9 }}>⏰ Auto-Publish Scheduler</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{ fontSize: '10px', fontWeight: '600', background: 'rgba(255,255,255,0.2)', padding: '4px 8px', borderRadius: '12px' }}>
                {schedulerStats.isRunning ? '✅ ACTIVE' : '⏸ PAUSED'}
              </div>
              <button
                onClick={toggleScheduler}
                style={{
                  background: 'rgba(255,255,255,0.25)',
                  border: '1px solid rgba(255,255,255,0.4)',
                  color: 'white',
                  padding: '4px 10px',
                  borderRadius: '8px',
                  fontSize: '11px',
                  fontWeight: '700',
                  cursor: 'pointer',
                }}
              >
                {schedulerStats.isRunning ? 'Pause' : 'Resume'}
              </button>
            </div>
          </div>
          <div style={{ display: 'flex', gap: '16px', fontSize: '12px' }}>
            <div>
              <div style={{ opacity: 0.8 }}>Scheduled Jobs</div>
              <div style={{ fontSize: '20px', fontWeight: '800' }}>{schedulerStats.pendingJobs}</div>
            </div>
            <div>
              <div style={{ opacity: 0.8 }}>Running</div>
              <div style={{ fontSize: '20px', fontWeight: '800' }}>{schedulerStats.runningJobs}</div>
            </div>
          </div>
        </div>

        {/* Job Queue panel */}
        <div style={{ background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)', borderRadius: '12px', padding: '20px', color: 'white' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
            <div style={{ fontSize: '14px', fontWeight: '700', opacity: 0.9 }}>🔧 Background Job Queue</div>
            <div style={{ fontSize: '10px', fontWeight: '600', background: 'rgba(255,255,255,0.2)', padding: '4px 8px', borderRadius: '12px' }}>
              {activeSlots} / 3 ACTIVE
            </div>
          </div>
          {/* Slot visualization */}
          <div style={{ display: 'flex', gap: '6px', marginBottom: '12px' }}>
            {[0, 1, 2].map(i => (
              <div
                key={i}
                title={i < activeSlots ? 'Slot in use' : 'Slot free'}
                style={{
                  width: '28px',
                  height: '8px',
                  borderRadius: '4px',
                  background: i < activeSlots ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.25)',
                  transition: 'background 0.3s',
                }}
              />
            ))}
            <span style={{ fontSize: '11px', opacity: 0.85, marginLeft: '4px', lineHeight: '8px' }}>
              {activeSlots === 3 ? 'Queue full' : activeSlots === 0 ? 'Idle' : `${3 - activeSlots} slot${3 - activeSlots > 1 ? 's' : ''} free`}
            </span>
          </div>
          <div style={{ display: 'flex', gap: '16px', fontSize: '12px' }}>
            <div>
              <div style={{ opacity: 0.8 }}>Queued</div>
              <div style={{ fontSize: '20px', fontWeight: '800' }}>{jobQueueStats.queued}</div>
            </div>
            <div>
              <div style={{ opacity: 0.8 }}>Processing</div>
              <div style={{ fontSize: '20px', fontWeight: '800' }}>{jobQueueStats.running}</div>
            </div>
            <div>
              <div style={{ opacity: 0.8 }}>Completed</div>
              <div style={{ fontSize: '20px', fontWeight: '800' }}>{jobQueueStats.completed}</div>
            </div>
            {jobQueueStats.failed > 0 && (
              <div>
                <div style={{ opacity: 0.8 }}>Failed</div>
                <div style={{ fontSize: '20px', fontWeight: '800', color: '#FEE2E2' }}>{jobQueueStats.failed}</div>
              </div>
            )}
          </div>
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
            queuedPosts.map((post, i) => {
              const jobsForPost = jobQueue.getJobsByType('publish_post').filter((j: Job) => (j.data as any)?.postId === post.id);
              const activeJob = jobsForPost.find((j: Job) => j.status === 'running' || j.status === 'queued');
              const retryInfo = activeJob ? retryingJobs[activeJob.id] : undefined;
              // Priority: use active job's priority if present, otherwise infer from scheduled time
              const priority = activeJob ? activeJob.priority : inferPriority(post.scheduled_time);
              const priorityStyle = PRIORITY_COLORS[priority];
              const justCompleted = recentlyCompletedPosts[post.id];

              return (
                <div key={post.id} style={{ display: 'flex', alignItems: 'center', gap: '16px', padding: '16px 20px', borderBottom: i < queuedPosts.length - 1 ? '1px solid #F3F4F6' : 'none', background: justCompleted ? '#F0FDF4' : 'transparent', transition: 'background 0.5s' }}>
                  <div style={{ width: '4px', height: '50px', borderRadius: '2px', background: CHANNEL_COLORS[post.channel] || '#6B7280' }} />
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px', flexWrap: 'wrap' }}>
                      <span style={{ fontSize: '12px', fontWeight: '700', color: CHANNEL_COLORS[post.channel], textTransform: 'uppercase' }}>{post.channel}</span>
                      <span style={{ fontSize: '12px', fontWeight: '600', color: statusColors[post.status], background: statusColors[post.status] + '20', padding: '1px 8px', borderRadius: '10px' }}>{post.status}</span>
                      {/* Priority badge */}
                      <span style={{ fontSize: '11px', fontWeight: '700', color: priorityStyle.text, background: priorityStyle.bg, padding: '1px 8px', borderRadius: '10px' }}>
                        {priorityStyle.dot} {priorityStyle.label}
                      </span>
                      {retryInfo && (
                        <span style={{ fontSize: '11px', fontWeight: '600', color: '#D97706', background: '#FEF3C7', padding: '1px 8px', borderRadius: '10px' }}>
                          Retrying… {retryInfo.attempt}/{retryInfo.max}
                        </span>
                      )}
                      {/* Brief "Completed" flash */}
                      {justCompleted && (
                        <span style={{ fontSize: '11px', fontWeight: '700', color: '#065F46', background: '#D1FAE5', padding: '1px 10px', borderRadius: '10px' }}>
                          ✅ Completed — published to {justCompleted}
                        </span>
                      )}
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
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    {(post.status === 'queued' || post.status === 'scheduled') && (
                      <button
                        onClick={() => handlePublishNow(post.id)}
                        disabled={publishingPosts.has(post.id)}
                        style={{
                          background: publishingPosts.has(post.id) ? '#9CA3AF' : '#10B981',
                          color: 'white', border: 'none', padding: '6px 12px', borderRadius: '6px',
                          fontSize: '12px', fontWeight: '700',
                          cursor: publishingPosts.has(post.id) ? 'not-allowed' : 'pointer',
                          opacity: publishingPosts.has(post.id) ? 0.6 : 1
                        }}
                      >
                        {publishingPosts.has(post.id) ? 'Publishing...' : '🚀 Publish Now'}
                      </button>
                    )}
                    {post.status === 'queued' && !publishingPosts.has(post.id) && (
                      <button onClick={() => updatePostStatus(post.id, 'scheduled')} style={{ background: '#6366F1', color: 'white', border: 'none', padding: '6px 12px', borderRadius: '6px', fontSize: '12px', fontWeight: '700', cursor: 'pointer' }}>Confirm Schedule</button>
                    )}
                    {activeJob && activeJob.status === 'queued' && (
                      <button
                        onClick={() => handleCancelJob(activeJob.id)}
                        style={{ background: '#FEF3C7', color: '#D97706', border: 'none', padding: '6px 10px', borderRadius: '6px', fontSize: '12px', fontWeight: '700', cursor: 'pointer' }}
                      >
                        Cancel Job
                      </button>
                    )}
                    {post.status === 'published' && (
                      <span style={{ padding: '6px 12px', borderRadius: '6px', fontSize: '12px', fontWeight: '700', background: '#D1FAE5', color: '#065F46' }}>✅ Published</span>
                    )}
                    {post.status !== 'published' && !publishingPosts.has(post.id) && (
                      <button onClick={() => removePost(post.id)} style={{ background: '#FEE2E2', color: '#EF4444', border: 'none', padding: '6px 12px', borderRadius: '6px', fontSize: '12px', fontWeight: '700', cursor: 'pointer' }}>Remove</button>
                    )}
                  </div>
                </div>
              );
            })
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

export default SchedulingQueue;
