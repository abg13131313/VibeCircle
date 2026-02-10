import React from 'react';
import type { ScrapedWebsiteData } from '../types';

interface WebsiteScrapingResultsProps {
  scrapedData: ScrapedWebsiteData | null;
}

export const WebsiteScrapingResults: React.FC<WebsiteScrapingResultsProps> = ({ scrapedData }) => {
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

  if (!scrapedData.success) {
    return (
      <div style={{
        maxWidth: '1000px',
        margin: '0 auto',
        padding: '30px',
        backgroundColor: '#FEF2F2',
        borderRadius: '12px',
        border: '1px solid #FECACA'
      }}>
        <h3 style={{ color: '#DC2626', fontSize: '20px', fontWeight: '600', marginBottom: '10px' }}>
          ⚠️ Website Scraping Failed
        </h3>
        <p style={{ color: '#7F1D1D', marginBottom: '10px' }}>
          {scrapedData.error || 'Unable to scrape website'}
        </p>
        {scrapedData.warning && (
          <p style={{ color: '#991B1B', fontSize: '14px' }}>
            {scrapedData.warning}
          </p>
        )}
      </div>
    );
  }

  return (
    <div style={{
      maxWidth: '1000px',
      margin: '0 auto',
      padding: '30px'
    }}>
      {/* Header */}
      <div style={{
        backgroundColor: '#ECFDF5',
        borderRadius: '12px',
        padding: '20px',
        marginBottom: '20px',
        border: '1px solid #A7F3D0'
      }}>
        <h2 style={{ fontSize: '24px', fontWeight: '700', marginBottom: '10px', color: '#065F46' }}>
          ✅ Website Successfully Scraped
        </h2>
        <p style={{ color: '#047857', fontSize: '14px', marginBottom: '10px' }}>
          URL: <a href={scrapedData.url} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'underline' }}>{scrapedData.url}</a>
        </p>
        {scrapedData.warning && (
          <p style={{ color: '#D97706', fontSize: '14px', marginTop: '10px' }}>
            ⚠️ Warning: {scrapedData.warning}
          </p>
        )}
      </div>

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
            <p style={{ fontSize: '14px', fontWeight: '600', color: '#6B7280', marginBottom: '4px' }}>Images</p>
            <p style={{ fontSize: '24px', fontWeight: '700', color: '#1F2937' }}>{scrapedData.content.images.length}</p>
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
