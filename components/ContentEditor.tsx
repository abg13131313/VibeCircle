import React, { useState, useEffect } from 'react';
import type { EditableContent, ContentVariant } from '../types';

interface ContentEditorProps {
  strategyId: string | null;
  brandName: string;
  onBack: () => void;
  onAIRewrite?: (content: string, instruction: string) => Promise<string>;
}

const CHANNELS = ['Instagram', 'LinkedIn', 'Twitter', 'YouTube', 'Blog', 'Email'];
const STATUSES: EditableContent['status'][] = ['draft', 'review', 'approved', 'scheduled', 'published'];

const generateId = () => Math.random().toString(36).substring(2, 11);

const ContentEditor: React.FC<ContentEditorProps> = ({ strategyId, brandName, onBack, onAIRewrite }) => {
  const [contents, setContents] = useState<EditableContent[]>([]);
  const [selectedContent, setSelectedContent] = useState<EditableContent | null>(null);
  const [editMode, setEditMode] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editBody, setEditBody] = useState('');
  const [editCta, setEditCta] = useState('');
  const [editHashtags, setEditHashtags] = useState('');
  const [filterChannel, setFilterChannel] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [aiInstruction, setAiInstruction] = useState('');
  const [isRewriting, setIsRewriting] = useState(false);
  const [showVariantCreator, setShowVariantCreator] = useState(false);
  const [showNewContent, setShowNewContent] = useState(false);
  const [newChannel, setNewChannel] = useState('Instagram');
  const [newTitle, setNewTitle] = useState('');
  const [newBody, setNewBody] = useState('');

  // Load from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem(`mm_content_${strategyId}`);
    if (saved) {
      setContents(JSON.parse(saved));
    } else {
      // Generate sample content
      setContents(generateSampleContent());
    }
  }, [strategyId]);

  // Save to localStorage on change
  useEffect(() => {
    if (contents.length > 0 && strategyId) {
      localStorage.setItem(`mm_content_${strategyId}`, JSON.stringify(contents));
    }
  }, [contents, strategyId]);

  const generateSampleContent = (): EditableContent[] => {
    const now = new Date().toISOString();
    return [
      {
        id: generateId(), channel: 'Instagram', channel_type: 'post', title: 'Product Launch Announcement',
        body: 'Exciting news! We just launched something that will change how you think about [industry]. Our new [product] helps you [benefit] in half the time.\n\nTap the link in bio to learn more.',
        hashtags: ['launch', 'innovation', 'startup'], cta: 'Link in bio', status: 'draft',
        variants: [], edit_history: [], created_at: now, updated_at: now
      },
      {
        id: generateId(), channel: 'LinkedIn', channel_type: 'article', title: 'Why We Built This',
        body: 'After spending 3 years in [industry], I noticed a pattern:\n\nTeams were spending 80% of their time on [problem].\n\nThat\'s why we built [product]. Here are 3 things we learned along the way:\n\n1. [Insight 1]\n2. [Insight 2]\n3. [Insight 3]\n\nWhat\'s your biggest challenge with [problem]?',
        cta: 'Comment below', status: 'review',
        variants: [], edit_history: [], created_at: now, updated_at: now
      },
      {
        id: generateId(), channel: 'Twitter', channel_type: 'thread', title: 'Thread: Industry Insights',
        body: '1/ Most people think [common belief].\n\nBut after analyzing 1000+ data points, we found the opposite is true.\n\nHere\'s what the data actually says (thread):\n\n2/ [Key insight 1]\n\n3/ [Key insight 2]\n\n4/ [Key insight 3]\n\n5/ The takeaway? [Summary]. RT if you found this useful.',
        hashtags: ['data', 'insights', 'thread'], cta: 'RT and follow', status: 'approved',
        variants: [], edit_history: [], created_at: now, updated_at: now
      },
      {
        id: generateId(), channel: 'Blog', channel_type: 'article', title: 'The Complete Guide to [Topic]',
        body: 'Introduction paragraph that hooks the reader with a surprising statistic or bold claim.\n\n## Why [Topic] Matters in 2026\n\nExplanation of the problem space and why readers should care.\n\n## Step 1: [First Step]\n\nDetailed walkthrough with examples.\n\n## Step 2: [Second Step]\n\nMore detail with screenshots or data.\n\n## Conclusion\n\nSummary and call to action.',
        cta: 'Start your free trial', status: 'draft', seo_score: 72,
        variants: [], edit_history: [], created_at: now, updated_at: now
      },
      {
        id: generateId(), channel: 'Email', channel_type: 'newsletter', title: 'Welcome to [Brand] - Here\'s What You Get',
        body: 'Hi [First Name],\n\nWelcome aboard! You just joined [X] other professionals who are [benefit].\n\nHere\'s what you can expect from us:\n\n- Weekly insights on [topic]\n- Exclusive tips from industry experts\n- Early access to new features\n\nTo get started, [CTA action].\n\nCheers,\n[Founder Name]',
        cta: 'Get started now', status: 'approved',
        variants: [], edit_history: [], created_at: now, updated_at: now
      },
    ];
  };

  const handleSave = () => {
    if (!selectedContent) return;
    const updated = contents.map(c => {
      if (c.id === selectedContent.id) {
        const edit = {
          timestamp: new Date().toISOString(),
          field: 'content',
          old_value: c.body.substring(0, 50) + '...',
          new_value: editBody.substring(0, 50) + '...',
          edited_by: 'user'
        };
        return {
          ...c, title: editTitle, body: editBody, cta: editCta,
          hashtags: editHashtags.split(',').map(h => h.trim()).filter(Boolean),
          edit_history: [...(c.edit_history || []), edit],
          updated_at: new Date().toISOString()
        };
      }
      return c;
    });
    setContents(updated);
    setSelectedContent({ ...selectedContent, title: editTitle, body: editBody, cta: editCta, hashtags: editHashtags.split(',').map(h => h.trim()).filter(Boolean) });
    setEditMode(false);
  };

  const handleStatusChange = (id: string, newStatus: EditableContent['status']) => {
    setContents(prev => prev.map(c => c.id === id ? { ...c, status: newStatus, updated_at: new Date().toISOString() } : c));
    if (selectedContent?.id === id) {
      setSelectedContent(prev => prev ? { ...prev, status: newStatus } : null);
    }
  };

  const handleAIRewrite = async () => {
    if (!aiInstruction || !selectedContent) return;
    setIsRewriting(true);
    try {
      // If external AI rewrite function provided, use it; otherwise do a simple simulation
      if (onAIRewrite) {
        const rewritten = await onAIRewrite(editBody || selectedContent.body, aiInstruction);
        setEditBody(rewritten);
      } else {
        // Simulate AI rewrite with transformations
        await new Promise(r => setTimeout(r, 1500));
        let newText = editBody || selectedContent.body;
        if (aiInstruction.toLowerCase().includes('shorter')) {
          newText = newText.split('\n').filter((_, i) => i < Math.ceil(newText.split('\n').length * 0.6)).join('\n');
        } else if (aiInstruction.toLowerCase().includes('casual')) {
          newText = newText.replace(/We are/g, "We're").replace(/It is/g, "It's").replace(/That is/g, "That's");
        } else if (aiInstruction.toLowerCase().includes('formal')) {
          newText = newText.replace(/We're/g, "We are").replace(/It's/g, "It is").replace(/don't/g, "do not");
        }
        setEditBody(newText + '\n\n[AI Refined: ' + aiInstruction + ']');
      }
      if (!editMode) {
        setEditTitle(selectedContent.title);
        setEditCta(selectedContent.cta || '');
        setEditHashtags((selectedContent.hashtags || []).join(', '));
        setEditMode(true);
      }
    } finally {
      setIsRewriting(false);
      setAiInstruction('');
    }
  };

  const createVariant = () => {
    if (!selectedContent) return;
    const variantCount = (selectedContent.variants || []).length;
    const label = String.fromCharCode(66 + variantCount); // B, C, D...
    const newVariant: ContentVariant = {
      id: generateId(),
      variant_label: label,
      title: selectedContent.title + ` (Variant ${label})`,
      body: selectedContent.body,
      cta: selectedContent.cta,
    };
    const updated = contents.map(c =>
      c.id === selectedContent.id
        ? { ...c, variants: [...(c.variants || []), newVariant], updated_at: new Date().toISOString() }
        : c
    );
    setContents(updated);
    setSelectedContent(prev => prev ? { ...prev, variants: [...(prev.variants || []), newVariant] } : null);
    setShowVariantCreator(false);
  };

  const handleCreateNew = () => {
    if (!newTitle || !newBody) return;
    const newContent: EditableContent = {
      id: generateId(), channel: newChannel, channel_type: 'post', title: newTitle, body: newBody,
      status: 'draft', variants: [], edit_history: [], created_at: new Date().toISOString(), updated_at: new Date().toISOString()
    };
    setContents(prev => [newContent, ...prev]);
    setShowNewContent(false);
    setNewTitle('');
    setNewBody('');
    setSelectedContent(newContent);
  };

  const filteredContents = contents.filter(c => {
    if (filterChannel !== 'all' && c.channel !== filterChannel) return false;
    if (filterStatus !== 'all' && c.status !== filterStatus) return false;
    return true;
  });

  const statusColors: Record<string, string> = {
    draft: '#6B7280', review: '#F59E0B', approved: '#10B981', scheduled: '#6366F1', published: '#059669'
  };

  const channelIcons: Record<string, string> = {
    Instagram: 'camera', LinkedIn: 'briefcase', Twitter: 'message-circle', YouTube: 'play-circle', Blog: 'file-text', Email: 'mail'
  };

  return (
    <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '20px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <div>
          <button onClick={onBack} style={{ background: 'none', border: 'none', color: '#6366F1', cursor: 'pointer', fontWeight: '600', marginBottom: '8px', fontSize: '14px' }}>
            ← Back to Command Center
          </button>
          <h1 style={{ fontSize: '28px', fontWeight: '800', color: '#111827', margin: 0 }}>Content Editor</h1>
          <p style={{ color: '#6B7280', margin: '4px 0 0' }}>{brandName} - Edit, refine, and manage all your content</p>
        </div>
        <button onClick={() => setShowNewContent(true)} style={{
          background: '#6366F1', color: 'white', border: 'none', padding: '12px 24px', borderRadius: '10px',
          fontWeight: '700', cursor: 'pointer', fontSize: '14px'
        }}>
          + New Content
        </button>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: '12px', marginBottom: '20px', flexWrap: 'wrap' }}>
        <select value={filterChannel} onChange={e => setFilterChannel(e.target.value)} style={{
          padding: '8px 16px', borderRadius: '8px', border: '2px solid #E5E7EB', fontSize: '14px', fontWeight: '600'
        }}>
          <option value="all">All Channels</option>
          {CHANNELS.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} style={{
          padding: '8px 16px', borderRadius: '8px', border: '2px solid #E5E7EB', fontSize: '14px', fontWeight: '600'
        }}>
          <option value="all">All Statuses</option>
          {STATUSES.map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
        </select>
        <div style={{ marginLeft: 'auto', color: '#6B7280', fontSize: '14px', display: 'flex', alignItems: 'center' }}>
          {filteredContents.length} items
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: selectedContent ? '380px 1fr' : '1fr', gap: '20px' }}>
        {/* Content List */}
        <div style={{ maxHeight: '75vh', overflowY: 'auto' }}>
          {filteredContents.map(content => (
            <div key={content.id} onClick={() => {
              setSelectedContent(content);
              setEditMode(false);
              setEditTitle(content.title);
              setEditBody(content.body);
              setEditCta(content.cta || '');
              setEditHashtags((content.hashtags || []).join(', '));
            }} style={{
              padding: '16px', marginBottom: '8px', borderRadius: '10px', cursor: 'pointer',
              background: selectedContent?.id === content.id ? '#EEF2FF' : 'white',
              border: `2px solid ${selectedContent?.id === content.id ? '#6366F1' : '#E5E7EB'}`,
              transition: 'all 0.2s'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <span style={{ fontSize: '12px', fontWeight: '700', color: '#6366F1', textTransform: 'uppercase' }}>{content.channel}</span>
                <span style={{
                  fontSize: '11px', fontWeight: '700', padding: '2px 8px', borderRadius: '12px',
                  background: statusColors[content.status] + '20', color: statusColors[content.status]
                }}>{content.status}</span>
              </div>
              <h3 style={{ fontSize: '15px', fontWeight: '700', color: '#111827', margin: '0 0 4px', lineHeight: '1.3' }}>{content.title}</h3>
              <p style={{ fontSize: '13px', color: '#6B7280', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {content.body.substring(0, 80)}...
              </p>
              {content.variants && content.variants.length > 0 && (
                <div style={{ marginTop: '6px', fontSize: '11px', color: '#818CF8', fontWeight: '600' }}>
                  {content.variants.length + 1} variants (A/B testing)
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Detail Panel */}
        {selectedContent && (
          <div style={{ background: 'white', borderRadius: '12px', border: '2px solid #E5E7EB', overflow: 'hidden' }}>
            {/* Detail Header */}
            <div style={{ padding: '20px', borderBottom: '2px solid #E5E7EB', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <span style={{ fontSize: '12px', fontWeight: '700', color: '#6366F1', textTransform: 'uppercase' }}>{selectedContent.channel} - {selectedContent.channel_type}</span>
                {selectedContent.seo_score !== undefined && (
                  <span style={{ marginLeft: '12px', fontSize: '12px', fontWeight: '700', color: selectedContent.seo_score >= 80 ? '#10B981' : selectedContent.seo_score >= 60 ? '#F59E0B' : '#EF4444' }}>
                    SEO Score: {selectedContent.seo_score}/100
                  </span>
                )}
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <select value={selectedContent.status} onChange={e => handleStatusChange(selectedContent.id, e.target.value as EditableContent['status'])} style={{
                  padding: '6px 12px', borderRadius: '6px', border: '2px solid #E5E7EB', fontSize: '13px', fontWeight: '600',
                  color: statusColors[selectedContent.status]
                }}>
                  {STATUSES.map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
                </select>
                {!editMode ? (
                  <button onClick={() => setEditMode(true)} style={{
                    background: '#6366F1', color: 'white', border: 'none', padding: '6px 16px', borderRadius: '6px',
                    fontWeight: '700', cursor: 'pointer', fontSize: '13px'
                  }}>Edit</button>
                ) : (
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button onClick={handleSave} style={{
                      background: '#10B981', color: 'white', border: 'none', padding: '6px 16px', borderRadius: '6px',
                      fontWeight: '700', cursor: 'pointer', fontSize: '13px'
                    }}>Save</button>
                    <button onClick={() => setEditMode(false)} style={{
                      background: '#EF4444', color: 'white', border: 'none', padding: '6px 12px', borderRadius: '6px',
                      fontWeight: '700', cursor: 'pointer', fontSize: '13px'
                    }}>Cancel</button>
                  </div>
                )}
              </div>
            </div>

            {/* Content Body */}
            <div style={{ padding: '20px', maxHeight: '50vh', overflowY: 'auto' }}>
              {editMode ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div>
                    <label style={{ fontSize: '12px', fontWeight: '700', color: '#374151', display: 'block', marginBottom: '4px' }}>Title</label>
                    <input value={editTitle} onChange={e => setEditTitle(e.target.value)} style={{
                      width: '100%', padding: '10px', borderRadius: '8px', border: '2px solid #E5E7EB', fontSize: '15px', fontWeight: '600'
                    }} />
                  </div>
                  <div>
                    <label style={{ fontSize: '12px', fontWeight: '700', color: '#374151', display: 'block', marginBottom: '4px' }}>Body</label>
                    <textarea value={editBody} onChange={e => setEditBody(e.target.value)} rows={12} style={{
                      width: '100%', padding: '10px', borderRadius: '8px', border: '2px solid #E5E7EB', fontSize: '14px',
                      lineHeight: '1.6', fontFamily: 'inherit', resize: 'vertical'
                    }} />
                    <div style={{ fontSize: '12px', color: '#6B7280', marginTop: '4px' }}>
                      {editBody.length} characters | ~{Math.ceil(editBody.split(/\s+/).length)} words
                    </div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                    <div>
                      <label style={{ fontSize: '12px', fontWeight: '700', color: '#374151', display: 'block', marginBottom: '4px' }}>CTA</label>
                      <input value={editCta} onChange={e => setEditCta(e.target.value)} style={{
                        width: '100%', padding: '8px', borderRadius: '6px', border: '2px solid #E5E7EB', fontSize: '14px'
                      }} />
                    </div>
                    <div>
                      <label style={{ fontSize: '12px', fontWeight: '700', color: '#374151', display: 'block', marginBottom: '4px' }}>Hashtags (comma separated)</label>
                      <input value={editHashtags} onChange={e => setEditHashtags(e.target.value)} style={{
                        width: '100%', padding: '8px', borderRadius: '6px', border: '2px solid #E5E7EB', fontSize: '14px'
                      }} />
                    </div>
                  </div>
                </div>
              ) : (
                <div>
                  <h2 style={{ fontSize: '22px', fontWeight: '800', color: '#111827', marginBottom: '16px' }}>{selectedContent.title}</h2>
                  <div style={{ whiteSpace: 'pre-wrap', fontSize: '15px', lineHeight: '1.7', color: '#374151' }}>{selectedContent.body}</div>
                  {selectedContent.cta && (
                    <div style={{ marginTop: '16px', padding: '12px', background: '#EEF2FF', borderRadius: '8px' }}>
                      <span style={{ fontSize: '12px', fontWeight: '700', color: '#6366F1' }}>CTA:</span> {selectedContent.cta}
                    </div>
                  )}
                  {selectedContent.hashtags && selectedContent.hashtags.length > 0 && (
                    <div style={{ marginTop: '12px', display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      {selectedContent.hashtags.map((tag, i) => (
                        <span key={i} style={{ background: '#F3F4F6', color: '#6366F1', padding: '4px 10px', borderRadius: '12px', fontSize: '12px', fontWeight: '600' }}>#{tag}</span>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* AI Rewrite Section */}
            <div style={{ padding: '16px 20px', borderTop: '2px solid #E5E7EB', background: '#FAFAFE' }}>
              <div style={{ fontSize: '13px', fontWeight: '700', color: '#374151', marginBottom: '8px' }}>AI Assistant</div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <input value={aiInstruction} onChange={e => setAiInstruction(e.target.value)} placeholder='e.g., "Make it shorter", "More casual", "Add urgency", "Rewrite for Gen Z"'
                  onKeyDown={e => e.key === 'Enter' && handleAIRewrite()}
                  style={{ flex: 1, padding: '10px', borderRadius: '8px', border: '2px solid #E5E7EB', fontSize: '14px' }} />
                <button onClick={handleAIRewrite} disabled={isRewriting || !aiInstruction} style={{
                  background: isRewriting ? '#9CA3AF' : '#6366F1', color: 'white', border: 'none', padding: '10px 20px',
                  borderRadius: '8px', fontWeight: '700', cursor: isRewriting ? 'default' : 'pointer', fontSize: '13px', whiteSpace: 'nowrap'
                }}>
                  {isRewriting ? 'Rewriting...' : 'AI Rewrite'}
                </button>
              </div>
              <div style={{ display: 'flex', gap: '6px', marginTop: '8px', flexWrap: 'wrap' }}>
                {['Make shorter', 'More casual', 'More formal', 'Add urgency', 'Add statistics', 'Simplify'].map(quick => (
                  <button key={quick} onClick={() => { setAiInstruction(quick); }} style={{
                    background: '#EEF2FF', color: '#6366F1', border: 'none', padding: '4px 10px', borderRadius: '12px',
                    fontSize: '12px', fontWeight: '600', cursor: 'pointer'
                  }}>{quick}</button>
                ))}
              </div>
            </div>

            {/* Variants Section */}
            <div style={{ padding: '16px 20px', borderTop: '2px solid #E5E7EB' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <div style={{ fontSize: '13px', fontWeight: '700', color: '#374151' }}>
                  A/B Variants ({(selectedContent.variants || []).length + 1} total)
                </div>
                <button onClick={createVariant} style={{
                  background: '#F3F4F6', color: '#374151', border: 'none', padding: '6px 12px', borderRadius: '6px',
                  fontSize: '12px', fontWeight: '700', cursor: 'pointer'
                }}>+ Add Variant</button>
              </div>
              <div style={{ display: 'flex', gap: '8px', overflowX: 'auto' }}>
                <div style={{ minWidth: '120px', padding: '10px', background: '#EEF2FF', borderRadius: '8px', border: '2px solid #6366F1' }}>
                  <div style={{ fontSize: '11px', fontWeight: '800', color: '#6366F1' }}>Variant A (Original)</div>
                  <div style={{ fontSize: '12px', color: '#374151', marginTop: '4px' }}>{selectedContent.title.substring(0, 40)}...</div>
                </div>
                {(selectedContent.variants || []).map(variant => (
                  <div key={variant.id} style={{ minWidth: '120px', padding: '10px', background: '#F9FAFB', borderRadius: '8px', border: '2px solid #E5E7EB' }}>
                    <div style={{ fontSize: '11px', fontWeight: '800', color: '#374151' }}>Variant {variant.variant_label}</div>
                    <div style={{ fontSize: '12px', color: '#6B7280', marginTop: '4px' }}>{variant.title.substring(0, 40)}...</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Edit History */}
            {selectedContent.edit_history && selectedContent.edit_history.length > 0 && (
              <div style={{ padding: '16px 20px', borderTop: '2px solid #E5E7EB' }}>
                <div style={{ fontSize: '13px', fontWeight: '700', color: '#374151', marginBottom: '8px' }}>Edit History</div>
                {selectedContent.edit_history.slice(-5).reverse().map((edit, i) => (
                  <div key={i} style={{ fontSize: '12px', color: '#6B7280', marginBottom: '4px' }}>
                    {new Date(edit.timestamp).toLocaleString()} - {edit.edited_by} edited {edit.field}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* New Content Modal */}
      {showNewContent && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div style={{ background: 'white', borderRadius: '16px', padding: '32px', width: '500px', maxWidth: '90vw' }}>
            <h3 style={{ fontSize: '20px', fontWeight: '800', marginBottom: '20px' }}>Create New Content</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <select value={newChannel} onChange={e => setNewChannel(e.target.value)} style={{ padding: '10px', borderRadius: '8px', border: '2px solid #E5E7EB' }}>
                {CHANNELS.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
              <input value={newTitle} onChange={e => setNewTitle(e.target.value)} placeholder="Content title..." style={{ padding: '10px', borderRadius: '8px', border: '2px solid #E5E7EB' }} />
              <textarea value={newBody} onChange={e => setNewBody(e.target.value)} placeholder="Content body..." rows={8} style={{ padding: '10px', borderRadius: '8px', border: '2px solid #E5E7EB', resize: 'vertical' }} />
              <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                <button onClick={() => setShowNewContent(false)} style={{ padding: '10px 20px', borderRadius: '8px', border: '2px solid #E5E7EB', background: 'white', cursor: 'pointer', fontWeight: '600' }}>Cancel</button>
                <button onClick={handleCreateNew} style={{ padding: '10px 20px', borderRadius: '8px', border: 'none', background: '#6366F1', color: 'white', cursor: 'pointer', fontWeight: '700' }}>Create</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ContentEditor;
