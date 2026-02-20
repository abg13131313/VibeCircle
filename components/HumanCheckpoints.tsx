/**
 * HumanCheckpoints.tsx — Sprint 2
 * Five specialized human-in-the-loop checkpoint UIs:
 *   1. Research Validation       (after Phase 1)
 *   2. Positioning Approval      (after Positioning agent)
 *   3. Message Approval          (after Messaging agent)
 *   4. First Content Batch Review (after Week 1 content)
 *   5. Visual Direction Approval (before image batch generation)
 */

import React, { useState } from 'react';
import {
  ResearchValidationFeedback,
  PositioningApprovalFeedback,
  MessageApprovalFeedback,
  ContentBatchReviewFeedback,
  VisualDirectionFeedback,
  VisualDirectionConcept,
} from '../types';

// ─── Shared Style Tokens ──────────────────────────────────────────────────────

const card: React.CSSProperties = {
  background: 'white',
  borderRadius: '16px',
  border: '1px solid #E5E7EB',
  padding: '24px',
  marginBottom: '16px',
  boxShadow: '0 1px 4px rgba(0,0,0,0.05)',
};

const headerBox = (gradient: string): React.CSSProperties => ({
  background: gradient,
  borderRadius: '20px',
  padding: '28px 32px',
  color: 'white',
  marginBottom: '24px',
  position: 'relative',
  overflow: 'hidden',
  boxShadow: '0 8px 24px rgba(99,102,241,0.25)',
});

const pill = (bg: string, color: string): React.CSSProperties => ({
  display: 'inline-flex', alignItems: 'center', gap: '4px',
  background: bg, color,
  padding: '4px 12px', borderRadius: '20px',
  fontSize: '12px', fontWeight: 700,
});

const btn = (bg: string, color: string, border = 'none'): React.CSSProperties => ({
  padding: '12px 28px', background: bg, color,
  fontWeight: 700, fontSize: '14px', borderRadius: '12px',
  border, cursor: 'pointer', transition: 'all 0.2s',
  display: 'inline-flex', alignItems: 'center', gap: '8px',
});

const label: React.CSSProperties = {
  fontSize: '11px', fontWeight: 700, color: '#6366F1',
  textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: '6px',
};

const textarea: React.CSSProperties = {
  width: '100%', padding: '12px', borderRadius: '10px',
  border: '1px solid #E5E7EB', fontSize: '14px', lineHeight: '1.6',
  resize: 'vertical', outline: 'none', boxSizing: 'border-box',
  fontFamily: 'inherit',
};

// ─── Checkpoint 1: Research Validation ───────────────────────────────────────

interface CP1Props {
  phase1Outputs: Record<string, any>;
  onSubmit: (feedback: ResearchValidationFeedback) => void;
  onSkip: () => void;
}

export function CheckpointResearchValidation({ phase1Outputs, onSubmit, onSkip }: CP1Props) {
  const competitors: Array<{ name: string; unverified?: boolean; description?: string }> =
    phase1Outputs?.competitor?.direct_competitors ?? [];
  const audienceSegments: string[] =
    phase1Outputs?.audience?.primary_segments?.map((s: any) => s.segment_name ?? s.description) ?? [];
  const audienceSummary: string =
    phase1Outputs?.audience?.audience_insights ?? '';

  const [confirmed, setConfirmed] = useState<Set<string>>(
    new Set(competitors.map((c) => c.name))
  );
  const [audienceNote, setAudienceNote] = useState('');
  const [extraCompetitors, setExtraCompetitors] = useState('');

  const toggle = (name: string) =>
    setConfirmed((prev) => {
      const next = new Set(prev);
      next.has(name) ? next.delete(name) : next.add(name);
      return next;
    });

  const handleSubmit = () => {
    const removed = competitors.filter((c) => !confirmed.has(c.name)).map((c) => c.name);
    onSubmit({
      checkpoint_type: 'research_validation',
      confirmed_competitors: Array.from(confirmed),
      removed_competitors: removed,
      audience_corrections: audienceNote.trim(),
      additional_competitors: extraCompetitors.trim(),
      approved: true,
    });
  };

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto' }}>
      {/* Header */}
      <div style={headerBox('linear-gradient(135deg, #3B82F6, #1D4ED8)')}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
          <div style={{ width: '42px', height: '42px', background: 'rgba(255,255,255,0.2)', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <i className="fas fa-search" style={{ fontSize: '18px' }} />
          </div>
          <div>
            <div style={{ fontSize: '11px', opacity: 0.7, textTransform: 'uppercase', letterSpacing: '1px' }}>Checkpoint 1 of 5</div>
            <h2 style={{ margin: 0, fontSize: '22px', fontWeight: 800 }}>Research Validation</h2>
          </div>
        </div>
        <p style={{ margin: 0, opacity: 0.85, fontSize: '14px' }}>
          Confirm competitors are real and flag any wrong audience assumptions before strategy is built on this research.
        </p>
      </div>

      {/* Competitor Verification */}
      <div style={card}>
        <p style={label}>Competitor List — Confirm or Remove</p>
        <p style={{ fontSize: '13px', color: '#6B7280', marginBottom: '16px' }}>
          Uncheck any competitor that is wrong, irrelevant, or doesn't actually exist in your market.
        </p>
        <div style={{ display: 'grid', gap: '10px' }}>
          {competitors.length === 0 && (
            <p style={{ color: '#9CA3AF', fontSize: '13px' }}>No competitors found in research.</p>
          )}
          {competitors.map((c) => {
            const isChecked = confirmed.has(c.name);
            return (
              <div
                key={c.name}
                onClick={() => toggle(c.name)}
                role="checkbox"
                aria-checked={isChecked}
                tabIndex={0}
                onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); toggle(c.name); } }}
                style={{
                  display: 'flex', alignItems: 'center', gap: '14px',
                  padding: '14px 16px', borderRadius: '12px', cursor: 'pointer',
                  border: `2px solid ${isChecked ? '#BFDBFE' : '#FDE68A'}`,
                  background: isChecked ? '#EFF6FF' : '#FFFBEB',
                  transition: 'all 0.2s',
                }}
              >
                <div style={{
                  width: '22px', height: '22px', borderRadius: '6px', flexShrink: 0,
                  background: isChecked ? '#3B82F6' : 'white',
                  border: `2px solid ${isChecked ? '#3B82F6' : '#D1D5DB'}`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  {isChecked && <i className="fas fa-check" style={{ color: 'white', fontSize: '11px' }} />}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '14px', fontWeight: 700, color: '#111827' }}>{c.name}</span>
                    {c.unverified && <span style={pill('#FEF3C7', '#92400E')}>AI-Inferred</span>}
                    {!c.unverified && <span style={pill('#ECFDF5', '#065F46')}>Verified</span>}
                  </div>
                  {c.description && <p style={{ fontSize: '12px', color: '#6B7280', margin: '3px 0 0' }}>{c.description}</p>}
                </div>
                {!isChecked && <span style={{ fontSize: '12px', color: '#D97706', fontWeight: 600 }}>❌ Removed</span>}
              </div>
            );
          })}
        </div>

        <div style={{ marginTop: '16px' }}>
          <p style={label}>Add missing competitors (optional)</p>
          <input
            type="text"
            value={extraCompetitors}
            onChange={(e) => setExtraCompetitors(e.target.value)}
            placeholder="e.g. Competitor A, Competitor B"
            style={{ ...textarea, height: 'auto', padding: '10px 14px' }}
          />
        </div>
      </div>

      {/* Audience Review */}
      <div style={card}>
        <p style={label}>Audience Assumptions — Flag Any Errors</p>
        {audienceSummary && (
          <div style={{ background: '#F9FAFB', borderRadius: '10px', padding: '14px', marginBottom: '14px', borderLeft: '3px solid #3B82F6' }}>
            <p style={{ margin: 0, fontSize: '13px', color: '#374151' }}>{audienceSummary}</p>
          </div>
        )}
        {audienceSegments.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '14px' }}>
            {audienceSegments.map((seg, i) => (
              <span key={i} style={{ background: '#F3F4F6', color: '#374151', padding: '5px 12px', borderRadius: '20px', fontSize: '12px', fontWeight: 600, border: '1px solid #E5E7EB' }}>
                {seg}
              </span>
            ))}
          </div>
        )}
        <p style={{ fontSize: '13px', color: '#6B7280', marginBottom: '8px' }}>
          Is the audience description accurate? If anything is wrong, note it below:
        </p>
        <textarea
          style={textarea}
          rows={3}
          placeholder="e.g. 'The audience is actually mid-market B2B, not SMB. They are operations managers, not founders.'"
          value={audienceNote}
          onChange={(e) => setAudienceNote(e.target.value)}
        />
      </div>

      {/* Actions */}
      <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
        <button style={btn('white', '#374151', '2px solid #E5E7EB')} onClick={onSkip}>
          Skip Validation
        </button>
        <button style={btn('linear-gradient(135deg, #3B82F6, #1D4ED8)', 'white')} onClick={handleSubmit}>
          Confirm Research &amp; Continue <i className="fas fa-arrow-right" style={{ fontSize: '12px' }} />
        </button>
      </div>
    </div>
  );
}

// ─── Checkpoint 2: Positioning Approval ──────────────────────────────────────

interface CP2Props {
  positioningOutput: any;
  onApprove: (feedback: PositioningApprovalFeedback) => void;
  onRegenerate: (note: string) => void;
  onSkip: () => void;
}

export function CheckpointPositioningApproval({ positioningOutput, onApprove, onRegenerate, onSkip }: CP2Props) {
  const [regenNote, setRegenNote] = useState('');
  const [showRegenForm, setShowRegenForm] = useState(false);

  const pos = positioningOutput ?? {};
  const statement: string = pos.only_statement ?? pos.positioning_headline ?? 'Positioning not yet generated.';
  const promise: string = pos.brand_promise ?? '';
  const contrarian: string = pos.contrarian_claim ?? '';
  const before: string = pos.the_before ?? '';
  const after: string = pos.the_after ?? '';

  const handleApprove = () =>
    onApprove({
      checkpoint_type: 'positioning_approval',
      approved: true,
      approved_positioning_statement: statement,
    });

  const handleRegen = () => {
    if (regenNote.trim()) onRegenerate(regenNote.trim());
  };

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto' }}>
      <div style={headerBox('linear-gradient(135deg, #6366F1, #4F46E5)')}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
          <div style={{ width: '42px', height: '42px', background: 'rgba(255,255,255,0.2)', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <i className="fas fa-crosshairs" style={{ fontSize: '18px' }} />
          </div>
          <div>
            <div style={{ fontSize: '11px', opacity: 0.7, textTransform: 'uppercase', letterSpacing: '1px' }}>Checkpoint 2 of 5</div>
            <h2 style={{ margin: 0, fontSize: '22px', fontWeight: 800 }}>Positioning Approval</h2>
          </div>
        </div>
        <p style={{ margin: 0, opacity: 0.85, fontSize: '14px' }}>
          Your brand positioning. Everything else is built on this — approve it before the strategy continues.
        </p>
      </div>

      {/* The Only Statement */}
      <div style={{ ...card, borderLeft: '4px solid #6366F1', background: '#F9FAFB' }}>
        <p style={label}>The Only Statement</p>
        <p style={{ fontSize: '18px', fontWeight: 700, color: '#111827', lineHeight: '1.5', margin: '0 0 4px' }}>
          "{statement}"
        </p>
      </div>

      {/* Before / After / Contrarian */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '16px' }}>
        <div style={card}>
          <p style={{ ...label, color: '#EF4444' }}>Life Before</p>
          <p style={{ fontSize: '14px', color: '#374151', margin: 0 }}>{before || '—'}</p>
        </div>
        <div style={card}>
          <p style={{ ...label, color: '#10B981' }}>Life After</p>
          <p style={{ fontSize: '14px', color: '#374151', margin: 0 }}>{after || '—'}</p>
        </div>
      </div>

      {contrarian && (
        <div style={{ ...card, borderLeft: '4px solid #F59E0B' }}>
          <p style={{ ...label, color: '#D97706' }}>Contrarian Claim</p>
          <p style={{ fontSize: '14px', color: '#374151', margin: 0 }}>{contrarian}</p>
        </div>
      )}

      {promise && (
        <div style={card}>
          <p style={label}>Brand Promise</p>
          <p style={{ fontSize: '14px', color: '#374151', margin: 0 }}>{promise}</p>
        </div>
      )}

      {/* Actions */}
      {!showRegenForm ? (
        <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
          <button style={btn('white', '#374151', '2px solid #E5E7EB')} onClick={onSkip}>
            Skip
          </button>
          <button
            style={btn('white', '#D97706', '2px solid #FDE68A')}
            onClick={() => setShowRegenForm(true)}
          >
            <i className="fas fa-redo" style={{ fontSize: '12px' }} /> Regenerate Positioning
          </button>
          <button style={btn('linear-gradient(135deg, #6366F1, #4F46E5)', 'white')} onClick={handleApprove}>
            <i className="fas fa-check" style={{ fontSize: '12px' }} /> Approve Positioning &amp; Continue
          </button>
        </div>
      ) : (
        <div style={card}>
          <p style={label}>What should change?</p>
          <textarea
            style={textarea}
            rows={4}
            placeholder="e.g. 'The enemy needs to be more specific — name Excel spreadsheets, not just manual processes. The contrarian claim is too safe.'"
            value={regenNote}
            onChange={(e) => setRegenNote(e.target.value)}
          />
          <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '12px' }}>
            <button style={btn('white', '#374151', '2px solid #E5E7EB')} onClick={() => setShowRegenForm(false)}>
              Cancel
            </button>
            <button
              style={btn('#FFFBEB', '#D97706', '2px solid #FDE68A')}
              onClick={handleRegen}
              disabled={!regenNote.trim()}
            >
              <i className="fas fa-redo" style={{ fontSize: '12px' }} /> Request Regeneration
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Checkpoint 3: Message Approval ──────────────────────────────────────────

interface CP3Props {
  messagingOutput: any;
  onSubmit: (feedback: MessageApprovalFeedback) => void;
  onSkip: () => void;
}

export function CheckpointMessageApproval({ messagingOutput, onSubmit, onSkip }: CP3Props) {
  const msg = messagingOutput ?? {};

  // Collect all messages into a flat list for starring/flagging
  const allMessages: Array<{ id: string; label: string; text: string }> = [];

  if (msg.primary_message?.statement) {
    allMessages.push({ id: 'primary', label: 'Primary Message', text: msg.primary_message.statement });
  }

  (msg.secondary_messages ?? []).forEach((m: any, i: number) => {
    if (m.message) allMessages.push({ id: `secondary_${i}`, label: `Secondary Message ${i + 1}`, text: m.message });
  });

  (msg.stage_messages ? Object.entries(msg.stage_messages) : []).forEach(([stage, text]) => {
    if (text) allMessages.push({ id: `stage_${stage}`, label: `${stage.charAt(0).toUpperCase() + stage.slice(1)} Stage`, text: text as string });
  });

  (msg.objection_responses ?? []).forEach((o: any, i: number) => {
    if (o.response) allMessages.push({ id: `obj_${i}`, label: `Objection Response ${i + 1}`, text: `"${o.objection}" → ${o.response}` });
  });

  const [starred, setStarred] = useState<Set<string>>(new Set());
  const [flagged, setFlagged] = useState<Set<string>>(new Set());
  const [missingNote, setMissingNote] = useState('');

  const toggleStar = (id: string) => {
    setStarred((prev) => {
      const next = new Set(prev);
      if (next.has(id)) { next.delete(id); return next; }
      if (next.size >= 2) { return prev; } // max 2
      next.add(id);
      return next;
    });
    // Can't star and flag the same
    setFlagged((prev) => { const next = new Set(prev); next.delete(id); return next; });
  };

  const toggleFlag = (id: string) => {
    setFlagged((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
    setStarred((prev) => { const next = new Set(prev); next.delete(id); return next; });
  };

  const handleSubmit = () => {
    const starredTexts = allMessages.filter((m) => starred.has(m.id)).map((m) => m.text);
    const flaggedTexts = allMessages.filter((m) => flagged.has(m.id)).map((m) => m.text);
    onSubmit({
      checkpoint_type: 'message_approval',
      starred_messages: starredTexts,
      flagged_messages: flaggedTexts,
      missing_message_note: missingNote.trim() || undefined,
    });
  };

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto' }}>
      <div style={headerBox('linear-gradient(135deg, #14B8A6, #0D9488)')}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
          <div style={{ width: '42px', height: '42px', background: 'rgba(255,255,255,0.2)', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <i className="fas fa-comment-dots" style={{ fontSize: '18px' }} />
          </div>
          <div>
            <div style={{ fontSize: '11px', opacity: 0.7, textTransform: 'uppercase', letterSpacing: '1px' }}>Checkpoint 3 of 5</div>
            <h2 style={{ margin: 0, fontSize: '22px', fontWeight: 800 }}>Message Approval</h2>
          </div>
        </div>
        <p style={{ margin: 0, opacity: 0.85, fontSize: '14px' }}>
          Star your 2 favourites (they become mandatory in all content). Flag any you'd never say (they become banned angles).
        </p>
      </div>

      {/* Instructions */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '20px' }}>
        <div style={{ background: '#ECFDF5', borderRadius: '12px', padding: '14px', display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
          <span style={{ fontSize: '18px' }}>⭐</span>
          <div>
            <p style={{ ...label, color: '#065F46', margin: '0 0 4px' }}>Star 2 Favourites</p>
            <p style={{ fontSize: '12px', color: '#065F46', margin: 0 }}>These messages will be injected as mandatory constraints into all content generation.</p>
          </div>
        </div>
        <div style={{ background: '#FEF2F2', borderRadius: '12px', padding: '14px', display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
          <span style={{ fontSize: '18px' }}>🚫</span>
          <div>
            <p style={{ ...label, color: '#991B1B', margin: '0 0 4px' }}>Flag to Avoid</p>
            <p style={{ fontSize: '12px', color: '#991B1B', margin: 0 }}>These angles will be banned across all 30+ days of content. The AI will never use them.</p>
          </div>
        </div>
      </div>

      {/* Message Cards */}
      <div style={{ display: 'grid', gap: '10px', marginBottom: '20px' }}>
        {allMessages.length === 0 && (
          <p style={{ color: '#9CA3AF', fontSize: '13px', textAlign: 'center' }}>No messaging output available to review.</p>
        )}
        {allMessages.map((m) => {
          const isStarred = starred.has(m.id);
          const isFlagged = flagged.has(m.id);
          return (
            <div
              key={m.id}
              style={{
                background: isStarred ? '#F0FDF4' : isFlagged ? '#FEF2F2' : 'white',
                border: `2px solid ${isStarred ? '#86EFAC' : isFlagged ? '#FECACA' : '#E5E7EB'}`,
                borderRadius: '14px', padding: '16px 18px',
                transition: 'all 0.2s',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
                <div style={{ flex: 1 }}>
                  <span style={{ fontSize: '10px', fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    {m.label}
                  </span>
                  <p style={{ margin: '4px 0 0', fontSize: '14px', color: '#111827', lineHeight: '1.6' }}>{m.text}</p>
                </div>
                <div style={{ display: 'flex', gap: '8px', flexShrink: 0 }}>
                  <button
                    onClick={() => toggleStar(m.id)}
                    disabled={!isStarred && starred.size >= 2}
                    style={{
                      width: '38px', height: '38px', borderRadius: '10px', border: 'none',
                      cursor: !isStarred && starred.size >= 2 ? 'not-allowed' : 'pointer',
                      background: isStarred ? '#16A34A' : '#F3F4F6',
                      color: isStarred ? 'white' : '#6B7280',
                      fontSize: '16px', transition: 'all 0.2s',
                      opacity: !isStarred && starred.size >= 2 ? 0.4 : 1,
                    }}
                    title={isStarred ? 'Remove star' : starred.size >= 2 ? 'Max 2 stars' : 'Star this message'}
                  >
                    ⭐
                  </button>
                  <button
                    onClick={() => toggleFlag(m.id)}
                    style={{
                      width: '38px', height: '38px', borderRadius: '10px', border: 'none',
                      cursor: 'pointer',
                      background: isFlagged ? '#DC2626' : '#F3F4F6',
                      color: isFlagged ? 'white' : '#6B7280',
                      fontSize: '16px', transition: 'all 0.2s',
                    }}
                    title={isFlagged ? 'Remove flag' : 'Flag to avoid'}
                  >
                    🚫
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Missing angle */}
      <div style={card}>
        <p style={label}>Missing angle? (optional)</p>
        <textarea
          style={textarea}
          rows={3}
          placeholder="e.g. 'We need a message specifically about the time it saves during quarterly reporting — that pain is huge for our audience.'"
          value={missingNote}
          onChange={(e) => setMissingNote(e.target.value)}
        />
      </div>

      {/* Progress indicator */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
        <span style={pill('#ECFDF5', '#065F46')}>⭐ {starred.size}/2 starred</span>
        <span style={pill('#FEF2F2', '#991B1B')}>🚫 {flagged.size} flagged</span>
      </div>

      <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
        <button style={btn('white', '#374151', '2px solid #E5E7EB')} onClick={onSkip}>
          Skip Review
        </button>
        <button style={btn('linear-gradient(135deg, #14B8A6, #0D9488)', 'white')} onClick={handleSubmit}>
          Lock Messages &amp; Continue <i className="fas fa-arrow-right" style={{ fontSize: '12px' }} />
        </button>
      </div>
    </div>
  );
}

// ─── Checkpoint 4: First Content Batch Review ────────────────────────────────

interface CP4Props {
  dailyContent: any;
  onSubmit: (feedback: ContentBatchReviewFeedback) => void;
  onSkip: () => void;
}

export function CheckpointContentBatchReview({ dailyContent, onSubmit, onSkip }: CP4Props) {
  const [starred, setStarred] = useState<Set<string>>(new Set());
  const [flagged, setFlagged] = useState<Set<string>>(new Set());
  const [feedback, setFeedback] = useState('');

  // Extract posts from the content calendar format
  type Post = { id: string; day: string; platform: string; preview: string };
  const posts: Post[] = [];

  const calendar = dailyContent?.week_1_content_calendar ?? {};
  let dayIndex = 0;
  for (const [day, dayData] of Object.entries(calendar)) {
    const d = dayData as any;
    const platforms = ['instagram', 'twitter', 'linkedin', 'tiktok', 'facebook'];
    for (const platform of platforms) {
      const item = d?.[platform] ?? d?.[`${platform}_post`] ?? d?.[`${platform}_story`];
      if (item) {
        const text: string = item.caption ?? item.content ?? item.hook ?? item.text ?? item.copy ?? JSON.stringify(item).slice(0, 200);
        posts.push({ id: `${day}_${platform}`, day, platform, preview: text.slice(0, 280) });
      }
    }
    // Also handle flat content arrays
    if (Array.isArray(d?.posts)) {
      d.posts.forEach((p: any, i: number) => {
        posts.push({ id: `${day}_post_${i}`, day, platform: p.platform ?? 'Social', preview: (p.content ?? p.caption ?? '').slice(0, 280) });
      });
    }
    dayIndex++;
    if (dayIndex > 7) break;
  }

  // Fallback: completed_days array format
  if (posts.length === 0 && Array.isArray(dailyContent)) {
    dailyContent.forEach((dayContent: any, i: number) => {
      const text = dayContent?.instagram?.caption ?? dayContent?.twitter?.content ?? dayContent?.linkedin?.content ?? '';
      if (text) posts.push({ id: `day_${i + 1}`, day: `Day ${i + 1}`, platform: 'Social', preview: text.slice(0, 280) });
    });
  }

  const toggleStar = (id: string) => {
    setStarred((prev) => { const next = new Set(prev); next.has(id) ? next.delete(id) : next.add(id); return next; });
    setFlagged((prev) => { const next = new Set(prev); next.delete(id); return next; });
  };

  const toggleFlag = (id: string) => {
    setFlagged((prev) => { const next = new Set(prev); next.has(id) ? next.delete(id) : next.add(id); return next; });
    setStarred((prev) => { const next = new Set(prev); next.delete(id); return next; });
  };

  const handleSubmit = () =>
    onSubmit({
      checkpoint_type: 'content_batch_review',
      starred_post_ids: Array.from(starred),
      flagged_post_ids: Array.from(flagged),
      free_text_feedback: feedback.trim(),
    });

  return (
    <div style={{ maxWidth: '900px', margin: '0 auto' }}>
      <div style={headerBox('linear-gradient(135deg, #F97316, #EA580C)')}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
          <div style={{ width: '42px', height: '42px', background: 'rgba(255,255,255,0.2)', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <i className="fas fa-star" style={{ fontSize: '18px' }} />
          </div>
          <div>
            <div style={{ fontSize: '11px', opacity: 0.7, textTransform: 'uppercase', letterSpacing: '1px' }}>Checkpoint 4 of 5</div>
            <h2 style={{ margin: 0, fontSize: '22px', fontWeight: 800 }}>First Content Batch Review</h2>
          </div>
        </div>
        <p style={{ margin: 0, opacity: 0.85, fontSize: '14px' }}>
          Star your best posts — they become the style reference for Weeks 2-4. Flag the worst so the AI learns what to avoid.
        </p>
      </div>

      <div style={{ display: 'grid', gap: '10px', marginBottom: '20px' }}>
        {posts.length === 0 && (
          <div style={{ ...card, textAlign: 'center', color: '#9CA3AF' }}>
            <i className="fas fa-calendar-alt" style={{ fontSize: '32px', marginBottom: '12px', display: 'block' }} />
            <p>No content posts available to review yet.</p>
          </div>
        )}
        {posts.map((p) => {
          const isStarred = starred.has(p.id);
          const isFlagged = flagged.has(p.id);
          return (
            <div
              key={p.id}
              style={{
                background: isStarred ? '#FFF7ED' : isFlagged ? '#FEF2F2' : 'white',
                border: `2px solid ${isStarred ? '#FED7AA' : isFlagged ? '#FECACA' : '#E5E7EB'}`,
                borderRadius: '14px', padding: '16px 18px',
                transition: 'all 0.2s',
              }}
            >
              <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', gap: '8px', marginBottom: '6px' }}>
                    <span style={pill('#F3F4F6', '#374151')}>{p.day}</span>
                    <span style={pill('#EEF2FF', '#4F46E5')}>{p.platform}</span>
                  </div>
                  <p style={{ margin: 0, fontSize: '14px', color: '#111827', lineHeight: '1.6' }}>
                    {p.preview}{p.preview.length >= 280 ? '…' : ''}
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '8px', flexShrink: 0 }}>
                  <button
                    onClick={() => toggleStar(p.id)}
                    style={{
                      width: '38px', height: '38px', borderRadius: '10px', border: 'none',
                      cursor: 'pointer',
                      background: isStarred ? '#F97316' : '#F3F4F6',
                      color: isStarred ? 'white' : '#9CA3AF', fontSize: '16px', transition: 'all 0.2s',
                    }}
                    title="Star this post"
                  >⭐</button>
                  <button
                    onClick={() => toggleFlag(p.id)}
                    style={{
                      width: '38px', height: '38px', borderRadius: '10px', border: 'none',
                      cursor: 'pointer',
                      background: isFlagged ? '#DC2626' : '#F3F4F6',
                      color: isFlagged ? 'white' : '#9CA3AF', fontSize: '16px', transition: 'all 0.2s',
                    }}
                    title="Flag this post"
                  >👎</button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Free text feedback */}
      <div style={card}>
        <p style={label}>Additional Feedback (optional)</p>
        <textarea
          style={textarea}
          rows={4}
          placeholder="e.g. 'The LinkedIn posts are too long. The Instagram hooks are great but I want more specificity in the call to action. I'd like more posts that use the before/after format.'"
          value={feedback}
          onChange={(e) => setFeedback(e.target.value)}
        />
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px', flexWrap: 'wrap' }}>
        <span style={pill('#FFF7ED', '#C2410C')}>⭐ {starred.size} starred</span>
        <span style={pill('#FEF2F2', '#991B1B')}>👎 {flagged.size} flagged</span>
        <span style={{ fontSize: '12px', color: '#9CA3AF' }}>Starred posts become the style guide for all future content.</span>
      </div>

      <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
        <button style={btn('white', '#374151', '2px solid #E5E7EB')} onClick={onSkip}>
          Skip Review
        </button>
        <button style={btn('linear-gradient(135deg, #F97316, #EA580C)', 'white')} onClick={handleSubmit}>
          Save Review &amp; Continue <i className="fas fa-arrow-right" style={{ fontSize: '12px' }} />
        </button>
      </div>
    </div>
  );
}

// ─── Checkpoint 5: Visual Direction Approval ─────────────────────────────────

const DEFAULT_VISUAL_CONCEPTS: VisualDirectionConcept[] = [
  {
    name: 'Bold & Direct',
    description: 'High-contrast, typographically driven imagery that commands attention and refuses to be scrolled past.',
    hex_palette: ['#0F172A', '#F97316', '#FFFFFF', '#1E293B'],
    mood_word: 'Authoritative',
    photographer_reference: 'David Fincher / Wieden+Kennedy print campaigns',
    sample_scene: 'Close-up of hands at a keyboard, dramatic side lighting, high contrast monochrome with a single orange accent.',
  },
  {
    name: 'Warm & Human',
    description: 'Candid, natural-light photography that feels like a real moment, not a stock photo shoot.',
    hex_palette: ['#FEF3C7', '#D97706', '#FFFFFF', '#92400E'],
    mood_word: 'Relatable',
    photographer_reference: 'Annie Leibovitz / Kinfolk Magazine aesthetic',
    sample_scene: 'Person at a warm-lit cafe table, genuine smile mid-conversation, shallow depth of field, golden hour tones.',
  },
  {
    name: 'Clean & Precise',
    description: 'Minimal, architectural compositions that signal premium quality through restraint and whitespace.',
    hex_palette: ['#F9FAFB', '#6366F1', '#111827', '#E5E7EB'],
    mood_word: 'Premium',
    photographer_reference: 'Apple product photography / Teenage Engineering aesthetic',
    sample_scene: 'Product on a white surface, single directional light source from the left, long shadow, no props.',
  },
];

interface CP5Props {
  brandName?: string;
  visualConcepts?: VisualDirectionConcept[];
  onSubmit: (feedback: VisualDirectionFeedback) => void;
  onSkip: () => void;
}

export function CheckpointVisualDirection({ brandName, visualConcepts, onSubmit, onSkip }: CP5Props) {
  const concepts = visualConcepts ?? DEFAULT_VISUAL_CONCEPTS;
  const [selected, setSelected] = useState<number | null>(null);

  const handleSubmit = () => {
    if (selected === null) return;
    onSubmit({
      checkpoint_type: 'visual_direction',
      selected_concept_index: selected as 0 | 1 | 2,
      selected_concept: concepts[selected],
    });
  };

  return (
    <div style={{ maxWidth: '900px', margin: '0 auto' }}>
      <div style={headerBox('linear-gradient(135deg, #EC4899, #BE185D)')}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
          <div style={{ width: '42px', height: '42px', background: 'rgba(255,255,255,0.2)', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <i className="fas fa-palette" style={{ fontSize: '18px' }} />
          </div>
          <div>
            <div style={{ fontSize: '11px', opacity: 0.7, textTransform: 'uppercase', letterSpacing: '1px' }}>Checkpoint 5 of 5</div>
            <h2 style={{ margin: 0, fontSize: '22px', fontWeight: 800 }}>Visual Direction</h2>
          </div>
        </div>
        <p style={{ margin: 0, opacity: 0.85, fontSize: '14px' }}>
          Pick the visual direction for {brandName ?? 'your brand'} before 30 images are generated. You can't undo this easily.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px', marginBottom: '24px' }}>
        {concepts.map((c, i) => {
          const isSelected = selected === i;
          return (
            <div
              key={i}
              onClick={() => setSelected(i)}
              role="radio"
              aria-checked={isSelected}
              tabIndex={0}
              onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); setSelected(i); } }}
              style={{
                borderRadius: '16px', overflow: 'hidden',
                border: `3px solid ${isSelected ? '#EC4899' : '#E5E7EB'}`,
                cursor: 'pointer', transition: 'all 0.2s',
                boxShadow: isSelected ? '0 8px 24px rgba(236,72,153,0.25)' : '0 1px 4px rgba(0,0,0,0.06)',
                transform: isSelected ? 'translateY(-2px)' : 'none',
              }}
            >
              {/* Colour palette swatch */}
              <div style={{ display: 'flex', height: '48px' }}>
                {c.hex_palette.map((hex, j) => (
                  <div key={j} style={{ flex: 1, background: hex }} />
                ))}
              </div>
              <div style={{ padding: '16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                  <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 800, color: '#111827' }}>{c.name}</h3>
                  <span style={pill('#F3F4F6', '#6B7280')}>{c.mood_word}</span>
                </div>
                <p style={{ fontSize: '12px', color: '#6B7280', lineHeight: '1.5', margin: '0 0 10px' }}>{c.description}</p>
                <div style={{ background: '#F9FAFB', borderRadius: '8px', padding: '10px 12px' }}>
                  <p style={{ margin: '0 0 4px', fontSize: '10px', fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase' }}>Sample Scene</p>
                  <p style={{ margin: 0, fontSize: '12px', color: '#374151' }}>{c.sample_scene}</p>
                </div>
                {c.photographer_reference && (
                  <p style={{ margin: '8px 0 0', fontSize: '11px', color: '#9CA3AF' }}>
                    <i className="fas fa-camera" style={{ marginRight: '4px' }} />{c.photographer_reference}
                  </p>
                )}
                {isSelected && (
                  <div style={{ marginTop: '10px', background: '#FCE7F3', borderRadius: '8px', padding: '8px 10px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <i className="fas fa-check-circle" style={{ color: '#BE185D', fontSize: '12px' }} />
                    <span style={{ fontSize: '12px', fontWeight: 700, color: '#BE185D' }}>Selected</span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
        <button style={btn('white', '#374151', '2px solid #E5E7EB')} onClick={onSkip}>
          Skip
        </button>
        <button
          style={{ ...btn('linear-gradient(135deg, #EC4899, #BE185D)', 'white'), opacity: selected === null ? 0.5 : 1 }}
          onClick={handleSubmit}
          disabled={selected === null}
        >
          Confirm Visual Direction <i className="fas fa-arrow-right" style={{ fontSize: '12px' }} />
        </button>
      </div>
    </div>
  );
}
