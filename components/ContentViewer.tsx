import React, { useState } from 'react';
import type { CinematicBrief } from '../types';

interface ContentViewerProps {
  content: any;
  onClose: () => void;
  /** Sprint 3: optional cinematic brief for this content piece */
  cinematicBrief?: CinematicBrief;
}

export const ContentViewer: React.FC<ContentViewerProps> = ({ content, onClose, cinematicBrief }) => {
  const [copied, setCopied] = useState(false);
  const [briefExpanded, setBriefExpanded] = useState(false);

  // Sprint 3: brief can come from prop or be embedded in the content object
  const brief: CinematicBrief | undefined = cinematicBrief ?? content?.cinematic_brief;

  /**
   * Sprint 3: Renders the Image Art Director's CinematicBrief as a collapsible
   * "Director's Notes" panel. Gives users full transparency into why an image
   * looks the way it does and gives the creative team the full brief to brief
   * a human photographer if needed.
   */
  const renderCinematicBrief = (b: CinematicBrief) => (
    <div style={{
      border: '2px solid #6366F1',
      borderRadius: '16px',
      overflow: 'hidden',
      marginTop: '24px',
    }}>
      {/* Header — always visible */}
      <button
        onClick={() => setBriefExpanded(prev => !prev)}
        style={{
          width: '100%',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '14px 20px',
          background: 'linear-gradient(135deg, #6366F1, #8B5CF6)',
          border: 'none',
          cursor: 'pointer',
          color: 'white',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span style={{ fontSize: '18px' }}>🎬</span>
          <span style={{ fontWeight: 700, fontSize: '15px' }}>
            Image Art Director's Brief
          </span>
          <span style={{
            background: 'rgba(255,255,255,0.2)',
            padding: '2px 10px',
            borderRadius: '12px',
            fontSize: '11px',
            fontWeight: 600,
          }}>
            {b.mood_word}
          </span>
        </div>
        <span style={{ fontSize: '18px' }}>{briefExpanded ? '▲' : '▼'}</span>
      </button>

      {briefExpanded && (
        <div style={{ padding: '20px', background: '#FAFAFA', display: 'flex', flexDirection: 'column', gap: '16px' }}>

          {/* Mood & Story */}
          <div style={{ background: 'white', borderRadius: '12px', padding: '16px', border: '1px solid #E5E7EB' }}>
            <p style={{ margin: '0 0 4px', fontSize: '11px', fontWeight: 700, color: '#6366F1', textTransform: 'uppercase', letterSpacing: '0.8px' }}>
              Story &amp; Mood
            </p>
            <p style={{ margin: '0 0 8px', fontSize: '14px', fontWeight: 600, color: '#111827' }}>{b.mood_sentence}</p>
            <p style={{ margin: 0, fontSize: '13px', color: '#6B7280', fontStyle: 'italic' }}>{b.story_the_image_tells}</p>
          </div>

          {/* Technical setup — 2-column grid */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div style={{ background: 'white', borderRadius: '12px', padding: '14px', border: '1px solid #E5E7EB' }}>
              <p style={{ margin: '0 0 6px', fontSize: '11px', fontWeight: 700, color: '#6366F1', textTransform: 'uppercase', letterSpacing: '0.8px' }}>Composition</p>
              <p style={{ margin: 0, fontSize: '13px', color: '#374151' }}>{b.composition_rule}</p>
            </div>
            <div style={{ background: 'white', borderRadius: '12px', padding: '14px', border: '1px solid #E5E7EB' }}>
              <p style={{ margin: '0 0 6px', fontSize: '11px', fontWeight: 700, color: '#6366F1', textTransform: 'uppercase', letterSpacing: '0.8px' }}>Lighting</p>
              <p style={{ margin: 0, fontSize: '13px', color: '#374151' }}>{b.lighting_setup}</p>
            </div>
            <div style={{ background: 'white', borderRadius: '12px', padding: '14px', border: '1px solid #E5E7EB' }}>
              <p style={{ margin: '0 0 6px', fontSize: '11px', fontWeight: 700, color: '#6366F1', textTransform: 'uppercase', letterSpacing: '0.8px' }}>Reference</p>
              <p style={{ margin: 0, fontSize: '13px', color: '#374151' }}>{b.photographer_reference}</p>
              {b.film_reference && (
                <p style={{ margin: '4px 0 0', fontSize: '12px', color: '#9CA3AF', fontStyle: 'italic' }}>{b.film_reference}</p>
              )}
            </div>
            <div style={{ background: 'white', borderRadius: '12px', padding: '14px', border: '1px solid #E5E7EB' }}>
              <p style={{ margin: '0 0 6px', fontSize: '11px', fontWeight: 700, color: '#6366F1', textTransform: 'uppercase', letterSpacing: '0.8px' }}>Platform</p>
              <p style={{ margin: 0, fontSize: '13px', color: '#374151' }}>{b.platform_spec.dimensions} · {b.platform_spec.aspect_ratio}</p>
              <p style={{ margin: '4px 0 0', fontSize: '11px', color: '#9CA3AF' }}>{b.platform_spec.text_placement_note}</p>
            </div>
          </div>

          {/* Color palette */}
          <div style={{ background: 'white', borderRadius: '12px', padding: '14px', border: '1px solid #E5E7EB' }}>
            <p style={{ margin: '0 0 10px', fontSize: '11px', fontWeight: 700, color: '#6366F1', textTransform: 'uppercase', letterSpacing: '0.8px' }}>Colour Palette</p>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '8px' }}>
              {[
                { hex: b.color_palette.background, label: 'BG' },
                { hex: b.color_palette.primary, label: 'Primary' },
                { hex: b.color_palette.secondary, label: 'Secondary' },
                { hex: b.color_palette.accent, label: 'Accent' },
              ].map(({ hex, label }) => (
                <div key={hex} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                  <div style={{ width: '40px', height: '40px', borderRadius: '8px', background: hex, border: '1px solid #E5E7EB' }} />
                  <span style={{ fontSize: '9px', color: '#9CA3AF', fontWeight: 600 }}>{label}</span>
                  <span style={{ fontSize: '9px', color: '#6B7280' }}>{hex}</span>
                </div>
              ))}
            </div>
            <p style={{ margin: 0, fontSize: '12px', color: '#6B7280', fontStyle: 'italic' }}>{b.color_palette.palette_rationale}</p>
          </div>

          {/* Subject detail */}
          <div style={{ background: 'white', borderRadius: '12px', padding: '14px', border: '1px solid #E5E7EB' }}>
            <p style={{ margin: '0 0 8px', fontSize: '11px', fontWeight: 700, color: '#6366F1', textTransform: 'uppercase', letterSpacing: '0.8px' }}>Subject</p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
              {[
                ['Demographic', b.subject_detail.demographic],
                ['Expression', b.subject_detail.expression],
                ['Body Language', b.subject_detail.body_language],
                ['Environment', b.subject_detail.environment],
                b.subject_detail.wardrobe ? ['Wardrobe', b.subject_detail.wardrobe] : null,
              ].filter((x): x is [string, string] => x !== null).map(([key, val]) => (
                <div key={String(key)}>
                  <span style={{ fontSize: '10px', fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase' }}>{key}: </span>
                  <span style={{ fontSize: '12px', color: '#374151' }}>{String(val)}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Text placement + Avoid */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div style={{ background: '#F0FDF4', borderRadius: '12px', padding: '14px', border: '1px solid #BBF7D0' }}>
              <p style={{ margin: '0 0 6px', fontSize: '11px', fontWeight: 700, color: '#065F46', textTransform: 'uppercase', letterSpacing: '0.8px' }}>Text Placement (safe)</p>
              <ul style={{ margin: 0, paddingLeft: '16px', fontSize: '12px', color: '#374151' }}>
                {b.text_overlay_zones.safe_zones.map((z, i) => <li key={i}>{z}</li>)}
              </ul>
            </div>
            <div style={{ background: '#FEF2F2', borderRadius: '12px', padding: '14px', border: '1px solid #FECACA' }}>
              <p style={{ margin: '0 0 6px', fontSize: '11px', fontWeight: 700, color: '#991B1B', textTransform: 'uppercase', letterSpacing: '0.8px' }}>Avoid</p>
              <ul style={{ margin: 0, paddingLeft: '16px', fontSize: '12px', color: '#374151' }}>
                {b.avoid.map((a, i) => <li key={i}>{a}</li>)}
              </ul>
            </div>
          </div>

          {/* Full generation prompt */}
          <div style={{ background: 'white', borderRadius: '12px', padding: '14px', border: '1px solid #E5E7EB' }}>
            <p style={{ margin: '0 0 8px', fontSize: '11px', fontWeight: 700, color: '#6366F1', textTransform: 'uppercase', letterSpacing: '0.8px' }}>
              Image Generation Prompt (copy-paste to AI image tool)
            </p>
            <div style={{ background: '#F9FAFB', borderRadius: '8px', padding: '12px', fontSize: '12px', color: '#374151', lineHeight: '1.7', whiteSpace: 'pre-wrap', fontFamily: 'monospace' }}>
              {b.image_generation_prompt}
            </div>
            <button
              onClick={() => {
                navigator.clipboard.writeText(b.image_generation_prompt);
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              }}
              style={{
                marginTop: '10px',
                background: copied ? '#10B981' : '#6366F1',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                padding: '8px 16px',
                fontSize: '13px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {copied ? '✓ Copied!' : '📋 Copy Prompt'}
            </button>
          </div>

        </div>
      )}
    </div>
  );

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const renderInstagramContent = (data: any) => (
    <div>
      <div style={{ marginBottom: '24px', padding: '20px', backgroundColor: '#F9FAFB', borderRadius: '12px' }}>
        <h3 style={{ fontSize: '18px', fontWeight: '700', marginBottom: '12px', color: '#E1306C' }}>
          📷 Instagram Feed Post
        </h3>
        <div style={{ fontSize: '14px', color: '#6B7280', marginBottom: '8px' }}>
          Character count: {data.character_count} / 2200
        </div>
        <div style={{ fontSize: '14px', color: '#6B7280' }}>
          Best time to post: {data.best_time_to_post}
        </div>
      </div>

      <div style={{ marginBottom: '24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <h4 style={{ fontSize: '16px', fontWeight: '700', color: '#1F2937' }}>Caption</h4>
          <button
            onClick={() => copyToClipboard(data.caption)}
            style={{
              backgroundColor: copied ? '#10B981' : '#E1306C',
              color: 'white',
              padding: '8px 16px',
              border: 'none',
              borderRadius: '8px',
              fontSize: '14px',
              fontWeight: '600',
              cursor: 'pointer'
            }}
          >
            {copied ? '✓ Copied!' : '📋 Copy Caption'}
          </button>
        </div>
        <div style={{
          backgroundColor: 'white',
          padding: '20px',
          borderRadius: '12px',
          border: '2px solid #E5E7EB',
          whiteSpace: 'pre-wrap',
          fontFamily: 'system-ui',
          lineHeight: '1.6'
        }}>
          {data.caption}
        </div>
      </div>

      <div style={{ marginBottom: '24px' }}>
        <h4 style={{ fontSize: '16px', fontWeight: '700', color: '#1F2937', marginBottom: '12px' }}>Hook (First Line)</h4>
        <div style={{
          backgroundColor: '#FEF3C7',
          padding: '16px',
          borderRadius: '12px',
          border: '2px solid #F59E0B',
          fontWeight: '600'
        }}>
          {data.hook}
        </div>
      </div>

      <div style={{ marginBottom: '24px' }}>
        <h4 style={{ fontSize: '16px', fontWeight: '700', color: '#1F2937', marginBottom: '12px' }}>Hashtags</h4>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          {data.hashtags?.map((tag: string, idx: number) => (
            <span
              key={idx}
              style={{
                backgroundColor: '#E1306C',
                color: 'white',
                padding: '6px 12px',
                borderRadius: '6px',
                fontSize: '14px',
                fontWeight: '500'
              }}
            >
              #{tag}
            </span>
          ))}
        </div>
        <button
          onClick={() => copyToClipboard(data.hashtags?.map((t: string) => `#${t}`).join(' '))}
          style={{
            marginTop: '12px',
            backgroundColor: '#F3F4F6',
            color: '#4B5563',
            padding: '8px 16px',
            border: 'none',
            borderRadius: '8px',
            fontSize: '14px',
            fontWeight: '600',
            cursor: 'pointer'
          }}
        >
          📋 Copy Hashtags
        </button>
      </div>

      <div style={{ marginBottom: '24px' }}>
        <h4 style={{ fontSize: '16px', fontWeight: '700', color: '#1F2937', marginBottom: '12px' }}>Image Concept</h4>
        <div style={{
          backgroundColor: '#F3F4F6',
          padding: '16px',
          borderRadius: '12px',
          color: '#4B5563'
        }}>
          {data.image_concept}
        </div>
      </div>

      <div style={{ backgroundColor: '#DBEAFE', padding: '16px', borderRadius: '12px' }}>
        <h4 style={{ fontSize: '14px', fontWeight: '700', color: '#1E40AF', marginBottom: '8px' }}>💡 Engagement Tip</h4>
        <p style={{ fontSize: '14px', color: '#1E3A8A', margin: 0 }}>{data.engagement_tip}</p>
      </div>
    </div>
  );

  const renderLinkedInContent = (data: any) => (
    <div>
      <div style={{ marginBottom: '24px', padding: '20px', backgroundColor: '#F9FAFB', borderRadius: '12px' }}>
        <h3 style={{ fontSize: '18px', fontWeight: '700', marginBottom: '12px', color: '#0A66C2' }}>
          💼 LinkedIn Thought Leadership Post
        </h3>
        <div style={{ fontSize: '14px', color: '#6B7280', marginBottom: '8px' }}>
          Character count: {data.character_count} / 3000
        </div>
        <div style={{ fontSize: '14px', color: '#6B7280' }}>
          Best time to post: {data.best_time_to_post}
        </div>
      </div>

      <div style={{ marginBottom: '24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <h4 style={{ fontSize: '16px', fontWeight: '700', color: '#1F2937' }}>Post Text</h4>
          <button
            onClick={() => copyToClipboard(data.post_text)}
            style={{
              backgroundColor: copied ? '#10B981' : '#0A66C2',
              color: 'white',
              padding: '8px 16px',
              border: 'none',
              borderRadius: '8px',
              fontSize: '14px',
              fontWeight: '600',
              cursor: 'pointer'
            }}
          >
            {copied ? '✓ Copied!' : '📋 Copy Post'}
          </button>
        </div>
        <div style={{
          backgroundColor: 'white',
          padding: '20px',
          borderRadius: '12px',
          border: '2px solid #E5E7EB',
          whiteSpace: 'pre-wrap',
          fontFamily: 'system-ui',
          lineHeight: '1.8'
        }}>
          {data.post_text}
        </div>
      </div>

      <div style={{ marginBottom: '24px' }}>
        <h4 style={{ fontSize: '16px', fontWeight: '700', color: '#1F2937', marginBottom: '12px' }}>Hook (First 2 Lines)</h4>
        <div style={{
          backgroundColor: '#FEF3C7',
          padding: '16px',
          borderRadius: '12px',
          border: '2px solid #F59E0B',
          fontWeight: '600'
        }}>
          {data.hook}
        </div>
      </div>

      <div style={{ marginBottom: '24px' }}>
        <h4 style={{ fontSize: '16px', fontWeight: '700', color: '#1F2937', marginBottom: '12px' }}>Hashtags</h4>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          {data.hashtags?.map((tag: string, idx: number) => (
            <span
              key={idx}
              style={{
                backgroundColor: '#0A66C2',
                color: 'white',
                padding: '6px 12px',
                borderRadius: '6px',
                fontSize: '14px',
                fontWeight: '500'
              }}
            >
              #{tag}
            </span>
          ))}
        </div>
      </div>

      {data.comment_starters && (
        <div style={{ backgroundColor: '#DBEAFE', padding: '16px', borderRadius: '12px' }}>
          <h4 style={{ fontSize: '14px', fontWeight: '700', color: '#1E40AF', marginBottom: '8px' }}>💬 Comment Starters</h4>
          <ul style={{ margin: 0, paddingLeft: '20px', color: '#1E3A8A' }}>
            {data.comment_starters.map((starter: string, idx: number) => (
              <li key={idx} style={{ fontSize: '14px', marginBottom: '4px' }}>{starter}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );

  const renderTwitterContent = (data: any) => {
    if (data.content_type === 'Thread') {
      return (
        <div>
          <div style={{ marginBottom: '24px', padding: '20px', backgroundColor: '#F9FAFB', borderRadius: '12px' }}>
            <h3 style={{ fontSize: '18px', fontWeight: '700', marginBottom: '12px', color: '#1DA1F2' }}>
              🐦 Twitter Thread
            </h3>
            <div style={{ fontSize: '16px', fontWeight: '600', color: '#1F2937', marginBottom: '8px' }}>
              {data.thread_title}
            </div>
            <div style={{ fontSize: '14px', color: '#6B7280' }}>
              {data.tweets?.length || 0} tweets
            </div>
          </div>

          <div style={{ marginBottom: '24px' }}>
            {data.tweets?.map((tweet: string, idx: number) => (
              <div
                key={idx}
                style={{
                  backgroundColor: 'white',
                  padding: '16px',
                  borderRadius: '12px',
                  border: '2px solid #E5E7EB',
                  marginBottom: '12px',
                  position: 'relative'
                }}
              >
                <div style={{
                  position: 'absolute',
                  top: '16px',
                  right: '16px',
                  backgroundColor: '#1DA1F2',
                  color: 'white',
                  padding: '4px 8px',
                  borderRadius: '6px',
                  fontSize: '12px',
                  fontWeight: '600'
                }}>
                  {idx + 1}/{data.tweets.length}
                </div>
                <div style={{ whiteSpace: 'pre-wrap', fontFamily: 'system-ui', lineHeight: '1.5', paddingRight: '50px' }}>
                  {tweet}
                </div>
                <div style={{ fontSize: '12px', color: '#6B7280', marginTop: '8px' }}>
                  {tweet.length} / 280 characters
                </div>
              </div>
            ))}
          </div>

          <button
            onClick={() => copyToClipboard(data.tweets?.join('\n\n') || '')}
            style={{
              backgroundColor: copied ? '#10B981' : '#1DA1F2',
              color: 'white',
              padding: '12px 24px',
              border: 'none',
              borderRadius: '8px',
              fontSize: '16px',
              fontWeight: '600',
              cursor: 'pointer',
              width: '100%'
            }}
          >
            {copied ? '✓ Copied Entire Thread!' : '📋 Copy Entire Thread'}
          </button>
        </div>
      );
    } else if (data.content_type === 'Daily Tweets' && data.daily_tweets) {
      return (
        <div>
          <div style={{ marginBottom: '24px', padding: '20px', backgroundColor: '#F9FAFB', borderRadius: '12px' }}>
            <h3 style={{ fontSize: '18px', fontWeight: '700', marginBottom: '12px', color: '#1DA1F2' }}>
              🐦 Daily Tweets (3 Wordplay Variations)
            </h3>
            {data.theme && (
              <div style={{ fontSize: '16px', fontWeight: '600', color: '#1F2937', marginBottom: '8px' }}>
                Theme: {data.theme}
              </div>
            )}
            <div style={{ fontSize: '14px', color: '#6B7280' }}>
              3 tweets - same message, different wordplay
            </div>
          </div>

          <div style={{ marginBottom: '24px' }}>
            {data.daily_tweets.map((tweet: any, idx: number) => (
              <div
                key={idx}
                style={{
                  backgroundColor: 'white',
                  padding: '16px',
                  borderRadius: '12px',
                  border: '2px solid #E5E7EB',
                  marginBottom: '16px',
                  position: 'relative'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{
                      backgroundColor: '#1DA1F2',
                      color: 'white',
                      padding: '4px 10px',
                      borderRadius: '6px',
                      fontSize: '12px',
                      fontWeight: '700'
                    }}>
                      Tweet {idx + 1}/3
                    </span>
                    {tweet.wordplay_type && (
                      <span style={{
                        backgroundColor: '#EFF6FF',
                        color: '#1DA1F2',
                        padding: '4px 10px',
                        borderRadius: '6px',
                        fontSize: '12px',
                        fontWeight: '600',
                        border: '1px solid #BFDBFE'
                      }}>
                        {tweet.wordplay_type}
                      </span>
                    )}
                  </div>
                  <button
                    onClick={() => copyToClipboard(tweet.tweet_text)}
                    style={{
                      backgroundColor: copied ? '#10B981' : '#1DA1F2',
                      color: 'white',
                      padding: '6px 14px',
                      border: 'none',
                      borderRadius: '6px',
                      fontSize: '13px',
                      fontWeight: '600',
                      cursor: 'pointer'
                    }}
                  >
                    {copied ? '✓ Copied!' : '📋 Copy'}
                  </button>
                </div>
                <div style={{ whiteSpace: 'pre-wrap', fontFamily: 'system-ui', lineHeight: '1.5' }}>
                  {tweet.tweet_text}
                </div>
                <div style={{ fontSize: '12px', color: '#6B7280', marginTop: '8px' }}>
                  {tweet.tweet_text?.length || tweet.character_count || 0} / 280 characters
                </div>
              </div>
            ))}
          </div>

          <button
            onClick={() => copyToClipboard(data.daily_tweets?.map((t: any) => t.tweet_text).join('\n\n---\n\n') || '')}
            style={{
              backgroundColor: copied ? '#10B981' : '#1DA1F2',
              color: 'white',
              padding: '12px 24px',
              border: 'none',
              borderRadius: '8px',
              fontSize: '16px',
              fontWeight: '600',
              cursor: 'pointer',
              width: '100%'
            }}
          >
            {copied ? '✓ Copied All 3 Tweets!' : '📋 Copy All 3 Tweets'}
          </button>
        </div>
      );
    } else {
      return (
        <div>
          <div style={{ marginBottom: '24px', padding: '20px', backgroundColor: '#F9FAFB', borderRadius: '12px' }}>
            <h3 style={{ fontSize: '18px', fontWeight: '700', marginBottom: '12px', color: '#1DA1F2' }}>
              🐦 Twitter Post
            </h3>
            <div style={{ fontSize: '14px', color: '#6B7280' }}>
              {data.character_count} / 280 characters
            </div>
          </div>

          <div style={{ marginBottom: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <h4 style={{ fontSize: '16px', fontWeight: '700', color: '#1F2937' }}>Tweet</h4>
              <button
                onClick={() => copyToClipboard(data.tweet_text)}
                style={{
                  backgroundColor: copied ? '#10B981' : '#1DA1F2',
                  color: 'white',
                  padding: '8px 16px',
                  border: 'none',
                  borderRadius: '8px',
                  fontSize: '14px',
                  fontWeight: '600',
                  cursor: 'pointer'
                }}
              >
                {copied ? '✓ Copied!' : '📋 Copy Tweet'}
              </button>
            </div>
            <div style={{
              backgroundColor: 'white',
              padding: '20px',
              borderRadius: '12px',
              border: '2px solid #E5E7EB',
              whiteSpace: 'pre-wrap',
              fontFamily: 'system-ui',
              lineHeight: '1.5'
            }}>
              {data.tweet_text}
            </div>
          </div>
        </div>
      );
    }
  };

  const renderYouTubeContent = (data: any) => {
    if (data.content_type === 'Shorts') {
      return (
        <div>
          <div style={{ marginBottom: '24px', padding: '20px', backgroundColor: '#F9FAFB', borderRadius: '12px' }}>
            <h3 style={{ fontSize: '18px', fontWeight: '700', marginBottom: '12px', color: '#FF0000' }}>
              ▶️ YouTube Shorts
            </h3>
            <div style={{ fontSize: '16px', fontWeight: '600', color: '#1F2937' }}>
              {data.video_title}
            </div>
            <div style={{ fontSize: '14px', color: '#6B7280', marginTop: '8px' }}>
              Estimated length: {data.estimated_length}
            </div>
          </div>

          <div style={{ marginBottom: '24px' }}>
            <h4 style={{ fontSize: '16px', fontWeight: '700', color: '#1F2937', marginBottom: '12px' }}>Script</h4>
            <div style={{
              backgroundColor: 'white',
              padding: '20px',
              borderRadius: '12px',
              border: '2px solid #E5E7EB',
              whiteSpace: 'pre-wrap',
              fontFamily: 'monospace',
              lineHeight: '1.8'
            }}>
              {data.script}
            </div>
          </div>

          <div style={{ marginBottom: '24px' }}>
            <h4 style={{ fontSize: '16px', fontWeight: '700', color: '#1F2937', marginBottom: '12px' }}>Text Overlays</h4>
            {data.text_overlays?.map((overlay: string, idx: number) => (
              <div
                key={idx}
                style={{
                  backgroundColor: '#FEF3C7',
                  padding: '12px',
                  borderRadius: '8px',
                  marginBottom: '8px',
                  fontWeight: '600',
                  textAlign: 'center'
                }}
              >
                {overlay}
              </div>
            ))}
          </div>
        </div>
      );
    } else {
      return (
        <div>
          <div style={{ marginBottom: '24px', padding: '20px', backgroundColor: '#F9FAFB', borderRadius: '12px' }}>
            <h3 style={{ fontSize: '18px', fontWeight: '700', marginBottom: '12px', color: '#FF0000' }}>
              ▶️ YouTube Video
            </h3>
            <div style={{ fontSize: '16px', fontWeight: '600', color: '#1F2937' }}>
              {data.video_title}
            </div>
            <div style={{ fontSize: '14px', color: '#6B7280', marginTop: '8px' }}>
              Estimated length: {data.estimated_length}
            </div>
          </div>

          <div style={{ marginBottom: '24px' }}>
            <h4 style={{ fontSize: '16px', fontWeight: '700', color: '#1F2937', marginBottom: '12px' }}>Hook (0:00-0:05)</h4>
            <div style={{
              backgroundColor: '#FEE2E2',
              padding: '16px',
              borderRadius: '12px',
              border: '2px solid #EF4444',
              fontWeight: '600'
            }}>
              {data.hook_script}
            </div>
          </div>

          <div style={{ marginBottom: '24px' }}>
            <h4 style={{ fontSize: '16px', fontWeight: '700', color: '#1F2937', marginBottom: '12px' }}>Main Sections</h4>
            {data.main_sections?.map((section: any, idx: number) => (
              <div
                key={idx}
                style={{
                  backgroundColor: 'white',
                  padding: '20px',
                  borderRadius: '12px',
                  border: '2px solid #E5E7EB',
                  marginBottom: '16px'
                }}
              >
                <div style={{ display: 'flex', gap: '12px', marginBottom: '12px' }}>
                  <span style={{
                    backgroundColor: '#FF0000',
                    color: 'white',
                    padding: '4px 12px',
                    borderRadius: '6px',
                    fontSize: '14px',
                    fontWeight: '600'
                  }}>
                    {section.timestamp}
                  </span>
                  <h5 style={{ fontSize: '16px', fontWeight: '700', color: '#1F2937', margin: 0 }}>
                    {section.section_title}
                  </h5>
                </div>
                <div style={{ marginBottom: '12px', whiteSpace: 'pre-wrap', lineHeight: '1.6' }}>
                  {section.script}
                </div>
                <div style={{
                  backgroundColor: '#F3F4F6',
                  padding: '12px',
                  borderRadius: '8px',
                  fontSize: '13px',
                  color: '#6B7280'
                }}>
                  <strong>B-Roll:</strong> {section.b_roll_notes}
                </div>
              </div>
            ))}
          </div>

          <div style={{ marginBottom: '24px' }}>
            <h4 style={{ fontSize: '16px', fontWeight: '700', color: '#1F2937', marginBottom: '12px' }}>Description</h4>
            <div style={{
              backgroundColor: 'white',
              padding: '20px',
              borderRadius: '12px',
              border: '2px solid #E5E7EB',
              whiteSpace: 'pre-wrap',
              lineHeight: '1.6'
            }}>
              {data.description}
            </div>
            <button
              onClick={() => copyToClipboard(data.description)}
              style={{
                marginTop: '12px',
                backgroundColor: '#FF0000',
                color: 'white',
                padding: '8px 16px',
                border: 'none',
                borderRadius: '8px',
                fontSize: '14px',
                fontWeight: '600',
                cursor: 'pointer'
              }}
            >
              📋 Copy Description
            </button>
          </div>
        </div>
      );
    }
  };

  const renderBlogContent = (data: any) => (
    <div>
      <div style={{ marginBottom: '24px', padding: '20px', backgroundColor: '#F9FAFB', borderRadius: '12px' }}>
        <h3 style={{ fontSize: '18px', fontWeight: '700', marginBottom: '12px', color: '#10B981' }}>
          📝 Blog Post
        </h3>
        <div style={{ fontSize: '20px', fontWeight: '700', color: '#1F2937', marginBottom: '8px' }}>
          {data.title}
        </div>
        <div style={{ fontSize: '14px', color: '#6B7280', marginBottom: '4px' }}>
          Target keyword: <strong>{data.target_keyword}</strong>
        </div>
        <div style={{ fontSize: '14px', color: '#6B7280' }}>
          {data.estimated_word_count} words • {data.estimated_read_time} read
        </div>
      </div>

      <div style={{ marginBottom: '24px' }}>
        <h4 style={{ fontSize: '16px', fontWeight: '700', color: '#1F2937', marginBottom: '12px' }}>Meta Description</h4>
        <div style={{
          backgroundColor: '#E0E7FF',
          padding: '16px',
          borderRadius: '12px',
          fontSize: '14px',
          color: '#3730A3'
        }}>
          {data.meta_description}
        </div>
      </div>

      <div style={{ marginBottom: '24px' }}>
        <h4 style={{ fontSize: '16px', fontWeight: '700', color: '#1F2937', marginBottom: '12px' }}>Introduction</h4>
        <div style={{
          backgroundColor: 'white',
          padding: '20px',
          borderRadius: '12px',
          border: '2px solid #E5E7EB',
          whiteSpace: 'pre-wrap',
          lineHeight: '1.8'
        }}>
          {data.introduction}
        </div>
      </div>

      {data.sections?.map((section: any, idx: number) => (
        <div key={idx} style={{ marginBottom: '24px' }}>
          <h4 style={{
            fontSize: '18px',
            fontWeight: '700',
            color: '#1F2937',
            marginBottom: '12px',
            paddingBottom: '8px',
            borderBottom: '3px solid #10B981'
          }}>
            {section.heading}
          </h4>
          <div style={{
            backgroundColor: 'white',
            padding: '20px',
            borderRadius: '12px',
            border: '2px solid #E5E7EB',
            whiteSpace: 'pre-wrap',
            lineHeight: '1.8',
            marginBottom: '12px'
          }}>
            {section.content}
          </div>
          {section.subsections?.map((sub: any, subIdx: number) => (
            <div key={subIdx} style={{ marginLeft: '20px', marginTop: '16px' }}>
              <h5 style={{ fontSize: '16px', fontWeight: '600', color: '#4B5563', marginBottom: '8px' }}>
                {sub.heading}
              </h5>
              <div style={{
                backgroundColor: '#F9FAFB',
                padding: '16px',
                borderRadius: '12px',
                whiteSpace: 'pre-wrap',
                lineHeight: '1.6'
              }}>
                {sub.content}
              </div>
            </div>
          ))}
        </div>
      ))}

      <div style={{ marginBottom: '24px' }}>
        <h4 style={{ fontSize: '16px', fontWeight: '700', color: '#1F2937', marginBottom: '12px' }}>Conclusion</h4>
        <div style={{
          backgroundColor: 'white',
          padding: '20px',
          borderRadius: '12px',
          border: '2px solid #E5E7EB',
          whiteSpace: 'pre-wrap',
          lineHeight: '1.8'
        }}>
          {data.conclusion}
        </div>
      </div>
    </div>
  );

  const renderEmailContent = (data: any) => (
    <div>
      <div style={{ marginBottom: '24px', padding: '20px', backgroundColor: '#F9FAFB', borderRadius: '12px' }}>
        <h3 style={{ fontSize: '18px', fontWeight: '700', marginBottom: '12px', color: '#8B5CF6' }}>
          📧 Email {data.content_type === 'Newsletter' ? 'Newsletter' : 'Campaign'}
        </h3>
      </div>

      <div style={{ marginBottom: '24px' }}>
        <h4 style={{ fontSize: '16px', fontWeight: '700', color: '#1F2937', marginBottom: '12px' }}>Subject Line</h4>
        <div style={{
          backgroundColor: '#EDE9FE',
          padding: '16px',
          borderRadius: '12px',
          fontSize: '16px',
          fontWeight: '600',
          color: '#5B21B6',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <span>{data.subject_line}</span>
          <button
            onClick={() => copyToClipboard(data.subject_line)}
            style={{
              backgroundColor: '#8B5CF6',
              color: 'white',
              padding: '6px 12px',
              border: 'none',
              borderRadius: '6px',
              fontSize: '12px',
              fontWeight: '600',
              cursor: 'pointer'
            }}
          >
            📋 Copy
          </button>
        </div>
      </div>

      <div style={{ marginBottom: '24px' }}>
        <h4 style={{ fontSize: '16px', fontWeight: '700', color: '#1F2937', marginBottom: '12px' }}>Preview Text</h4>
        <div style={{
          backgroundColor: '#F3F4F6',
          padding: '16px',
          borderRadius: '12px',
          fontSize: '14px',
          color: '#4B5563'
        }}>
          {data.preview_text}
        </div>
      </div>

      {data.content_type === 'Newsletter' && data.content_blocks && (
        <div style={{ marginBottom: '24px' }}>
          <h4 style={{ fontSize: '16px', fontWeight: '700', color: '#1F2937', marginBottom: '12px' }}>Content</h4>
          {data.content_blocks.map((block: any, idx: number) => (
            <div
              key={idx}
              style={{
                backgroundColor: 'white',
                padding: '20px',
                borderRadius: '12px',
                border: '2px solid #E5E7EB',
                marginBottom: '16px'
              }}
            >
              <h5 style={{ fontSize: '16px', fontWeight: '700', color: '#1F2937', marginBottom: '12px' }}>
                {block.section_title}
              </h5>
              <div style={{ whiteSpace: 'pre-wrap', lineHeight: '1.6', marginBottom: '12px' }}>
                {block.content}
              </div>
              {block.cta_text && (
                <button style={{
                  backgroundColor: '#8B5CF6',
                  color: 'white',
                  padding: '10px 20px',
                  border: 'none',
                  borderRadius: '8px',
                  fontSize: '14px',
                  fontWeight: '600',
                  cursor: 'pointer'
                }}>
                  {block.cta_text} →
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {data.body_content && (
        <div style={{ marginBottom: '24px' }}>
          <h4 style={{ fontSize: '16px', fontWeight: '700', color: '#1F2937', marginBottom: '12px' }}>Email Body</h4>
          <div style={{
            backgroundColor: 'white',
            padding: '20px',
            borderRadius: '12px',
            border: '2px solid #E5E7EB',
            whiteSpace: 'pre-wrap',
            lineHeight: '1.8'
          }}>
            {data.body_content}
          </div>
        </div>
      )}

      <div style={{ backgroundColor: '#FEF3C7', padding: '16px', borderRadius: '12px' }}>
        <h4 style={{ fontSize: '14px', fontWeight: '700', color: '#92400E', marginBottom: '8px' }}>P.S.</h4>
        <p style={{ fontSize: '14px', color: '#78350F', margin: 0 }}>{data.ps_note}</p>
      </div>
    </div>
  );

  const renderContent = () => {
    const platform = content.content?.platform?.toLowerCase();

    if (platform?.includes('instagram')) {
      return renderInstagramContent(content.content);
    } else if (platform?.includes('linkedin')) {
      return renderLinkedInContent(content.content);
    } else if (platform?.includes('twitter')) {
      return renderTwitterContent(content.content);
    } else if (platform?.includes('youtube')) {
      return renderYouTubeContent(content.content);
    } else if (platform?.includes('blog')) {
      return renderBlogContent(content.content);
    } else if (platform?.includes('email')) {
      return renderEmailContent(content.content);
    } else {
      return (
        <div style={{
          backgroundColor: '#F3F4F6',
          padding: '20px',
          borderRadius: '12px'
        }}>
          <pre style={{ whiteSpace: 'pre-wrap', fontFamily: 'monospace' }}>
            {JSON.stringify(content.content, null, 2)}
          </pre>
        </div>
      );
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.75)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 10000,
        padding: '20px'
      }}
      onClick={onClose}
    >
      <div
        style={{
          backgroundColor: 'white',
          borderRadius: '16px',
          maxWidth: '900px',
          width: '100%',
          maxHeight: '90vh',
          overflow: 'auto',
          padding: '32px',
          position: 'relative'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          style={{
            position: 'sticky',
            top: 0,
            right: 0,
            float: 'right',
            backgroundColor: '#EF4444',
            color: 'white',
            border: 'none',
            borderRadius: '50%',
            width: '40px',
            height: '40px',
            fontSize: '20px',
            cursor: 'pointer',
            zIndex: 1
          }}
        >
          ×
        </button>

        <div style={{ clear: 'both', paddingTop: '20px' }}>
          {renderContent()}
          {/* Sprint 3: Director's Brief — transparent image art direction */}
          {brief && renderCinematicBrief(brief)}
        </div>

        <div style={{
          marginTop: '32px',
          paddingTop: '24px',
          borderTop: '2px solid #E5E7EB',
          fontSize: '12px',
          color: '#6B7280'
        }}>
          Generated: {new Date(content.generated_at).toLocaleString()}
        </div>
      </div>
    </div>
  );
};

export default ContentViewer;
