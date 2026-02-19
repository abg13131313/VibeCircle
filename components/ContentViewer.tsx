import React, { useState } from 'react';

interface ContentViewerProps {
  content: any;
  onClose: () => void;
}

export const ContentViewer: React.FC<ContentViewerProps> = ({ content, onClose }) => {
  const [copied, setCopied] = useState(false);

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
