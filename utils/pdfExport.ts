import html2pdf from 'html2pdf.js';

export const exportToPDF = (htmlContent: string, filename: string) => {
  const opt = {
    margin: 0.5,
    filename: filename,
    image: { type: 'jpeg' as const, quality: 0.98 },
    html2canvas: { scale: 2 },
    jsPDF: { unit: 'in', format: 'letter', orientation: 'portrait' as const }
  };

  html2pdf().set(opt).from(htmlContent).save();
};

export const getPhaseFilename = (phase: string, brandName?: string): string => {
  const timestamp = new Date().toISOString().split('T')[0];
  const phaseNames: Record<string, string> = {
    'phase1': 'Phase_1_Market_Research',
    'phase2': 'Phase_2_Strategy_Synthesis',
    'phase3': 'Phase_3_Execution_Planning',
    'phase4': 'Phase_4_Final_Plan',
    'execution': 'Execution_Plan',
  };
  const brand = brandName ? `${brandName.replace(/\s+/g, '_')}_` : '';
  return `${brand}${phaseNames[phase] || phase}-${timestamp}.pdf`;
};

// ─── Render a JSON value as HTML for PDF ────────────────────────────────────
function renderValueHtml(value: any, depth = 0): string {
  if (value === null || value === undefined) {
    return '<span style="color:#9CA3AF;font-style:italic">Not available</span>';
  }
  if (typeof value === 'string') {
    if (value.length === 0) return '<span style="color:#9CA3AF;font-style:italic">Empty</span>';
    return `<p style="color:#374151;font-size:13px;line-height:1.7;margin:4px 0">${value.replace(/\n/g, '<br/>')}</p>`;
  }
  if (typeof value === 'number') {
    return `<span style="color:#6366F1;font-weight:700">${value.toLocaleString()}</span>`;
  }
  if (typeof value === 'boolean') {
    return `<span style="color:${value ? '#10B981' : '#EF4444'};font-weight:700">${value ? 'Yes' : 'No'}</span>`;
  }
  if (Array.isArray(value)) {
    if (value.length === 0) return '<span style="color:#9CA3AF;font-style:italic">None</span>';
    if (value.every(v => typeof v === 'string' && v.length < 100)) {
      return `<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:4px">
        ${value.map(item => `<span style="background:#F3F4F6;color:#374151;padding:3px 10px;border-radius:12px;font-size:12px;border:1px solid #E5E7EB">${item}</span>`).join('')}
      </div>`;
    }
    return `<ul style="margin:6px 0;padding-left:20px">
      ${value.map(item => `<li style="margin-bottom:6px;color:#374151;font-size:13px;line-height:1.6">${typeof item === 'object' ? renderValueHtml(item, depth + 1) : String(item)}</li>`).join('')}
    </ul>`;
  }
  if (typeof value === 'object') {
    if (depth > 2) return `<pre style="font-size:11px;background:#F9FAFB;padding:8px;border-radius:6px;overflow:auto">${JSON.stringify(value, null, 2)}</pre>`;
    return `<div style="margin-top:6px">
      ${Object.entries(value).map(([k, v]) => `
        <div style="margin-bottom:10px;padding-left:${depth > 0 ? '12px' : '0'}">
          <div style="font-size:11px;font-weight:700;color:#6B7280;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:4px">
            ${k.replace(/_/g, ' ')}
          </div>
          ${renderValueHtml(v, depth + 1)}
        </div>
      `).join('')}
    </div>`;
  }
  return `<span>${String(value)}</span>`;
}

// ─── Agent metadata ──────────────────────────────────────────────────────────
const AGENT_META: Record<string, { name: string; icon: string; color: string; bgColor: string; description: string }> = {
  market_intel: { name: 'Market Intelligence', icon: '📊', color: '#3B82F6', bgColor: '#EFF6FF', description: 'Market trends, size, growth dynamics, and industry signals' },
  competitor: { name: 'Competitor Analysis', icon: '♟️', color: '#8B5CF6', bgColor: '#F5F3FF', description: 'Competitive landscape, strategies, strengths, and gaps' },
  audience: { name: 'Audience Discovery', icon: '👥', color: '#EC4899', bgColor: '#FDF2F8', description: 'Target segments, behaviors, motivations, and pain points' },
  channel: { name: 'Channel Intelligence', icon: '📣', color: '#F59E0B', bgColor: '#FFFBEB', description: 'Marketing channel recommendations and ROI potential' },
  trend: { name: 'Trend Detection', icon: '🔥', color: '#EF4444', bgColor: '#FEF2F2', description: 'Emerging trends and content opportunities' },
  voc: { name: 'Voice of Customer', icon: '🎙️', color: '#06B6D4', bgColor: '#ECFEFF', description: 'Real customer language, reviews, objections, and buying triggers' },
  positioning: { name: 'Brand Positioning', icon: '🎯', color: '#6366F1', bgColor: '#EEF2FF', description: 'Unique market position and differentiation strategy' },
  messaging: { name: 'Messaging Architecture', icon: '💬', color: '#14B8A6', bgColor: '#F0FDFA', description: 'Core messages, taglines, and value propositions' },
  narrative: { name: 'Narrative Design', icon: '📖', color: '#F97316', bgColor: '#FFF7ED', description: 'Story frameworks, brand narratives, and emotional hooks' },
  campaign: { name: '90-Day Campaign Plan', icon: '📅', color: '#8B5CF6', bgColor: '#F5F3FF', description: 'Campaign roadmap, milestones, and phased execution' },
  content: { name: 'Content Strategy', icon: '✏️', color: '#3B82F6', bgColor: '#EFF6FF', description: 'Content pillars, topics, editorial calendar, and formats' },
  community: { name: 'Community Playbook', icon: '🤝', color: '#10B981', bgColor: '#ECFDF5', description: 'Community engagement strategy and outreach tactics' },
  performance: { name: 'Performance Framework', icon: '📈', color: '#F59E0B', bgColor: '#FFFBEB', description: 'KPIs, tracking framework, and success metrics' },
};

const PHASE_META: Record<string, { title: string; subtitle: string; color: string; agentKeys: string[] }> = {
  phase1: {
    title: 'Phase 1: Market Research & Intelligence',
    subtitle: 'Deep market analysis, competitor landscape, audience insights, and channel opportunities',
    color: '#3B82F6',
    agentKeys: ['market_intel', 'competitor', 'audience', 'channel', 'trend', 'voc'],
  },
  phase2: {
    title: 'Phase 2: Strategic Positioning',
    subtitle: 'Brand positioning, messaging framework, narrative design, and 90-day campaign strategy',
    color: '#8B5CF6',
    agentKeys: ['positioning', 'messaging', 'narrative', 'campaign'],
  },
  phase3: {
    title: 'Phase 3: Tactical Execution Planning',
    subtitle: 'Content strategy, community playbook, and performance measurement framework',
    color: '#10B981',
    agentKeys: ['content', 'community', 'performance'],
  },
};

// ─── Build HTML document for a phase PDF ────────────────────────────────────
function buildPhaseHtml(
  phaseKey: string,
  phaseData: Record<string, any>,
  brandName: string,
  campaignName: string,
): string {
  const meta = PHASE_META[phaseKey] || { title: phaseKey, subtitle: '', color: '#6366F1', agentKeys: Object.keys(phaseData) };
  const date = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

  const agentSections = meta.agentKeys
    .filter(key => phaseData[key] !== undefined)
    .map(key => {
      const data = phaseData[key];
      const agent = AGENT_META[key] || { name: key, icon: '📋', color: '#6366F1', bgColor: '#EEF2FF', description: '' };
      const isNull = data === null || data === undefined;

      return `
        <div style="margin-bottom:32px;page-break-inside:avoid">
          <div style="display:flex;align-items:center;gap:10px;margin-bottom:12px;padding-bottom:10px;border-bottom:2px solid ${agent.bgColor}">
            <div style="width:36px;height:36px;background:${agent.bgColor};border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:18px;flex-shrink:0">
              ${agent.icon}
            </div>
            <div>
              <div style="font-size:15px;font-weight:800;color:${agent.color}">${agent.name}</div>
              <div style="font-size:11px;color:#6B7280">${agent.description}</div>
            </div>
            ${isNull ? '<span style="margin-left:auto;background:#FEF2F2;color:#EF4444;padding:3px 10px;border-radius:10px;font-size:11px;font-weight:700">Failed</span>' : '<span style="margin-left:auto;background:#ECFDF5;color:#10B981;padding:3px 10px;border-radius:10px;font-size:11px;font-weight:700">Complete</span>'}
          </div>
          <div style="padding-left:4px">
            ${isNull ? '<div style="color:#9CA3AF;font-style:italic;font-size:13px">This agent did not produce output. Retry the agent before using this strategy.</div>' : renderValueHtml(data)}
          </div>
        </div>
      `;
    }).join('');

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <style>
        * { box-sizing: border-box; }
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; margin: 0; padding: 0; color: #111827; }
        h1, h2, h3, h4 { margin: 0; }
        p { margin: 0; }
        ul, ol { margin: 4px 0; }
      </style>
    </head>
    <body>
      <!-- Cover Header -->
      <div style="background:linear-gradient(135deg, ${meta.color}, ${meta.color}CC);color:white;padding:40px;margin-bottom:32px;border-radius:0">
        <div style="font-size:11px;font-weight:800;letter-spacing:2px;text-transform:uppercase;opacity:0.7;margin-bottom:8px">
          Strategic Marketing Intelligence
        </div>
        <div style="font-size:28px;font-weight:900;margin-bottom:4px">${brandName}</div>
        ${campaignName && campaignName !== brandName ? `<div style="font-size:14px;opacity:0.8;margin-bottom:16px">Campaign: ${campaignName}</div>` : '<div style="margin-bottom:16px"></div>'}
        <div style="font-size:20px;font-weight:700;margin-bottom:6px">${meta.title}</div>
        <div style="font-size:13px;opacity:0.85;margin-bottom:20px;line-height:1.5">${meta.subtitle}</div>
        <div style="display:flex;gap:20px;align-items:center">
          <div style="background:rgba(255,255,255,0.2);padding:6px 16px;border-radius:20px;font-size:12px;font-weight:600">
            Generated: ${date}
          </div>
          <div style="background:rgba(255,255,255,0.2);padding:6px 16px;border-radius:20px;font-size:12px;font-weight:600">
            ${meta.agentKeys.filter(k => phaseData[k] !== null && phaseData[k] !== undefined).length} of ${meta.agentKeys.filter(k => phaseData[k] !== undefined).length} agents completed
          </div>
        </div>
      </div>

      <!-- Content -->
      <div style="padding:0 40px 40px">
        <div style="font-size:14px;font-weight:800;color:#6B7280;text-transform:uppercase;letter-spacing:1px;margin-bottom:20px">
          Agent Analysis Reports
        </div>
        ${agentSections}
      </div>

      <!-- Footer -->
      <div style="margin-top:40px;padding:20px 40px;border-top:2px solid #F3F4F6;display:flex;justify-content:space-between;align-items:center">
        <div style="font-size:11px;color:#9CA3AF">MarketMind Pro · Strategic Intelligence Platform</div>
        <div style="font-size:11px;color:#9CA3AF">${date}</div>
      </div>
    </body>
    </html>
  `;
}

// ─── Build full strategy PDF (all phases) ────────────────────────────────────
function buildFullStrategyHtml(
  sharedState: any,
  brandName: string,
  campaignName: string,
): string {
  const date = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  const phases = [
    { key: 'phase1', data: sharedState.phase_1_outputs || {} },
    { key: 'phase2', data: sharedState.phase_2_outputs || {} },
    { key: 'phase3', data: sharedState.phase_3_outputs || {} },
  ].filter(p => Object.keys(p.data).length > 0);

  const phaseSections = phases.map(({ key, data }) => {
    const meta = PHASE_META[key];
    const agentSections = meta.agentKeys
      .filter(k => data[k] !== undefined)
      .map(k => {
        const agent = AGENT_META[k] || { name: k, icon: '📋', color: '#6366F1', bgColor: '#EEF2FF', description: '' };
        const agentData = data[k];
        const isNull = agentData === null || agentData === undefined;
        return `
          <div style="margin-bottom:24px;padding:16px;background:${agent.bgColor};border-radius:12px;page-break-inside:avoid">
            <div style="display:flex;align-items:center;gap:8px;margin-bottom:10px">
              <span style="font-size:16px">${agent.icon}</span>
              <span style="font-size:13px;font-weight:800;color:${agent.color}">${agent.name}</span>
              ${isNull ? '<span style="margin-left:auto;background:#FEF2F2;color:#EF4444;padding:2px 8px;border-radius:8px;font-size:10px;font-weight:700">Failed</span>' : ''}
            </div>
            ${isNull ? '<p style="color:#9CA3AF;font-style:italic;font-size:12px">No output generated</p>' : renderValueHtml(agentData)}
          </div>
        `;
      }).join('');

    return `
      <div style="margin-bottom:40px;page-break-before:always">
        <div style="background:linear-gradient(135deg,${meta.color},${meta.color}AA);color:white;padding:20px 24px;border-radius:12px 12px 0 0;margin-bottom:0">
          <div style="font-size:16px;font-weight:900">${meta.title}</div>
          <div style="font-size:12px;opacity:0.85;margin-top:4px">${meta.subtitle}</div>
        </div>
        <div style="border:2px solid ${meta.color}22;border-top:0;border-radius:0 0 12px 12px;padding:20px">
          ${agentSections}
        </div>
      </div>
    `;
  }).join('');

  const executionSection = sharedState.execution_layer?.daily_content ? `
    <div style="margin-bottom:40px;page-break-before:always">
      <div style="background:linear-gradient(135deg,#EF4444,#DC2626);color:white;padding:20px 24px;border-radius:12px 12px 0 0">
        <div style="font-size:16px;font-weight:900">Week 1 Content Calendar</div>
        <div style="font-size:12px;opacity:0.85;margin-top:4px">Daily content plan ready for execution</div>
      </div>
      <div style="border:2px solid #FCA5A522;border-top:0;border-radius:0 0 12px 12px;padding:20px">
        ${(Array.isArray(sharedState.execution_layer.daily_content) ? sharedState.execution_layer.daily_content :
          sharedState.execution_layer.daily_content?.week_1_content_calendar || []).map((day: any, i: number) => `
          <div style="margin-bottom:16px;padding:14px;background:#FFF7ED;border-radius:10px;page-break-inside:avoid">
            <div style="font-size:13px;font-weight:800;color:#EF4444;margin-bottom:8px">Day ${day.day_number || i + 1}: ${day.topic || 'Content'}</div>
            ${day.hook ? `<div style="margin-bottom:6px"><span style="font-size:11px;font-weight:700;color:#6B7280;text-transform:uppercase">Hook</span><p style="font-size:13px;color:#374151;margin-top:2px">${day.hook}</p></div>` : ''}
            ${day.body ? `<div style="margin-bottom:6px"><span style="font-size:11px;font-weight:700;color:#6B7280;text-transform:uppercase">Body</span><p style="font-size:13px;color:#374151;margin-top:2px;line-height:1.6">${day.body}</p></div>` : ''}
            ${day.cta ? `<div style="margin-bottom:6px"><span style="font-size:11px;font-weight:700;color:#6B7280;text-transform:uppercase">CTA</span><p style="font-size:13px;color:#6366F1;font-weight:600;margin-top:2px">${day.cta}</p></div>` : ''}
            ${day.hashtags?.length ? `<div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:6px">${day.hashtags.map((h: string) => `<span style="background:#DBEAFE;color:#1E40AF;padding:2px 8px;border-radius:8px;font-size:11px">${h}</span>`).join('')}</div>` : ''}
          </div>
        `).join('')}
      </div>
    </div>
  ` : '';

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <style>
        * { box-sizing: border-box; }
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; margin: 0; padding: 0; color: #111827; }
        h1, h2, h3, h4 { margin: 0; } p { margin: 0; } ul, ol { margin: 4px 0; }
      </style>
    </head>
    <body>
      <!-- Cover Page -->
      <div style="min-height:800px;background:linear-gradient(135deg,#1E1B4B,#312E81,#4C1D95);display:flex;flex-direction:column;justify-content:center;align-items:center;color:white;padding:60px;text-align:center">
        <div style="font-size:12px;font-weight:800;letter-spacing:3px;text-transform:uppercase;opacity:0.6;margin-bottom:16px">MarketMind Pro · Strategic Intelligence</div>
        <div style="font-size:48px;font-weight:900;margin-bottom:8px;line-height:1.1">${brandName}</div>
        ${campaignName && campaignName !== brandName ? `<div style="font-size:18px;opacity:0.7;margin-bottom:24px">Campaign: ${campaignName}</div>` : '<div style="margin-bottom:24px"></div>'}
        <div style="width:60px;height:4px;background:rgba(255,255,255,0.4);border-radius:2px;margin:0 auto 24px"></div>
        <div style="font-size:24px;font-weight:700;margin-bottom:12px">Complete Marketing Strategy</div>
        <div style="font-size:14px;opacity:0.7;margin-bottom:40px;max-width:500px;line-height:1.6">
          Comprehensive brand strategy generated by ${12} specialized AI agents
        </div>
        <div style="background:rgba(255,255,255,0.15);border:1px solid rgba(255,255,255,0.3);padding:12px 24px;border-radius:20px;font-size:13px">
          Generated: ${date}
        </div>
      </div>

      <!-- Table of Contents -->
      <div style="padding:40px;page-break-before:always">
        <div style="font-size:22px;font-weight:900;color:#111827;margin-bottom:20px">Table of Contents</div>
        ${phases.map(({ key }) => {
          const meta = PHASE_META[key];
          return `<div style="display:flex;align-items:center;gap:12px;padding:12px 0;border-bottom:1px solid #F3F4F6">
            <div style="width:32px;height:32px;background:${meta.color}22;border-radius:8px;display:flex;align-items:center;justify-content:center;flex-shrink:0">
              <span style="font-size:14px;font-weight:800;color:${meta.color}">${key.replace('phase', '')}</span>
            </div>
            <div>
              <div style="font-size:14px;font-weight:700;color:#111827">${meta.title}</div>
              <div style="font-size:12px;color:#6B7280">${meta.subtitle}</div>
            </div>
          </div>`;
        }).join('')}
        ${sharedState.execution_layer?.daily_content ? `
          <div style="display:flex;align-items:center;gap:12px;padding:12px 0;border-bottom:1px solid #F3F4F6">
            <div style="width:32px;height:32px;background:#FEF2F2;border-radius:8px;display:flex;align-items:center;justify-content:center;flex-shrink:0">
              <span style="font-size:14px;font-weight:800;color:#EF4444">W</span>
            </div>
            <div>
              <div style="font-size:14px;font-weight:700;color:#111827">Week 1 Content Calendar</div>
              <div style="font-size:12px;color:#6B7280">Daily content plan ready for execution</div>
            </div>
          </div>
        ` : ''}
      </div>

      <!-- Phase Sections -->
      ${phaseSections}
      ${executionSection}

      <!-- Footer -->
      <div style="margin-top:40px;padding:20px 40px;border-top:2px solid #F3F4F6;display:flex;justify-content:space-between;align-items:center">
        <div style="font-size:11px;color:#9CA3AF">MarketMind Pro · Strategic Intelligence Platform · ${brandName}</div>
        <div style="font-size:11px;color:#9CA3AF">${date}</div>
      </div>
    </body>
    </html>
  `;
}

// ─── Public API ───────────────────────────────────────────────────────────────

/** Export a single phase as a branded PDF */
export const exportPhasePDF = (
  phaseKey: string,
  phaseData: Record<string, any>,
  brandName: string,
  campaignName: string,
) => {
  const html = buildPhaseHtml(phaseKey, phaseData, brandName, campaignName);
  const filename = getPhaseFilename(phaseKey, brandName);
  const opt = {
    margin: [0.4, 0, 0.4, 0],
    filename,
    image: { type: 'jpeg' as const, quality: 0.95 },
    html2canvas: { scale: 2, useCORS: true },
    jsPDF: { unit: 'in', format: 'letter', orientation: 'portrait' as const },
  };
  const el = document.createElement('div');
  el.innerHTML = html;
  html2pdf().set(opt).from(el).save();
};

/** Export the complete strategy (all phases) as a single branded PDF */
export const exportFullStrategyPDF = (
  sharedState: any,
  brandName: string,
  campaignName: string,
) => {
  const html = buildFullStrategyHtml(sharedState, brandName, campaignName);
  const timestamp = new Date().toISOString().split('T')[0];
  const filename = `${brandName.replace(/\s+/g, '_')}_Complete_Strategy_${timestamp}.pdf`;
  const opt = {
    margin: [0.4, 0, 0.4, 0],
    filename,
    image: { type: 'jpeg' as const, quality: 0.95 },
    html2canvas: { scale: 2, useCORS: true },
    jsPDF: { unit: 'in', format: 'letter', orientation: 'portrait' as const },
  };
  const el = document.createElement('div');
  el.innerHTML = html;
  html2pdf().set(opt).from(el).save();
};

/** Export an HTML string as PDF (legacy/compat) */
export { exportToPDF };
