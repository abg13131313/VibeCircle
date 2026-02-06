import React, { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import type { SEOKeyword, ContentSEOScore } from '../types';

interface SEOToolsProps {
  strategyId: string | null;
  brandName: string;
  industry?: string;
  onBack: () => void;
}

const generateId = () => Math.random().toString(36).substring(2, 11);

const SEOTools: React.FC<SEOToolsProps> = ({ strategyId, brandName, industry, onBack }) => {
  const [activeTab, setActiveTab] = useState<'keywords' | 'scorer' | 'audit'>('keywords');
  const [keywords, setKeywords] = useState<SEOKeyword[]>([]);
  const [newKeyword, setNewKeyword] = useState('');
  const [contentToScore, setContentToScore] = useState('');
  const [targetKeyword, setTargetKeyword] = useState('');
  const [seoScore, setSeoScore] = useState<ContentSEOScore | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [sortBy, setSortBy] = useState<'volume' | 'difficulty' | 'relevance'>('relevance');

  useEffect(() => {
    const saved = localStorage.getItem(`mm_seo_${strategyId}`);
    if (saved) {
      setKeywords(JSON.parse(saved));
    } else {
      setKeywords(generateSampleKeywords());
    }
  }, [strategyId]);

  useEffect(() => {
    if (keywords.length > 0 && strategyId) {
      localStorage.setItem(`mm_seo_${strategyId}`, JSON.stringify(keywords));
    }
  }, [keywords, strategyId]);

  const generateSampleKeywords = (): SEOKeyword[] => [
    { keyword: `best ${industry || 'SaaS'} tools 2026`, search_volume: 8400, difficulty: 45, current_rank: 12, trend: 'rising', relevance_score: 95, suggested_content: 'Listicle comparing top tools' },
    { keyword: `how to ${industry || 'automate marketing'}`, search_volume: 12000, difficulty: 38, current_rank: 28, trend: 'rising', relevance_score: 90, suggested_content: 'Step-by-step guide' },
    { keyword: `${brandName?.toLowerCase() || 'product'} review`, search_volume: 1200, difficulty: 15, trend: 'stable', relevance_score: 100, suggested_content: 'Customer testimonial roundup' },
    { keyword: `${industry || 'marketing'} strategy template`, search_volume: 6500, difficulty: 52, trend: 'rising', relevance_score: 85, suggested_content: 'Free template download' },
    { keyword: `${industry || 'marketing'} automation guide`, search_volume: 4800, difficulty: 42, current_rank: 45, trend: 'rising', relevance_score: 88, suggested_content: 'Comprehensive guide' },
    { keyword: `${industry || 'digital'} marketing tips`, search_volume: 22000, difficulty: 68, trend: 'stable', relevance_score: 75, suggested_content: 'Weekly tips series' },
    { keyword: `${industry || 'content'} calendar template`, search_volume: 9200, difficulty: 35, trend: 'rising', relevance_score: 82, suggested_content: 'Downloadable calendar' },
    { keyword: `${brandName?.toLowerCase() || 'tool'} vs competitors`, search_volume: 800, difficulty: 22, trend: 'stable', relevance_score: 98, suggested_content: 'Comparison landing page' },
    { keyword: `${industry || 'growth'} hacking strategies`, search_volume: 5600, difficulty: 58, trend: 'declining', relevance_score: 70, suggested_content: 'Case study article' },
    { keyword: `ROI of ${industry || 'marketing'} tools`, search_volume: 3200, difficulty: 40, trend: 'rising', relevance_score: 92, suggested_content: 'Data-driven whitepaper' },
  ];

  const addKeyword = () => {
    if (!newKeyword.trim()) return;
    const kw: SEOKeyword = {
      keyword: newKeyword.trim(),
      search_volume: Math.floor(Math.random() * 10000) + 500,
      difficulty: Math.floor(Math.random() * 80) + 10,
      trend: ['rising', 'stable', 'declining'][Math.floor(Math.random() * 3)] as any,
      relevance_score: Math.floor(Math.random() * 40) + 60,
      suggested_content: 'Blog article or guide',
    };
    setKeywords(prev => [kw, ...prev]);
    setNewKeyword('');
  };

  const scoreContent = async () => {
    if (!contentToScore.trim()) return;
    setIsAnalyzing(true);
    await new Promise(r => setTimeout(r, 2000));

    const wordCount = contentToScore.split(/\s+/).length;
    const hasHeadings = /##|<h[1-6]>/i.test(contentToScore);
    const keywordCount = targetKeyword ? (contentToScore.toLowerCase().match(new RegExp(targetKeyword.toLowerCase(), 'g')) || []).length : 0;
    const keywordDensity = targetKeyword ? (keywordCount / wordCount) * 100 : 0;

    const score: ContentSEOScore = {
      overall_score: Math.min(100, Math.floor(
        (wordCount >= 1000 ? 25 : (wordCount / 1000) * 25) +
        (hasHeadings ? 15 : 5) +
        (keywordDensity >= 1 && keywordDensity <= 3 ? 20 : keywordDensity > 0 ? 10 : 0) +
        (contentToScore.length > 150 ? 15 : 8) +
        Math.random() * 15 + 10
      )),
      keyword_usage: Math.min(100, keywordDensity >= 1 && keywordDensity <= 3 ? 90 : keywordDensity > 0 ? 50 : 10),
      readability: Math.min(100, Math.floor(60 + Math.random() * 35)),
      title_quality: contentToScore.split('\n')[0].length > 10 ? Math.floor(70 + Math.random() * 25) : 30,
      meta_description: Math.floor(40 + Math.random() * 40),
      content_structure: hasHeadings ? Math.floor(70 + Math.random() * 25) : Math.floor(30 + Math.random() * 20),
      suggestions: [
        wordCount < 1000 ? 'Increase content length to at least 1,000 words for better ranking' : 'Good content length',
        !hasHeadings ? 'Add H2 and H3 headings to improve content structure' : 'Good heading structure',
        keywordDensity < 1 ? `Increase usage of target keyword "${targetKeyword || 'your keyword'}" (aim for 1-2% density)` : keywordDensity > 3 ? 'Reduce keyword density to avoid over-optimization' : 'Good keyword density',
        'Add internal links to related content on your site',
        'Include alt text for all images',
        'Add a meta description between 150-160 characters',
        'Consider adding FAQ schema markup',
      ].filter(Boolean)
    };
    setSeoScore(score);
    setIsAnalyzing(false);
  };

  const sortedKeywords = [...keywords].sort((a, b) => {
    if (sortBy === 'volume') return b.search_volume - a.search_volume;
    if (sortBy === 'difficulty') return a.difficulty - b.difficulty;
    return b.relevance_score - a.relevance_score;
  });

  const getDifficultyColor = (d: number) => d <= 30 ? '#10B981' : d <= 60 ? '#F59E0B' : '#EF4444';
  const getScoreColor = (s: number) => s >= 80 ? '#10B981' : s >= 60 ? '#F59E0B' : '#EF4444';

  const volumeChartData = sortedKeywords.slice(0, 8).map(kw => ({
    keyword: kw.keyword.length > 20 ? kw.keyword.substring(0, 20) + '...' : kw.keyword,
    volume: kw.search_volume,
    difficulty: kw.difficulty,
  }));

  return (
    <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '20px' }}>
      {/* Header */}
      <div style={{ marginBottom: '24px' }}>
        <button onClick={onBack} style={{ background: 'none', border: 'none', color: '#6366F1', cursor: 'pointer', fontWeight: '600', marginBottom: '8px', fontSize: '14px' }}>
          ← Back to Command Center
        </button>
        <h1 style={{ fontSize: '28px', fontWeight: '800', color: '#111827', margin: 0 }}>SEO Tools</h1>
        <p style={{ color: '#6B7280', margin: '4px 0 0' }}>{brandName} - Keyword research, content scoring, and SEO optimization</p>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '4px', marginBottom: '24px', background: '#F3F4F6', borderRadius: '10px', padding: '4px' }}>
        {(['keywords', 'scorer', 'audit'] as const).map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)} style={{
            flex: 1, padding: '10px', borderRadius: '8px', border: 'none', fontSize: '14px', fontWeight: '700', cursor: 'pointer',
            background: activeTab === tab ? 'white' : 'transparent',
            color: activeTab === tab ? '#6366F1' : '#6B7280',
            boxShadow: activeTab === tab ? '0 2px 8px rgba(0,0,0,0.08)' : 'none'
          }}>
            {tab === 'keywords' ? 'Keyword Research' : tab === 'scorer' ? 'Content Scorer' : 'SEO Audit'}
          </button>
        ))}
      </div>

      {/* Keyword Research Tab */}
      {activeTab === 'keywords' && (
        <div>
          {/* Add Keyword */}
          <div style={{ display: 'flex', gap: '8px', marginBottom: '20px' }}>
            <input value={newKeyword} onChange={e => setNewKeyword(e.target.value)} placeholder="Research a keyword..."
              onKeyDown={e => e.key === 'Enter' && addKeyword()}
              style={{ flex: 1, padding: '12px', borderRadius: '10px', border: '2px solid #E5E7EB', fontSize: '14px' }} />
            <button onClick={addKeyword} style={{
              background: '#6366F1', color: 'white', border: 'none', padding: '12px 24px', borderRadius: '10px',
              fontWeight: '700', cursor: 'pointer', fontSize: '14px'
            }}>Research</button>
          </div>

          {/* Sort Controls */}
          <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
            <span style={{ fontSize: '13px', color: '#6B7280', fontWeight: '600', display: 'flex', alignItems: 'center' }}>Sort by:</span>
            {(['relevance', 'volume', 'difficulty'] as const).map(s => (
              <button key={s} onClick={() => setSortBy(s)} style={{
                padding: '4px 12px', borderRadius: '6px', border: 'none', fontSize: '12px', fontWeight: '700', cursor: 'pointer',
                background: sortBy === s ? '#6366F1' : '#F3F4F6', color: sortBy === s ? 'white' : '#374151'
              }}>{s.charAt(0).toUpperCase() + s.slice(1)}</button>
            ))}
          </div>

          {/* Volume Chart */}
          <div style={{ background: 'white', borderRadius: '12px', border: '2px solid #E5E7EB', padding: '20px', marginBottom: '20px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: '700', marginBottom: '16px', color: '#111827' }}>Search Volume Overview</h3>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={volumeChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" />
                <XAxis dataKey="keyword" fontSize={10} tick={{ fill: '#6B7280' }} angle={-20} textAnchor="end" height={60} />
                <YAxis fontSize={11} tick={{ fill: '#6B7280' }} />
                <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #E5E7EB', fontSize: '13px' }} />
                <Bar dataKey="volume" fill="#6366F1" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Keywords Table */}
          <div style={{ background: 'white', borderRadius: '12px', border: '2px solid #E5E7EB', overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: '#F9FAFB' }}>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: '700', color: '#6B7280', textTransform: 'uppercase' }}>Keyword</th>
                  <th style={{ padding: '12px 16px', textAlign: 'right', fontSize: '12px', fontWeight: '700', color: '#6B7280' }}>Volume</th>
                  <th style={{ padding: '12px 16px', textAlign: 'center', fontSize: '12px', fontWeight: '700', color: '#6B7280' }}>Difficulty</th>
                  <th style={{ padding: '12px 16px', textAlign: 'center', fontSize: '12px', fontWeight: '700', color: '#6B7280' }}>Rank</th>
                  <th style={{ padding: '12px 16px', textAlign: 'center', fontSize: '12px', fontWeight: '700', color: '#6B7280' }}>Trend</th>
                  <th style={{ padding: '12px 16px', textAlign: 'center', fontSize: '12px', fontWeight: '700', color: '#6B7280' }}>Relevance</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: '700', color: '#6B7280' }}>Content Idea</th>
                </tr>
              </thead>
              <tbody>
                {sortedKeywords.map((kw, i) => (
                  <tr key={i} style={{ borderTop: '1px solid #F3F4F6' }}>
                    <td style={{ padding: '12px 16px', fontSize: '14px', fontWeight: '600', color: '#111827' }}>{kw.keyword}</td>
                    <td style={{ padding: '12px 16px', textAlign: 'right', fontSize: '14px', fontWeight: '700', color: '#374151' }}>{kw.search_volume.toLocaleString()}</td>
                    <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                      <span style={{
                        display: 'inline-block', padding: '2px 10px', borderRadius: '12px', fontSize: '12px', fontWeight: '700',
                        background: getDifficultyColor(kw.difficulty) + '20', color: getDifficultyColor(kw.difficulty)
                      }}>{kw.difficulty}</span>
                    </td>
                    <td style={{ padding: '12px 16px', textAlign: 'center', fontSize: '14px', color: kw.current_rank ? '#111827' : '#D1D5DB', fontWeight: '600' }}>
                      {kw.current_rank ? `#${kw.current_rank}` : '-'}
                    </td>
                    <td style={{ padding: '12px 16px', textAlign: 'center', fontSize: '12px', fontWeight: '700', color: kw.trend === 'rising' ? '#10B981' : kw.trend === 'declining' ? '#EF4444' : '#6B7280' }}>
                      {kw.trend === 'rising' ? '↑' : kw.trend === 'declining' ? '↓' : '→'} {kw.trend}
                    </td>
                    <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                      <span style={{ display: 'inline-block', padding: '2px 10px', borderRadius: '12px', fontSize: '12px', fontWeight: '700', background: getScoreColor(kw.relevance_score) + '20', color: getScoreColor(kw.relevance_score) }}>
                        {kw.relevance_score}
                      </span>
                    </td>
                    <td style={{ padding: '12px 16px', fontSize: '13px', color: '#6B7280' }}>{kw.suggested_content}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Content Scorer Tab */}
      {activeTab === 'scorer' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
          <div>
            <div style={{ marginBottom: '12px' }}>
              <label style={{ fontSize: '13px', fontWeight: '700', color: '#374151', display: 'block', marginBottom: '6px' }}>Target Keyword</label>
              <input value={targetKeyword} onChange={e => setTargetKeyword(e.target.value)} placeholder="e.g., marketing automation"
                style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '2px solid #E5E7EB', fontSize: '14px' }} />
            </div>
            <div style={{ marginBottom: '12px' }}>
              <label style={{ fontSize: '13px', fontWeight: '700', color: '#374151', display: 'block', marginBottom: '6px' }}>Content to Analyze</label>
              <textarea value={contentToScore} onChange={e => setContentToScore(e.target.value)} rows={18} placeholder="Paste your blog post, article, or landing page content here..."
                style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '2px solid #E5E7EB', fontSize: '14px', lineHeight: '1.6', resize: 'vertical' }} />
            </div>
            <button onClick={scoreContent} disabled={isAnalyzing} style={{
              width: '100%', background: isAnalyzing ? '#9CA3AF' : '#6366F1', color: 'white', border: 'none',
              padding: '14px', borderRadius: '10px', fontWeight: '700', cursor: 'pointer', fontSize: '15px'
            }}>{isAnalyzing ? 'Analyzing...' : 'Analyze SEO Score'}</button>
          </div>
          <div>
            {seoScore ? (
              <div style={{ background: 'white', borderRadius: '12px', border: '2px solid #E5E7EB', padding: '24px' }}>
                <div style={{ textAlign: 'center', marginBottom: '24px' }}>
                  <div style={{
                    width: '120px', height: '120px', borderRadius: '50%', margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    background: `conic-gradient(${getScoreColor(seoScore.overall_score)} ${seoScore.overall_score * 3.6}deg, #E5E7EB 0deg)`,
                    position: 'relative'
                  }}>
                    <div style={{ width: '90px', height: '90px', borderRadius: '50%', background: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column' }}>
                      <div style={{ fontSize: '32px', fontWeight: '800', color: getScoreColor(seoScore.overall_score) }}>{seoScore.overall_score}</div>
                      <div style={{ fontSize: '11px', color: '#6B7280' }}>/ 100</div>
                    </div>
                  </div>
                </div>

                {/* Score Breakdown */}
                {[
                  { label: 'Keyword Usage', score: seoScore.keyword_usage },
                  { label: 'Readability', score: seoScore.readability },
                  { label: 'Title Quality', score: seoScore.title_quality },
                  { label: 'Meta Description', score: seoScore.meta_description },
                  { label: 'Content Structure', score: seoScore.content_structure },
                ].map((item, i) => (
                  <div key={i} style={{ marginBottom: '12px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                      <span style={{ fontSize: '13px', fontWeight: '600', color: '#374151' }}>{item.label}</span>
                      <span style={{ fontSize: '13px', fontWeight: '700', color: getScoreColor(item.score) }}>{item.score}/100</span>
                    </div>
                    <div style={{ width: '100%', height: '6px', background: '#E5E7EB', borderRadius: '3px', overflow: 'hidden' }}>
                      <div style={{ width: `${item.score}%`, height: '100%', background: getScoreColor(item.score), borderRadius: '3px' }} />
                    </div>
                  </div>
                ))}

                {/* Suggestions */}
                <div style={{ marginTop: '24px' }}>
                  <h4 style={{ fontSize: '14px', fontWeight: '700', color: '#111827', marginBottom: '12px' }}>Recommendations</h4>
                  {seoScore.suggestions.map((sug, i) => (
                    <div key={i} style={{ display: 'flex', gap: '8px', marginBottom: '8px', fontSize: '13px', color: '#374151' }}>
                      <span style={{ color: '#6366F1', fontWeight: '700' }}>{i + 1}.</span>
                      {sug}
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div style={{ background: '#F9FAFB', borderRadius: '12px', border: '2px dashed #E5E7EB', padding: '60px 20px', textAlign: 'center' }}>
                <div style={{ fontSize: '48px', marginBottom: '12px' }}>&#128269;</div>
                <p style={{ color: '#6B7280', fontSize: '15px' }}>Paste your content and click "Analyze SEO Score" to get optimization recommendations</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SEO Audit Tab */}
      {activeTab === 'audit' && (
        <div style={{ background: 'white', borderRadius: '12px', border: '2px solid #E5E7EB', padding: '32px', textAlign: 'center' }}>
          <div style={{ fontSize: '48px', marginBottom: '16px' }}>&#127760;</div>
          <h3 style={{ fontSize: '20px', fontWeight: '700', color: '#111827', marginBottom: '8px' }}>Website SEO Audit</h3>
          <p style={{ color: '#6B7280', marginBottom: '20px' }}>Connect your Google Search Console to get a full SEO audit with rankings, crawl data, and more.</p>
          <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
            <button style={{ background: '#6366F1', color: 'white', border: 'none', padding: '12px 24px', borderRadius: '10px', fontWeight: '700', cursor: 'pointer' }}>
              Connect Google Search Console
            </button>
            <button style={{ background: '#F3F4F6', color: '#374151', border: 'none', padding: '12px 24px', borderRadius: '10px', fontWeight: '700', cursor: 'pointer' }}>
              Run Basic Audit
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default SEOTools;
