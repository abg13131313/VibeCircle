import React, { useState } from 'react';
import type { ScrapedWebsiteData, ConfidenceLevel } from '../types';

interface WebsiteScrapingResultsProps {
  scrapedData: ScrapedWebsiteData | null;
  /** Called when user pastes homepage copy as fallback */
  onManualPaste?: (pastedText: string) => void;
}

const CONFIDENCE_COLORS: Record<ConfidenceLevel, { bg: string; text: string; label: string }> = {
  high: { bg: '#D1FAE5', text: '#065F46', label: 'High' },
  medium: { bg: '#DBEAFE', text: '#1E40AF', label: 'Medium' },
  low: { bg: '#FEF3C7', text: '#92400E', label: 'Low' },
  missing: { bg: '#FEE2E2', text: '#991B1B', label: 'Missing' },
};

const ConfidenceBadge: React.FC<{ level?: ConfidenceLevel }> = ({ level = 'missing' }) => {
  const c = CONFIDENCE_COLORS[level];
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: '3px',
      background: c.bg, color: c.text,
      padding: '1px 7px', borderRadius: '10px',
      fontSize: '10px', fontWeight: 700,
    }}>
      {c.label}
    </span>
  );
};

export const WebsiteScrapingResults: React.FC<WebsiteScrapingResultsProps> = ({ scrapedData, onManualPaste }) => {
  const [pastedText, setPastedText] = useState('');
  const [pasteSaved, setPasteSaved] = useState(false);
  if (!scrapedData) {
    return (
      <div style={{
        maxWidth: '1000px',
        margin: '0 auto',
        padding: '30px',
        backgroundColor: '#F9FAFB',
        borderRadius: '12px',
        border: '1px solid #E5E7EB'
      }}>
        <p style={{ color: '#6B7280', textAlign: 'center' }}>
          No website data available. Please provide a website URL in the input form.
        </p>
      </div>
    );
  }

  const handlePasteSubmit = () => {
    if (pastedText.trim() && onManualPaste) {
      onManualPaste(pastedText.trim());
      setPasteSaved(true);
    }
  };

  // Layer 4: Scraping completely failed — show manual paste UI
  if (!scrapedData.success || scrapedData.scrape_method === 'failed') {
    return (
      <div style={{ maxWidth: '1000px', margin: '0 auto', padding: '30px' }}>
        <div style={{
          backgroundColor: '#FEF2F2', borderRadius: '12px', border: '1px solid #FECACA', padding: '20px', marginBottom: '20px'
        }}>
          <h3 style={{ color: '#DC2626', fontSize: '18px', fontWeight: '700', marginBottom: '8px' }}>
            Website Could Not Be Scraped
          </h3>
          <p style={{ color: '#7F1D1D', marginBottom: '8px', fontSize: '14px' }}>
            {scrapedData.error || 'The website could not be fetched. Common causes: bot protection, login wall, or slow response.'}
          </p>
          {scrapedData.scrape_layers_attempted && (
            <p style={{ color: '#991B1B', fontSize: '12px' }}>
              Layers attempted: {scrapedData.scrape_layers_attempted.join(' → ')}
            </p>
          )}
        </div>

        {/* Manual paste fallback */}
        <div style={{
          backgroundColor: '#FFFBEB', borderRadius: '12px', border: '1px solid #FDE68A', padding: '24px'
        }}>
          <h4 style={{ fontSize: '16px', fontWeight: '700', color: '#92400E', marginBottom: '8px' }}>
            Paste Your Homepage Copy (Recommended)
          </h4>
          <p style={{ fontSize: '13px', color: '#78350F', marginBottom: '16px', lineHeight: '1.6' }}>
            Copy the text from your homepage and paste it below. The AI agents will use this to extract features, value propositions, and target customer language — producing a much richer strategy than manual input alone.
          </p>
          {pasteSaved ? (
            <div style={{ background: '#D1FAE5', borderRadius: '8px', padding: '12px', color: '#065F46', fontSize: '14px', fontWeight: '600' }}>
              Content saved. The AI agents will use your pasted homepage copy for analysis.
            </div>
          ) : (
            <>
              <textarea
                value={pastedText}
                onChange={(e) => setPastedText(e.target.value)}
                placeholder="Paste your homepage text here — headlines, feature descriptions, testimonials, CTAs..."
                style={{
                  width: '100%', minHeight: '160px', padding: '12px', borderRadius: '8px',
                  border: '1px solid #D97706', fontSize: '13px', lineHeight: '1.6',
                  resize: 'vertical', fontFamily: 'inherit', boxSizing: 'border-box',
                }}
              />
              <div style={{ marginTop: '12px', display: 'flex', gap: '10px', alignItems: 'center' }}>
                <button
                  onClick={handlePasteSubmit}
                  disabled={!pastedText.trim()}
                  style={{
                    background: pastedText.trim() ? '#D97706' : '#E5E7EB',
                    color: pastedText.trim() ? 'white' : '#9CA3AF',
                    border: 'none', borderRadius: '8px', padding: '10px 20px',
                    fontSize: '14px', fontWeight: '700', cursor: pastedText.trim() ? 'pointer' : 'default',
                  }}
                >
                  Save Homepage Copy
                </button>
                <span style={{ fontSize: '12px', color: '#9CA3AF' }}>
                  The strategy will use this text for all AI analysis
                </span>
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  // Show metadata-only warning if scrape was partial
  const isPartialScrape = scrapedData.scrape_method === 'metadata_only';
  const scrapeMethodLabel: Record<string, string> = {
    direct: 'Full page scraped',
    readability: 'Page scraped (boilerplate stripped)',
    metadata_only: 'Metadata only — limited data extracted',
    failed: 'Failed',
  };

  return (
    <div style={{ maxWidth: '1000px', margin: '0 auto', padding: '30px' }}>
      {/* Header */}
      <div style={{
        backgroundColor: isPartialScrape ? '#FFFBEB' : '#ECFDF5',
        borderRadius: '12px', padding: '20px', marginBottom: '20px',
        border: `1px solid ${isPartialScrape ? '#FDE68A' : '#A7F3D0'}`,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
          <h2 style={{ fontSize: '20px', fontWeight: '700', color: isPartialScrape ? '#92400E' : '#065F46', margin: 0 }}>
            {isPartialScrape ? 'Partial Scrape' : 'Website Scraped'} — {scrapeMethodLabel[scrapedData.scrape_method || 'direct']}
          </h2>
          {scrapedData.requires_manual_input && (
            <span style={{
              background: '#FEF3C7', color: '#92400E', padding: '3px 10px',
              borderRadius: '12px', fontSize: '11px', fontWeight: 700,
            }}>
              Manual input needed
            </span>
          )}
        </div>
        <p style={{ color: isPartialScrape ? '#78350F' : '#047857', fontSize: '13px', margin: '0 0 6px' }}>
          URL: <a href={scrapedData.url} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'underline' }}>{scrapedData.url}</a>
        </p>
        {scrapedData.warning && (
          <p style={{ color: '#D97706', fontSize: '13px', marginTop: '8px' }}>
            ⚠️ {scrapedData.warning}
          </p>
        )}

        {/* Manual paste for partial scrapes */}
        {scrapedData.requires_manual_input && onManualPaste && !pasteSaved && (
          <div style={{ marginTop: '14px', borderTop: '1px solid #FDE68A', paddingTop: '14px' }}>
            <p style={{ fontSize: '13px', color: '#78350F', marginBottom: '8px', fontWeight: 600 }}>
              Paste homepage copy to improve analysis:
            </p>
            <textarea
              value={pastedText}
              onChange={(e) => setPastedText(e.target.value)}
              placeholder="Paste key text from your homepage for richer AI analysis..."
              style={{
                width: '100%', minHeight: '100px', padding: '10px', borderRadius: '8px',
                border: '1px solid #D97706', fontSize: '13px', resize: 'vertical',
                fontFamily: 'inherit', boxSizing: 'border-box',
              }}
            />
            <button
              onClick={handlePasteSubmit}
              disabled={!pastedText.trim()}
              style={{
                marginTop: '8px', background: '#D97706', color: 'white',
                border: 'none', borderRadius: '6px', padding: '8px 16px',
                fontSize: '13px', fontWeight: '600', cursor: 'pointer',
              }}
            >
              Add Homepage Copy
            </button>
          </div>
        )}
        {pasteSaved && (
          <p style={{ marginTop: '10px', color: '#065F46', fontSize: '13px', fontWeight: 600 }}>
            Homepage copy saved — AI agents will use it for analysis.
          </p>
        )}
      </div>

      {/* Confidence summary */}
      {(scrapedData.product_name || scrapedData.tagline || scrapedData.key_features) && (
        <div style={{
          background: 'white', borderRadius: '12px', border: '1px solid #E5E7EB', padding: '20px', marginBottom: '20px'
        }}>
          <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#1F2937', marginBottom: '14px' }}>
            Extracted Intelligence
          </h3>
          <div style={{ display: 'grid', gap: '10px' }}>
            {[
              { label: 'Product Name', field: scrapedData.product_name },
              { label: 'Tagline / Description', field: scrapedData.tagline },
              { label: 'Primary Headline', field: scrapedData.headline },
              { label: 'Pricing Model', field: scrapedData.pricing_model },
              { label: 'Brand Voice', field: scrapedData.brand_voice },
            ].map(({ label, field }) => field && (
              <div key={label} style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px' }}>
                <div style={{ flex: 1 }}>
                  <span style={{ fontSize: '12px', fontWeight: 600, color: '#6B7280', display: 'block', marginBottom: '2px' }}>{label}</span>
                  <span style={{ fontSize: '14px', color: '#111827' }}>{field.value || <em style={{ color: '#9CA3AF' }}>Not found</em>}</span>
                </div>
                <ConfidenceBadge level={field.confidence} />
              </div>
            ))}
          </div>

          {/* Feature list */}
          {scrapedData.key_features?.value?.length > 0 && (
            <div style={{ marginTop: '14px', borderTop: '1px solid #F3F4F6', paddingTop: '14px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ fontSize: '13px', fontWeight: '600', color: '#374151' }}>Key Features ({scrapedData.key_features.value.length})</span>
                <ConfidenceBadge level={scrapedData.key_features.confidence} />
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {scrapedData.key_features.value.slice(0, 8).map((f: string, i: number) => (
                  <span key={i} style={{
                    background: '#EEF2FF', color: '#4338CA',
                    padding: '3px 10px', borderRadius: '12px', fontSize: '12px', fontWeight: 500,
                  }}>{f}</span>
                ))}
              </div>
            </div>
          )}

          {/* Value props */}
          {scrapedData.value_propositions?.value?.length > 0 && (
            <div style={{ marginTop: '14px', borderTop: '1px solid #F3F4F6', paddingTop: '14px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ fontSize: '13px', fontWeight: '600', color: '#374151' }}>Value Propositions</span>
                <ConfidenceBadge level={scrapedData.value_propositions.confidence} />
              </div>
              <ul style={{ margin: 0, paddingLeft: '16px' }}>
                {scrapedData.value_propositions.value.slice(0, 5).map((v: string, i: number) => (
                  <li key={i} style={{ fontSize: '13px', color: '#374151', marginBottom: '4px' }}>{v}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Social proof */}
          {(scrapedData.social_proof?.value?.numbers?.length > 0 || scrapedData.social_proof?.value?.testimonials?.length > 0) && (
            <div style={{ marginTop: '14px', borderTop: '1px solid #F3F4F6', paddingTop: '14px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ fontSize: '13px', fontWeight: '600', color: '#374151' }}>Social Proof</span>
                <ConfidenceBadge level={scrapedData.social_proof?.confidence} />
              </div>
              {scrapedData.social_proof?.value?.numbers?.map((n: string, i: number) => (
                <div key={i} style={{ fontSize: '13px', color: '#059669', fontWeight: 600, marginBottom: '3px' }}>{n}</div>
              ))}
              {scrapedData.social_proof?.value?.testimonials?.map((t: string, i: number) => (
                <div key={i} style={{ fontSize: '13px', color: '#374151', fontStyle: 'italic', marginBottom: '3px' }}>"{t}"</div>
              ))}
            </div>
          )}

          {/* Social handles */}
          {scrapedData.social_media_handles?.value && Object.keys(scrapedData.social_media_handles.value).length > 0 && (
            <div style={{ marginTop: '14px', borderTop: '1px solid #F3F4F6', paddingTop: '14px' }}>
              <span style={{ fontSize: '13px', fontWeight: '600', color: '#374151', display: 'block', marginBottom: '6px' }}>Social Handles Found</span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {Object.entries(scrapedData.social_media_handles.value).map(([platform, handle]) => (
                  <span key={platform} style={{
                    background: '#F0FDF4', color: '#15803D', padding: '3px 10px',
                    borderRadius: '12px', fontSize: '12px', fontWeight: 500,
                  }}>
                    {platform}: @{handle as string}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Metadata Section */}
      {(scrapedData.metadata.title || scrapedData.metadata.description) && (
        <div style={{
          backgroundColor: '#FFFFFF',
          borderRadius: '12px',
          padding: '20px',
          marginBottom: '20px',
          border: '1px solid #E5E7EB'
        }}>
          <h3 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '15px', color: '#1F2937' }}>
            📄 Website Metadata
          </h3>
          {scrapedData.metadata.title && (
            <div style={{ marginBottom: '12px' }}>
              <p style={{ fontSize: '14px', fontWeight: '600', color: '#6B7280', marginBottom: '4px' }}>Title:</p>
              <p style={{ fontSize: '16px', color: '#1F2937' }}>{scrapedData.metadata.title}</p>
            </div>
          )}
          {scrapedData.metadata.description && (
            <div style={{ marginBottom: '12px' }}>
              <p style={{ fontSize: '14px', fontWeight: '600', color: '#6B7280', marginBottom: '4px' }}>Description:</p>
              <p style={{ fontSize: '14px', color: '#374151' }}>{scrapedData.metadata.description}</p>
            </div>
          )}
          {scrapedData.metadata.og_image && (
            <div style={{ marginTop: '15px' }}>
              <p style={{ fontSize: '14px', fontWeight: '600', color: '#6B7280', marginBottom: '8px' }}>Open Graph Image:</p>
              <img src={scrapedData.metadata.og_image} alt="OG Preview" style={{ maxWidth: '300px', borderRadius: '8px', border: '1px solid #E5E7EB' }} />
            </div>
          )}
        </div>
      )}

      {/* Extracted Insights Section */}
      <div style={{
        backgroundColor: '#FFFFFF',
        borderRadius: '12px',
        padding: '20px',
        marginBottom: '20px',
        border: '1px solid #E5E7EB'
      }}>
        <h3 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '15px', color: '#1F2937' }}>
          💡 Extracted Insights
        </h3>

        {/* Product Features */}
        {scrapedData.extracted_info.product_features.length > 0 && (
          <div style={{ marginBottom: '20px' }}>
            <h4 style={{ fontSize: '16px', fontWeight: '600', color: '#374151', marginBottom: '10px' }}>
              🎯 Product Features ({scrapedData.extracted_info.product_features.length})
            </h4>
            <ul style={{ paddingLeft: '20px', color: '#4B5563' }}>
              {scrapedData.extracted_info.product_features.map((feature, idx) => (
                <li key={idx} style={{ marginBottom: '6px', fontSize: '14px' }}>{feature}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Value Propositions */}
        {scrapedData.extracted_info.value_propositions.length > 0 && (
          <div style={{ marginBottom: '20px' }}>
            <h4 style={{ fontSize: '16px', fontWeight: '600', color: '#374151', marginBottom: '10px' }}>
              💎 Value Propositions ({scrapedData.extracted_info.value_propositions.length})
            </h4>
            <ul style={{ paddingLeft: '20px', color: '#4B5563' }}>
              {scrapedData.extracted_info.value_propositions.map((vp, idx) => (
                <li key={idx} style={{ marginBottom: '6px', fontSize: '14px' }}>{vp}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Unique Selling Points */}
        {scrapedData.extracted_info.unique_selling_points.length > 0 && (
          <div style={{ marginBottom: '20px' }}>
            <h4 style={{ fontSize: '16px', fontWeight: '600', color: '#374151', marginBottom: '10px' }}>
              ⭐ Unique Selling Points ({scrapedData.extracted_info.unique_selling_points.length})
            </h4>
            <ul style={{ paddingLeft: '20px', color: '#4B5563' }}>
              {scrapedData.extracted_info.unique_selling_points.map((usp, idx) => (
                <li key={idx} style={{ marginBottom: '6px', fontSize: '14px' }}>{usp}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Target Audience Hints */}
        {scrapedData.extracted_info.target_audience_hints.length > 0 && (
          <div style={{ marginBottom: '20px' }}>
            <h4 style={{ fontSize: '16px', fontWeight: '600', color: '#374151', marginBottom: '10px' }}>
              👥 Target Audience Hints ({scrapedData.extracted_info.target_audience_hints.length})
            </h4>
            <ul style={{ paddingLeft: '20px', color: '#4B5563' }}>
              {scrapedData.extracted_info.target_audience_hints.map((hint, idx) => (
                <li key={idx} style={{ marginBottom: '6px', fontSize: '14px' }}>{hint}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Company Mission */}
        {scrapedData.extracted_info.company_mission && (
          <div style={{ marginBottom: '20px' }}>
            <h4 style={{ fontSize: '16px', fontWeight: '600', color: '#374151', marginBottom: '10px' }}>
              🎯 Company Mission
            </h4>
            <p style={{ fontSize: '14px', color: '#4B5563', fontStyle: 'italic' }}>
              {scrapedData.extracted_info.company_mission}
            </p>
          </div>
        )}
      </div>

      {/* Content Structure Section */}
      <div style={{
        backgroundColor: '#FFFFFF',
        borderRadius: '12px',
        padding: '20px',
        marginBottom: '20px',
        border: '1px solid #E5E7EB'
      }}>
        <h3 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '15px', color: '#1F2937' }}>
          📊 Content Structure
        </h3>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '15px' }}>
          <div style={{ padding: '15px', backgroundColor: '#F9FAFB', borderRadius: '8px' }}>
            <p style={{ fontSize: '14px', fontWeight: '600', color: '#6B7280', marginBottom: '4px' }}>H1 Headings</p>
            <p style={{ fontSize: '24px', fontWeight: '700', color: '#1F2937' }}>{scrapedData.content.headings.h1.length}</p>
          </div>
          <div style={{ padding: '15px', backgroundColor: '#F9FAFB', borderRadius: '8px' }}>
            <p style={{ fontSize: '14px', fontWeight: '600', color: '#6B7280', marginBottom: '4px' }}>H2 Headings</p>
            <p style={{ fontSize: '24px', fontWeight: '700', color: '#1F2937' }}>{scrapedData.content.headings.h2.length}</p>
          </div>
          <div style={{ padding: '15px', backgroundColor: '#F9FAFB', borderRadius: '8px' }}>
            <p style={{ fontSize: '14px', fontWeight: '600', color: '#6B7280', marginBottom: '4px' }}>Paragraphs</p>
            <p style={{ fontSize: '24px', fontWeight: '700', color: '#1F2937' }}>{scrapedData.content.paragraphs.length}</p>
          </div>
          <div style={{ padding: '15px', backgroundColor: '#F9FAFB', borderRadius: '8px' }}>
            <p style={{ fontSize: '14px', fontWeight: '600', color: '#6B7280', marginBottom: '4px' }}>CTAs Found</p>
            <p style={{ fontSize: '24px', fontWeight: '700', color: '#1F2937' }}>{scrapedData.ctas?.value?.length ?? 0}</p>
          </div>
        </div>
      </div>

      {/* Site Structure Section */}
      <div style={{
        backgroundColor: '#FFFFFF',
        borderRadius: '12px',
        padding: '20px',
        border: '1px solid #E5E7EB'
      }}>
        <h3 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '15px', color: '#1F2937' }}>
          🏗️ Site Structure
        </h3>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
          {scrapedData.structure.hasNav && (
            <span style={{ padding: '6px 12px', backgroundColor: '#DBEAFE', color: '#1E40AF', borderRadius: '6px', fontSize: '14px', fontWeight: '500' }}>
              ✓ Navigation
            </span>
          )}
          {scrapedData.structure.hasFooter && (
            <span style={{ padding: '6px 12px', backgroundColor: '#DBEAFE', color: '#1E40AF', borderRadius: '6px', fontSize: '14px', fontWeight: '500' }}>
              ✓ Footer
            </span>
          )}
          {scrapedData.structure.hasBlog && (
            <span style={{ padding: '6px 12px', backgroundColor: '#DBEAFE', color: '#1E40AF', borderRadius: '6px', fontSize: '14px', fontWeight: '500' }}>
              ✓ Blog
            </span>
          )}
          {scrapedData.structure.hasProducts && (
            <span style={{ padding: '6px 12px', backgroundColor: '#DBEAFE', color: '#1E40AF', borderRadius: '6px', fontSize: '14px', fontWeight: '500' }}>
              ✓ Products
            </span>
          )}
          {scrapedData.structure.hasPricing && (
            <span style={{ padding: '6px 12px', backgroundColor: '#DBEAFE', color: '#1E40AF', borderRadius: '6px', fontSize: '14px', fontWeight: '500' }}>
              ✓ Pricing
            </span>
          )}
          {scrapedData.structure.hasAbout && (
            <span style={{ padding: '6px 12px', backgroundColor: '#DBEAFE', color: '#1E40AF', borderRadius: '6px', fontSize: '14px', fontWeight: '500' }}>
              ✓ About
            </span>
          )}
          {scrapedData.structure.hasContact && (
            <span style={{ padding: '6px 12px', backgroundColor: '#DBEAFE', color: '#1E40AF', borderRadius: '6px', fontSize: '14px', fontWeight: '500' }}>
              ✓ Contact
            </span>
          )}
        </div>
      </div>

      {/* Usage Tracking Section */}
      <div style={{
        backgroundColor: '#FEF3C7',
        borderRadius: '12px',
        padding: '20px',
        marginTop: '20px',
        border: '1px solid #FDE68A'
      }}>
        <h3 style={{ fontSize: '16px', fontWeight: '600', marginBottom: '10px', color: '#92400E' }}>
          📋 How This Data is Used
        </h3>
        <p style={{ fontSize: '14px', color: '#78350F', lineHeight: '1.6' }}>
          The scraped website data is automatically used throughout the marketing strategy generation process:
        </p>
        <ul style={{ paddingLeft: '20px', color: '#78350F', fontSize: '14px', marginTop: '10px' }}>
          <li style={{ marginBottom: '6px' }}><strong>Orchestrator Agent:</strong> Merges scraped data with your manual input to create an enriched product snapshot</li>
          <li style={{ marginBottom: '6px' }}><strong>Phase 1 (Research):</strong> Market intelligence and competitor analysis agents use extracted features and value propositions</li>
          <li style={{ marginBottom: '6px' }}><strong>Phase 2 (Strategy):</strong> Positioning and messaging agents leverage company mission and USPs</li>
          <li style={{ marginBottom: '6px' }}><strong>Phase 3 (Tactics):</strong> Content strategy uses product features and audience hints</li>
          <li style={{ marginBottom: '6px' }}><strong>Content Generation:</strong> Daily content creation aligns with brand voice discovered from website copy</li>
        </ul>
      </div>
    </div>
  );
};
