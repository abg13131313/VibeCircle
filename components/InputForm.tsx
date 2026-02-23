
import React, { useState, useEffect, useRef } from 'react';
import { UserInput } from '../types';
import { extractTextFromPDF } from '../services/geminiService';

interface Props {
  onSubmit: (input: UserInput) => void;
  isLoading: boolean;
  initialData?: UserInput | null; // Add support for pre-filled data
  viewMode?: boolean; // Add view-only mode to show filled data
}

const STEP_META = [
  { title: 'Brand Foundation', subtitle: 'Who you are and what you offer' },
  { title: 'Business Context', subtitle: 'Your industry, stage, and goals' },
  { title: 'Target Audience', subtitle: 'Who you serve and their struggles' },
  { title: 'Competitive Landscape', subtitle: 'How you stand apart' },
  { title: 'Brand Identity', subtitle: 'Your values, story, and promise' },
  { title: 'Brand Voice', subtitle: 'How you communicate' },
  { title: 'Current Channels', subtitle: 'Where you are today' },
  { title: 'Review & Launch', subtitle: 'Confirm your strategy brief' },
];

const CHANNEL_OPTIONS = [
  'Instagram', 'LinkedIn', 'Twitter/X', 'YouTube', 'TikTok',
  'Blog', 'Email Marketing', 'Facebook', 'Pinterest', 'Podcast'
];

const GEOGRAPHY_OPTIONS = [
  'United States', 'Canada', 'United Kingdom', 'Europe', 'Australia',
  'India', 'Southeast Asia', 'Latin America', 'Middle East', 'Africa', 'Global'
];

const VALUE_PRESETS = [
  'Innovation', 'Transparency', 'Quality', 'Sustainability', 'Community',
  'Simplicity', 'Trust', 'Empowerment', 'Speed', 'Affordability',
  'Education', 'Creativity'
];

const TONE_PRESETS = [
  'Authoritative', 'Friendly', 'Witty', 'Inspirational', 'Direct',
  'Empathetic', 'Bold', 'Educational', 'Conversational', 'Provocative'
];

const InputForm: React.FC<Props> = ({ onSubmit, isLoading, initialData, viewMode = false }) => {
  const [currentStep, setCurrentStep] = useState(1);
  const totalSteps = 8;

  /**
   * Sprint 0 — Progressive disclosure intake.
   * Stage 1: 3 fields only, launches immediately.
   * Stage 2: Optional multi-step refinement (existing form).
   * viewMode bypasses Stage 1 and shows full form.
   */
  const [formStage, setFormStage] = useState<'stage1' | 'stage2'>(viewMode || initialData ? 'stage2' : 'stage1');

  // Initialize form data from props or empty
  const getInitialFormData = () => {
    if (!initialData) {
      return {
        campaign_name: '',
        product_name: '',
        brand_logo: '',
        website_url: '',
        one_line_description: '',
        business_brief: '',
        industry: '',
        stage: 'early_traction',
        primary_goal: 'leads',
        goal_details: '',
        ideal_customer: '',
        pain_point: '',
        geography: [] as string[],
        company_size: '',
        known_competitors: '',
        differentiation: '',
        brand_values: [] as string[],
        brand_promise: '',
        brand_story: '',
        tone_keywords: [] as string[],
        visual_style_preference: 'modern_minimal',
        communication_style: 'founder_authentic',
        content_creator: 'founder',
        available_time: 'medium',
        active_channels: [] as string[],
        biggest_challenge: '',
        current_audience_size: '',
        content_frequency: 'few_per_week',
        monthly_budget: '',
      };
    }

    // Map UserInput to form data
    return {
      campaign_name: initialData.campaign_name || '',
      product_name: initialData.product?.name || initialData.brand_name || '',
      brand_logo: initialData.brand_logo || '',
      website_url: initialData.product?.url || '',
      one_line_description: initialData.product?.one_line_description || '',
      business_brief: initialData.product?.business_brief || '',
      industry: initialData.business?.industry || '',
      stage: initialData.business?.stage || 'early_traction',
      primary_goal: initialData.business?.primary_goal || 'leads',
      goal_details: initialData.business?.goal_details || '',
      ideal_customer: initialData.target_market?.ideal_customer || '',
      pain_point: initialData.target_market?.pain_point || '',
      geography: initialData.target_market?.geography || [],
      company_size: initialData.target_market?.company_size || '',
      known_competitors: initialData.competitive?.known_competitors?.join(', ') || '',
      differentiation: initialData.competitive?.differentiation || '',
      brand_values: initialData.brand_identity?.brand_values || [],
      brand_promise: initialData.brand_identity?.brand_promise || '',
      brand_story: initialData.brand_identity?.brand_story || '',
      tone_keywords: initialData.brand_identity?.tone_keywords || [],
      visual_style_preference: initialData.brand_identity?.visual_style_preference || 'modern_minimal',
      communication_style: initialData.brand_personality?.communication_style || 'founder_authentic',
      content_creator: initialData.brand_personality?.content_creator || 'founder',
      available_time: initialData.brand_personality?.available_time || 'medium',
      active_channels: initialData.current_state?.active_channels || [],
      biggest_challenge: initialData.current_state?.biggest_challenge || '',
      current_audience_size: initialData.current_state?.current_audience_size || '',
      content_frequency: initialData.current_state?.content_frequency || 'few_per_week',
      monthly_budget: initialData.monthly_budget?.toString() || '',
    };
  };

  const [formData, setFormData] = useState(getInitialFormData());

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isPdfExtracting, setIsPdfExtracting] = useState(false);

  // Auto-save indicator — debounced 1.5s after last change
  const [autoSaveState, setAutoSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const autoSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    if (viewMode) return;
    setAutoSaveState('saving');
    if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
    autoSaveTimerRef.current = setTimeout(() => {
      setAutoSaveState('saved');
      // Revert to idle after 3s so the indicator doesn't linger forever
      setTimeout(() => setAutoSaveState('idle'), 3000);
    }, 1500);
    return () => {
      if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formData]);

  /** Handle PDF upload: send to Gemini, extract text, append to business_brief */
  const handlePdfUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsPdfExtracting(true);
    const reader = new FileReader();
    reader.onload = async (ev) => {
      try {
        const dataUrl = ev.target?.result as string;
        const base64 = dataUrl.split(',')[1];
        const extracted = await extractTextFromPDF(base64);
        setFormData(prev => ({
          ...prev,
          business_brief: prev.business_brief
            ? prev.business_brief + '\n\n--- From PDF: ' + file.name + ' ---\n' + extracted
            : '--- From PDF: ' + file.name + ' ---\n' + extracted,
        }));
      } catch {
        alert('Could not extract text from this PDF. Please paste your content directly into the text box.');
      } finally {
        setIsPdfExtracting(false);
        // Reset input so the same file can be re-uploaded if needed
        e.target.value = '';
      }
    };
    reader.readAsDataURL(file);
  };

  /** Stage 1 quick-launch: submit with the quick form + sensible defaults */
  const handleStage1Submit = () => {
    const stage1Errors: Record<string, string> = {};
    if (!formData.business_brief.trim()) stage1Errors.business_brief = 'Please describe your business — this is the primary input for the AI agents';
    if (!formData.one_line_description.trim()) stage1Errors.one_line_description = 'Please add a one-sentence summary';
    if (!formData.ideal_customer.trim()) stage1Errors.ideal_customer = 'Please describe your primary customer';
    if (formData.geography.length === 0) stage1Errors.geography = 'Please select at least one market';
    setErrors(stage1Errors);
    if (Object.keys(stage1Errors).length > 0) return;

    const input: UserInput = {
      campaign_name: formData.campaign_name || formData.product_name || 'My Marketing Strategy',
      product: {
        name: formData.product_name || 'My Product',
        url: formData.website_url || '',
        one_line_description: formData.one_line_description,
        business_brief: formData.business_brief || undefined,
      },
      brand_name: formData.product_name || 'My Product',
      brand_logo: formData.brand_logo || undefined,
      business: {
        industry: formData.industry || 'Technology',
        stage: formData.stage || 'early_traction',
        primary_goal: formData.primary_goal || 'leads',
        goal_details: formData.goal_details || '',
      },
      target_market: {
        ideal_customer: formData.ideal_customer,
        pain_point: formData.pain_point || 'Not yet specified',
        geography: formData.geography,  // Required in Stage 1 — always set
        company_size: formData.company_size || undefined,
      },
      competitive: {
        known_competitors: [],
        differentiation: formData.differentiation || 'To be determined during research',
      },
      brand_identity: {
        brand_values: formData.brand_values.length > 0 ? formData.brand_values : ['Quality', 'Innovation'],
        brand_promise: formData.brand_promise || '',
        brand_story: formData.brand_story || '',
        tone_keywords: formData.tone_keywords.length > 0 ? formData.tone_keywords : ['Professional', 'Helpful'],
        visual_style_preference: formData.visual_style_preference || 'modern_minimal',
      },
      brand_personality: {
        communication_style: formData.communication_style || 'founder_authentic',
        content_creator: formData.content_creator || 'founder',
        available_time: formData.available_time || 'medium',
      },
      current_state: {
        active_channels: formData.active_channels,
        biggest_challenge: formData.biggest_challenge || '',
        current_audience_size: formData.current_audience_size || undefined,
        content_frequency: formData.content_frequency || 'few_per_week',
      },
      monthly_budget: formData.monthly_budget ? Number(formData.monthly_budget) : undefined,
    };
    onSubmit(input);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors(prev => { const next = { ...prev }; delete next[name]; return next; });
  };

  const handleCheckbox = (name: 'geography' | 'active_channels', value: string) => {
    setFormData(prev => {
      const current = prev[name];
      const next = current.includes(value) ? current.filter(v => v !== value) : [...current, value];
      return { ...prev, [name]: next };
    });
  };

  const handleTagToggle = (name: 'brand_values' | 'tone_keywords', value: string) => {
    setFormData(prev => {
      const current = prev[name];
      const next = current.includes(value) ? current.filter(v => v !== value) : [...current, value];
      return { ...prev, [name]: next };
    });
  };

  const validateStep = (step: number): boolean => {
    const newErrors: Record<string, string> = {};
    if (step === 1) {
      if (!formData.campaign_name.trim()) newErrors.campaign_name = 'Campaign name is required';
      if (!formData.product_name.trim()) newErrors.product_name = 'Product/service name is required';
      if (!formData.one_line_description.trim()) newErrors.one_line_description = 'Description is required';
    }
    if (step === 2) {
      if (!formData.industry.trim()) newErrors.industry = 'Industry is required';
    }
    if (step === 3) {
      if (!formData.ideal_customer.trim()) newErrors.ideal_customer = 'Ideal customer profile is required';
      if (!formData.pain_point.trim()) newErrors.pain_point = 'Pain point is required';
    }
    if (step === 4) {
      if (!formData.differentiation.trim()) newErrors.differentiation = 'Differentiation is required';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const nextStep = () => {
    if (!validateStep(currentStep)) return;
    if (currentStep < totalSteps) setCurrentStep(s => s + 1);
    else handleSubmit();
  };

  const prevStep = () => {
    if (currentStep > 1) setCurrentStep(s => s - 1);
  };

  const handleSubmit = () => {
    const input: UserInput = {
      campaign_name: formData.campaign_name || undefined,
      product: {
        name: formData.product_name,
        url: formData.website_url,
        one_line_description: formData.one_line_description,
        business_brief: formData.business_brief || undefined,
      },
      brand_name: formData.product_name,
      brand_logo: formData.brand_logo || undefined,
      business: {
        industry: formData.industry,
        stage: formData.stage,
        primary_goal: formData.primary_goal,
        goal_details: formData.goal_details
      },
      target_market: {
        ideal_customer: formData.ideal_customer,
        pain_point: formData.pain_point,
        geography: formData.geography.length > 0 ? formData.geography : ['Global'],
        company_size: formData.company_size || undefined
      },
      competitive: {
        known_competitors: formData.known_competitors ? formData.known_competitors.split(',').map(s => s.trim()).filter(Boolean).filter(name => {
          const normalized = name.toLowerCase().replace(/[^a-z0-9\s]/g, '').trim();
          const noCompetitorPhrases = [
            'none', 'none yet', 'no', 'no competitors', 'no competitor', 'na', 'n/a',
            'not sure', 'dont know', 'do not know', 'idk', 'unknown', 'nil', 'nothing',
            'nope', 'no one', 'nobody', 'not applicable', 'not available', 'tbd',
            'to be determined', 'havent researched', 'have not researched', 'not yet',
            'no direct competitors', 'no known competitors', 'unsure'
          ];
          return !noCompetitorPhrases.includes(normalized);
        }) : [],
        differentiation: formData.differentiation
      },
      brand_identity: {
        brand_values: formData.brand_values,
        brand_promise: formData.brand_promise,
        brand_story: formData.brand_story,
        tone_keywords: formData.tone_keywords,
        visual_style_preference: formData.visual_style_preference
      },
      brand_personality: {
        communication_style: formData.communication_style,
        content_creator: formData.content_creator,
        available_time: formData.available_time
      },
      current_state: {
        active_channels: formData.active_channels,
        biggest_challenge: formData.biggest_challenge,
        current_audience_size: formData.current_audience_size || undefined,
        content_frequency: formData.content_frequency
      },
      monthly_budget: formData.monthly_budget ? Number(formData.monthly_budget) : undefined
    };
    onSubmit(input);
  };

  const progressPercent = (currentStep / totalSteps) * 100;

  const fieldError = (name: string) =>
    errors[name] ? <p className="text-xs text-rose-500 mt-1">{errors[name]}</p> : null;

  const inputClass = (name: string) =>
    `w-full px-4 py-3 rounded-xl border-2 ${errors[name] ? 'border-rose-300 bg-rose-50' : 'border-slate-100 focus:border-indigo-500'} outline-none transition`;

  // Summary data for review step
  const summaryItems = [
    { label: 'Campaign', value: formData.campaign_name },
    { label: 'Product', value: formData.product_name },
    { label: 'Industry', value: formData.industry },
    { label: 'Stage', value: formData.stage.replace(/_/g, ' ') },
    { label: 'Goal', value: formData.primary_goal },
    { label: 'Customer', value: formData.ideal_customer },
    { label: 'Pain Point', value: formData.pain_point },
    { label: 'Differentiation', value: formData.differentiation },
    { label: 'Brand Values', value: formData.brand_values.join(', ') || 'Not set' },
    { label: 'Tone', value: formData.tone_keywords.join(', ') || 'Not set' },
    { label: 'Channels', value: formData.active_channels.join(', ') || 'None selected' },
    { label: 'Budget', value: formData.monthly_budget ? `$${formData.monthly_budget}/mo` : 'Not specified' },
  ];

  // ─── STAGE 1: Quick-start form ──────────────────────────────────────────────
  if (formStage === 'stage1') {
    return (
      <div className="max-w-2xl mx-auto bg-white rounded-3xl shadow-2xl overflow-hidden border border-slate-100">
        {/* Stage 1 header */}
        <div className="bg-slate-900 p-8 text-center">
          <div className="inline-flex items-center gap-2 bg-indigo-500/20 text-indigo-300 px-3 py-1 rounded-full text-xs font-bold mb-4">
            Strategic Intelligence Intake
          </div>
          <h2 className="text-3xl font-black text-white uppercase tracking-tighter">
            Tell Us About Your Business
          </h2>
          <p className="text-slate-400 text-sm mt-2">
            The more context you share, the sharper your strategy. 12 AI agents will analyse your brief and build a complete 90-day plan.
          </p>
        </div>

        <div className="p-8 space-y-6">

          {/* ── HERO FIELD: Business Brief ───────────────────────────── */}
          <div className="bg-indigo-50 rounded-2xl p-6 border border-indigo-100">
            <label className="block text-sm font-bold text-slate-800 mb-1">
              Describe your business in your own words <span className="text-rose-500">*</span>
            </label>
            <p className="text-xs text-slate-500 mb-3">
              Write freely — no word limit. Include what you do, who you serve, what makes you different,
              what's working in marketing, what's not, and anything else you'd tell an investor or advisor.
              This is your chance to share context that no website scraper can find.
            </p>
            <textarea
              name="business_brief"
              value={formData.business_brief}
              onChange={handleChange}
              rows={10}
              className={`w-full px-4 py-3 rounded-xl border-2 ${
                errors.business_brief ? 'border-rose-300 bg-rose-50' : 'border-indigo-200 focus:border-indigo-500 bg-white'
              } outline-none transition text-sm leading-relaxed`}
              placeholder={`E.g.:

We are a B2B SaaS company that helps logistics companies track fleet compliance in real time. Our customers are fleet managers at mid-sized trucking companies (50–500 trucks) in India and Southeast Asia who are constantly dealing with surprise regulatory audits.

Most of our competitors are either huge ERP systems with terrible UX, or Excel-based manual processes. We built a mobile-first tool that lets drivers self-report and managers get instant alerts — no IT department required.

What's working: word-of-mouth in the trucking community is strong. What's not: we struggle to explain the compliance risk angle clearly in our marketing. Nobody knows they have a problem until they get fined.

We're pre-Series A, profitable at small scale, and want to grow from 80 to 500 customers this year.`}
            />
            {errors.business_brief && (
              <p className="text-xs text-rose-500 mt-1">{errors.business_brief}</p>
            )}

            {/* PDF Upload */}
            <div className="mt-3 flex items-center gap-3">
              <label className={`flex items-center gap-2 px-4 py-2 rounded-lg border-2 border-dashed cursor-pointer transition text-sm font-medium ${
                isPdfExtracting
                  ? 'border-indigo-300 text-indigo-400 bg-indigo-50 cursor-wait'
                  : 'border-indigo-300 text-indigo-600 hover:border-indigo-500 hover:bg-indigo-100'
              }`}>
                {isPdfExtracting ? (
                  <>
                    <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                    </svg>
                    Extracting PDF…
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
                    </svg>
                    Attach a PDF (pitch deck, business plan, one-pager)
                  </>
                )}
                <input
                  type="file"
                  accept="application/pdf"
                  className="hidden"
                  disabled={isPdfExtracting}
                  onChange={handlePdfUpload}
                />
              </label>
              {formData.business_brief && (
                <span className="text-xs text-emerald-600 font-medium">
                  {formData.business_brief.length} characters of context
                </span>
              )}
            </div>
          </div>

          {/* Field 2: One-line summary */}
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1">
              One-sentence summary <span className="text-rose-500">*</span>
            </label>
            <textarea
              name="one_line_description"
              value={formData.one_line_description}
              onChange={handleChange}
              rows={2}
              className={`w-full px-4 py-3 rounded-xl border-2 ${errors.one_line_description ? 'border-rose-300 bg-rose-50' : 'border-slate-100 focus:border-indigo-500'} outline-none transition`}
              placeholder="e.g., We help fleet managers at mid-sized trucking companies track compliance in real time — no IT required"
            />
            <p className="text-xs text-slate-500 mt-1">Used as a label across the system. Keep it tight.</p>
            {errors.one_line_description && (
              <p className="text-xs text-rose-500 mt-1">{errors.one_line_description}</p>
            )}
          </div>

          {/* Field 3: Primary customer */}
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1">
              Who is your primary customer? <span className="text-rose-500">*</span>
            </label>
            <input
              name="ideal_customer"
              value={formData.ideal_customer}
              onChange={handleChange}
              className={`w-full px-4 py-3 rounded-xl border-2 ${errors.ideal_customer ? 'border-rose-300 bg-rose-50' : 'border-slate-100 focus:border-indigo-500'} outline-none transition`}
              placeholder="e.g., Fleet managers at mid-sized trucking companies in India, 50–500 trucks"
            />
            {errors.ideal_customer && (
              <p className="text-xs text-rose-500 mt-1">{errors.ideal_customer}</p>
            )}
          </div>

          {/* Field 4: Target geography */}
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1">
              Where do you operate / sell? <span className="text-rose-500">*</span>
            </label>
            <p className="text-xs text-slate-500 mb-2">
              Tells agents which markets to research for competitors, channels, and trends.
            </p>
            <div className="flex flex-wrap gap-2">
              {GEOGRAPHY_OPTIONS.map(geo => (
                <button
                  key={geo}
                  type="button"
                  onClick={() => handleCheckbox('geography', geo)}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${
                    formData.geography.includes(geo)
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {geo}
                </button>
              ))}
            </div>
            {errors.geography && (
              <p className="text-xs text-rose-500 mt-1">{errors.geography}</p>
            )}
          </div>

          {/* Website URL */}
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1">
              Website URL
              <span className="text-slate-400 font-normal ml-2">(optional)</span>
            </label>
            <input
              type="url"
              name="website_url"
              value={formData.website_url}
              onChange={handleChange}
              className="w-full px-4 py-3 rounded-xl border-2 border-slate-100 focus:border-indigo-500 outline-none transition"
              placeholder="https://yourwebsite.com"
            />
            <p className="text-xs text-slate-500 mt-1">
              We'll scrape it for extra signals. Your brief above is more important.
            </p>
          </div>

          {/* What happens next */}
          <div className="bg-slate-50 rounded-2xl p-5 border border-slate-100">
            <p className="text-xs font-bold text-slate-700 uppercase tracking-wide mb-3">What happens with your brief:</p>
            <div className="space-y-2 text-sm text-slate-600">
              <div className="flex items-start gap-2">
                <span className="w-5 h-5 bg-indigo-100 text-indigo-800 text-xs font-bold rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">0</span>
                <span>Your brief + website scrape → <strong>Product Intelligence dossier</strong> identifies gaps between how you describe your product and how your market thinks about it</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-5 h-5 bg-indigo-100 text-indigo-800 text-xs font-bold rounded-full flex items-center justify-center flex-shrink-0">1</span>
                <span>5 research agents: market, competitors, audience, channels, trends</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-5 h-5 bg-indigo-100 text-indigo-800 text-xs font-bold rounded-full flex items-center justify-center flex-shrink-0">2</span>
                <span>Positioning, messaging, and 90-day campaign plan</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-5 h-5 bg-indigo-100 text-indigo-800 text-xs font-bold rounded-full flex items-center justify-center flex-shrink-0">3</span>
                <span>30 days of social content generated</span>
              </div>
            </div>
          </div>

          {/* CTA buttons */}
          <button
            onClick={handleStage1Submit}
            disabled={isLoading || isPdfExtracting}
            className="w-full py-4 bg-indigo-600 text-white font-bold rounded-xl shadow-lg hover:shadow-indigo-500/30 transition disabled:opacity-50"
          >
            {isLoading ? 'Analysing your business…' : isPdfExtracting ? 'Extracting PDF…' : 'Build My Marketing Strategy'}
          </button>

          <div className="text-center">
            <button
              type="button"
              onClick={() => setFormStage('stage2')}
              className="text-sm text-slate-500 hover:text-indigo-600 transition underline"
            >
              Add industry, budget, brand voice, and more first
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ─── STAGE 2: Full multi-step form ─────────────────────────────────────────
  return (
    <div className="max-w-3xl mx-auto bg-white rounded-3xl shadow-2xl overflow-hidden border border-slate-100">
      {/* Header */}
      <div className="bg-slate-900 p-8">
        <div className="text-center">
          {!viewMode && (
            <button
              type="button"
              onClick={() => setFormStage('stage1')}
              className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-300 text-xs mb-3 transition"
            >
              ← Back to quick start
            </button>
          )}
          <h2 className="text-3xl font-black text-white uppercase tracking-tighter">
            {viewMode ? 'Campaign Intake Form (View Mode)' : 'Detailed Strategy Intake'}
          </h2>
          {viewMode && (
            <div className="mt-2 inline-flex items-center gap-2 bg-emerald-500/20 text-emerald-300 px-3 py-1 rounded-full text-xs font-bold">
              <span>✓</span> Completed
            </div>
          )}
          <p className="text-slate-400 text-sm mt-2">
            Step {currentStep} of {totalSteps}: {STEP_META[currentStep - 1].title}
          </p>
          <p className="text-slate-500 text-xs mt-1">{STEP_META[currentStep - 1].subtitle}</p>
        </div>

        {/* Progress bar */}
        <div className="w-full bg-slate-800 h-1.5 rounded-full mt-6 overflow-hidden">
          <div className="bg-indigo-500 h-full transition-all duration-500" style={{ width: `${progressPercent}%` }} />
        </div>

        {/* Step indicators */}
        <div className="flex justify-between mt-4 px-2">
          {STEP_META.map((step, i) => (
            <button
              key={i}
              onClick={() => { if (i + 1 < currentStep) setCurrentStep(i + 1); }}
              className={`flex flex-col items-center group ${i + 1 <= currentStep ? 'cursor-pointer' : 'cursor-default'}`}
            >
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                i + 1 === currentStep ? 'bg-indigo-500 text-white scale-110' :
                i + 1 < currentStep ? 'bg-emerald-500 text-white' :
                'bg-slate-700 text-slate-500'
              }`}>
                {i + 1 < currentStep ? '\u2713' : i + 1}
              </div>
              <span className="text-[9px] text-slate-500 mt-1 hidden md:block">{step.title}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="p-8 md:p-12">
        {/* STEP 1: Brand Foundation */}
        {currentStep === 1 && (
          <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
            <div>
              <h3 className="text-2xl font-bold text-slate-900">Brand Foundation</h3>
              <p className="text-sm text-slate-500 mt-1">This is the starting point for your entire marketing strategy. Be specific - these details directly influence every agent's output.</p>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Campaign Name *</label>
                <input name="campaign_name" value={formData.campaign_name} onChange={handleChange} className={`${inputClass('campaign_name')} ${!errors.campaign_name ? 'bg-indigo-50 border-indigo-200' : ''}`} placeholder="e.g., Q1 2026 Brand Launch, Summer Growth Push" />
                <p className="text-xs text-slate-500 mt-1">Give this campaign a memorable name to track it</p>
                {fieldError('campaign_name')}
              </div>
              <div className="border-t border-slate-200 pt-4 mt-4">
                <p className="text-sm font-semibold text-slate-600 mb-3">Product / Service Details</p>
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Product/Service Name *</label>
                <input name="product_name" value={formData.product_name} onChange={handleChange} className={inputClass('product_name')} placeholder="e.g., CERA Engine, FreshMeal Delivery" />
                {fieldError('product_name')}
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Brand Logo</label>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'stretch' }}>
                  <input type="url" name="brand_logo" value={formData.brand_logo} onChange={handleChange} className={inputClass('brand_logo')} placeholder="https://yourwebsite.com/logo.png" style={{ flex: 1 }} />
                  <label style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '0 16px',
                    background: '#F1F5F9',
                    border: '2px solid #E2E8F0',
                    borderRadius: '12px',
                    cursor: 'pointer',
                    fontSize: '13px',
                    fontWeight: '600',
                    color: '#475569',
                    whiteSpace: 'nowrap',
                    transition: 'all 0.2s',
                  }}>
                    <i className="fas fa-upload" style={{ fontSize: '12px' }} />
                    Upload
                    <input
                      type="file"
                      accept="image/*"
                      style={{ display: 'none' }}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onload = (ev) => {
                            const dataUrl = ev.target?.result as string;
                            setFormData(prev => ({ ...prev, brand_logo: dataUrl }));
                          };
                          reader.readAsDataURL(file);
                        }
                      }}
                    />
                  </label>
                </div>
                {formData.brand_logo && formData.brand_logo.startsWith('data:') && (
                  <div style={{ marginTop: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <img src={formData.brand_logo} alt="Logo preview" style={{ height: '32px', width: 'auto', borderRadius: '6px', border: '1px solid #E2E8F0' }} />
                    <span style={{ fontSize: '12px', color: '#10B981', fontWeight: '600' }}>Logo uploaded</span>
                  </div>
                )}
                <p className="text-xs text-slate-500 mt-1">Paste a URL or upload a logo file. Will be placed on generated images (optional)</p>
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Website URL</label>
                <input type="url" name="website_url" value={formData.website_url} onChange={handleChange} className={inputClass('website_url')} placeholder="https://yourwebsite.com" />
                <p className="text-xs text-slate-500 mt-1">We'll analyze your site for product insights, features, and positioning cues</p>
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">One-sentence description *</label>
                <textarea name="one_line_description" value={formData.one_line_description} onChange={handleChange} className={`${inputClass('one_line_description')} h-20`} placeholder="We help [who] do [what] so they can [outcome]" />
                <p className="text-xs text-slate-500 mt-1">This shapes how all 12 agents understand your product</p>
                {fieldError('one_line_description')}
              </div>
              {/* Business Brief */}
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">
                  Business Brief
                  <span className="text-slate-400 font-normal ml-2">(recommended — highest-value context)</span>
                </label>
                <p className="text-xs text-slate-500 mb-2">
                  Write anything you'd tell an investor or advisor. What problem you solve, who for, how you're different,
                  what's working in your marketing, what's not. No word limit.
                </p>
                <textarea
                  name="business_brief"
                  value={formData.business_brief}
                  onChange={handleChange}
                  rows={8}
                  className={`${inputClass('business_brief')} text-sm leading-relaxed`}
                  placeholder="E.g.: We're a B2B SaaS helping logistics companies track fleet compliance in real time. Our customers are fleet managers at mid-sized trucking companies dealing with surprise regulatory audits. Most competitors are huge ERPs with terrible UX — we're mobile-first, no IT department required..."
                />
                <div className="mt-2 flex items-center gap-3">
                  <label className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border border-dashed cursor-pointer text-xs font-medium transition ${
                    isPdfExtracting ? 'border-slate-300 text-slate-400 cursor-wait' : 'border-indigo-300 text-indigo-600 hover:border-indigo-500 hover:bg-indigo-50'
                  }`}>
                    {isPdfExtracting ? 'Extracting PDF…' : 'Attach PDF (pitch deck / business plan)'}
                    <input type="file" accept="application/pdf" className="hidden" disabled={isPdfExtracting} onChange={handlePdfUpload} />
                  </label>
                  {formData.business_brief && (
                    <span className="text-xs text-emerald-600 font-medium">{formData.business_brief.length} characters</span>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: Business Context */}
        {currentStep === 2 && (
          <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
            <div>
              <h3 className="text-2xl font-bold text-slate-900">Business Context</h3>
              <p className="text-sm text-slate-500 mt-1">Helps our Market Intelligence and Campaign Planner agents calibrate strategies to your exact stage and goals.</p>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Industry / Category *</label>
                <input name="industry" value={formData.industry} onChange={handleChange} className={inputClass('industry')} placeholder="e.g., B2B SaaS, DTC E-commerce, Health & Wellness, Agency" />
                {fieldError('industry')}
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Business Stage</label>
                <select name="stage" value={formData.stage} onChange={handleChange} className={inputClass('stage')}>
                  <option value="pre_launch">Pre-launch (building, no revenue yet)</option>
                  <option value="just_launched">Just launched (first customers)</option>
                  <option value="early_traction">Early traction ($1K-$50K MRR)</option>
                  <option value="growing">Growing ($50K-$500K MRR)</option>
                  <option value="scaling">Scaling ($500K+ MRR)</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Primary Marketing Goal</label>
                <select name="primary_goal" value={formData.primary_goal} onChange={handleChange} className={inputClass('primary_goal')}>
                  <option value="awareness">Build brand awareness</option>
                  <option value="audience">Grow audience / community</option>
                  <option value="leads">Generate qualified leads</option>
                  <option value="revenue">Drive direct revenue / sales</option>
                  <option value="retention">Improve retention / loyalty</option>
                  <option value="thought_leadership">Establish thought leadership</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Goal Details</label>
                <textarea name="goal_details" value={formData.goal_details} onChange={handleChange} className={`${inputClass('goal_details')} h-20`} placeholder="Any specifics? e.g., 'Get 500 waitlist signups before launch' or 'Double LinkedIn engagement in 90 days'" />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Monthly Marketing Budget</label>
                <input type="number" name="monthly_budget" value={formData.monthly_budget} onChange={handleChange} className={inputClass('monthly_budget')} placeholder="e.g., 2000" />
                <p className="text-xs text-slate-500 mt-1">Helps budget and channel agents make realistic recommendations</p>
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: Target Audience */}
        {currentStep === 3 && (
          <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
            <div>
              <h3 className="text-2xl font-bold text-slate-900">Target Audience</h3>
              <p className="text-sm text-slate-500 mt-1">The Audience Discovery and Positioning agents use this to map your ideal customer persona and messaging angles.</p>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Ideal Customer Profile *</label>
                <textarea name="ideal_customer" value={formData.ideal_customer} onChange={handleChange} className={`${inputClass('ideal_customer')} h-24`} placeholder="e.g., SaaS founders, 25-40 years old, running a team of 5-20, struggling with marketing ROI. They're technical, time-poor, and skeptical of agencies." />
                <p className="text-xs text-slate-500 mt-1">Be detailed - role, demographics, psychographics, behaviors</p>
                {fieldError('ideal_customer')}
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Core Pain Point *</label>
                <textarea name="pain_point" value={formData.pain_point} onChange={handleChange} className={`${inputClass('pain_point')} h-24`} placeholder="What specific problem keeps them up at night? What have they tried that didn't work?" />
                {fieldError('pain_point')}
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Company Size (if B2B)</label>
                <input name="company_size" value={formData.company_size} onChange={handleChange} className={inputClass('company_size')} placeholder="e.g., 10-50 employees, solopreneurs, enterprise 1000+" />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">Target Geography</label>
                <div className="flex flex-wrap gap-2">
                  {GEOGRAPHY_OPTIONS.map(geo => (
                    <button key={geo} type="button" onClick={() => handleCheckbox('geography', geo)}
                      className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${formData.geography.includes(geo) ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
                      {geo}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 4: Competitive Edge */}
        {currentStep === 4 && (
          <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
            <div>
              <h3 className="text-2xl font-bold text-slate-900">Competitive Landscape</h3>
              <p className="text-sm text-slate-500 mt-1">The Competitor Analysis agent researches these names. The Positioning agent uses your differentiation to carve out your market space.</p>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Known Competitors (comma-separated)</label>
                <input name="known_competitors" value={formData.known_competitors} onChange={handleChange} className={inputClass('known_competitors')} placeholder="e.g., Jasper, Copy.ai, Writesonic (leave blank if none)" />
                <p className="text-xs text-slate-500 mt-1">Direct and indirect competitors - leave blank if you don't have any yet. Our agent will research the competitive landscape either way.</p>
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">What makes you different? *</label>
                <textarea name="differentiation" value={formData.differentiation} onChange={handleChange} className={`${inputClass('differentiation')} h-32`} placeholder="Your secret sauce. Why should someone pick you over alternatives? What can you do that no one else can? What's your unfair advantage?" />
                <p className="text-xs text-slate-500 mt-1">This directly shapes your brand positioning and messaging architecture</p>
                {fieldError('differentiation')}
              </div>
            </div>
          </div>
        )}

        {/* STEP 5: Brand Identity */}
        {currentStep === 5 && (
          <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
            <div>
              <h3 className="text-2xl font-bold text-slate-900">Brand Identity</h3>
              <p className="text-sm text-slate-500 mt-1">This feeds the Narrative Designer, Messaging Architect, and Brand Tone Curator agents. The richer this is, the more authentic your strategy.</p>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">Core Brand Values (pick 3-5)</label>
                <div className="flex flex-wrap gap-2">
                  {VALUE_PRESETS.map(val => (
                    <button key={val} type="button" onClick={() => handleTagToggle('brand_values', val)}
                      className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${formData.brand_values.includes(val) ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
                      {val}
                    </button>
                  ))}
                </div>
                <p className="text-xs text-slate-500 mt-2">Selected: {formData.brand_values.length}/5</p>
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Brand Promise</label>
                <input name="brand_promise" value={formData.brand_promise} onChange={handleChange} className={inputClass('brand_promise')} placeholder="e.g., 'We make marketing effortless for solo founders'" />
                <p className="text-xs text-slate-500 mt-1">The single commitment you make to every customer</p>
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Brand Story (Origin / Why)</label>
                <textarea name="brand_story" value={formData.brand_story} onChange={handleChange} className={`${inputClass('brand_story')} h-28`} placeholder="Why did you start this? What personal experience or insight led to creating this product? What drives you?" />
                <p className="text-xs text-slate-500 mt-1">The Narrative Designer agent uses this to craft compelling story frameworks</p>
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Visual Style Preference</label>
                <select name="visual_style_preference" value={formData.visual_style_preference} onChange={handleChange} className={inputClass('visual_style_preference')}>
                  <option value="modern_minimal">Modern & Minimal</option>
                  <option value="bold_vibrant">Bold & Vibrant</option>
                  <option value="elegant_premium">Elegant & Premium</option>
                  <option value="playful_creative">Playful & Creative</option>
                  <option value="corporate_professional">Corporate & Professional</option>
                  <option value="organic_natural">Organic & Natural</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* STEP 6: Brand Voice */}
        {currentStep === 6 && (
          <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
            <div>
              <h3 className="text-2xl font-bold text-slate-900">Brand Voice & Tone</h3>
              <p className="text-sm text-slate-500 mt-1">These settings configure how all content agents write. Every piece of generated content will match this voice.</p>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">Tone Keywords (pick 3-4)</label>
                <div className="flex flex-wrap gap-2">
                  {TONE_PRESETS.map(tone => (
                    <button key={tone} type="button" onClick={() => handleTagToggle('tone_keywords', tone)}
                      className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${formData.tone_keywords.includes(tone) ? 'bg-violet-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
                      {tone}
                    </button>
                  ))}
                </div>
                <p className="text-xs text-slate-500 mt-2">Selected: {formData.tone_keywords.length}/4</p>
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Communication Style</label>
                <select name="communication_style" value={formData.communication_style} onChange={handleChange} className={inputClass('communication_style')}>
                  <option value="professional">Professional & Data-driven</option>
                  <option value="founder_authentic">Founder-authentic & Personal</option>
                  <option value="educator">Educator & Helpful</option>
                  <option value="bold">Bold & Contrarian</option>
                  <option value="casual">Casual & Relatable</option>
                  <option value="storyteller">Storyteller & Narrative-driven</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Who creates content?</label>
                <select name="content_creator" value={formData.content_creator} onChange={handleChange} className={inputClass('content_creator')}>
                  <option value="founder">Founder / Solo</option>
                  <option value="small_team">Small marketing team (2-5)</option>
                  <option value="agency">Agency / External team</option>
                  <option value="ai_assisted">AI-assisted (me + AI tools)</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Available Execution Time</label>
                <select name="available_time" value={formData.available_time} onChange={handleChange} className={inputClass('available_time')}>
                  <option value="low">Under 1 hour/day</option>
                  <option value="medium">1-2 hours/day</option>
                  <option value="high">3+ hours/day</option>
                </select>
                <p className="text-xs text-slate-500 mt-1">This calibrates how ambitious the content plan will be</p>
              </div>
            </div>
          </div>
        )}

        {/* STEP 7: Current Channels */}
        {currentStep === 7 && (
          <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
            <div>
              <h3 className="text-2xl font-bold text-slate-900">Current Marketing Channels</h3>
              <p className="text-sm text-slate-500 mt-1">The Channel Intelligence agent uses this to prioritize where to double down vs. where to expand.</p>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">Active Channels (select all that apply)</label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {CHANNEL_OPTIONS.map(ch => (
                    <button key={ch} type="button" onClick={() => handleCheckbox('active_channels', ch)}
                      className={`px-3 py-2.5 rounded-xl text-sm font-medium transition text-left ${formData.active_channels.includes(ch) ? 'bg-indigo-600 text-white shadow-md' : 'bg-slate-50 text-slate-700 border border-slate-200 hover:border-indigo-300'}`}>
                      {ch}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Current Audience Size</label>
                <select name="current_audience_size" value={formData.current_audience_size} onChange={handleChange} className={inputClass('current_audience_size')}>
                  <option value="">Select...</option>
                  <option value="0-100">0 - 100 followers</option>
                  <option value="100-1000">100 - 1,000 followers</option>
                  <option value="1000-10000">1,000 - 10,000 followers</option>
                  <option value="10000-50000">10,000 - 50,000 followers</option>
                  <option value="50000+">50,000+ followers</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Current Posting Frequency</label>
                <select name="content_frequency" value={formData.content_frequency} onChange={handleChange} className={inputClass('content_frequency')}>
                  <option value="rarely">Rarely / Not active</option>
                  <option value="few_per_month">A few posts per month</option>
                  <option value="few_per_week">A few posts per week</option>
                  <option value="daily">Daily posting</option>
                  <option value="multiple_daily">Multiple times per day</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Biggest Marketing Challenge</label>
                <textarea name="biggest_challenge" value={formData.biggest_challenge} onChange={handleChange} className={`${inputClass('biggest_challenge')} h-24`} placeholder="What's the #1 thing blocking your marketing? e.g., 'Don't know what to post', 'Low engagement', 'No strategy'" />
              </div>
            </div>
          </div>
        )}

        {/* STEP 8: Review & Launch */}
        {currentStep === 8 && (
          <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
            <div>
              <h3 className="text-2xl font-bold text-slate-900">Review Your Strategy Brief</h3>
              <p className="text-sm text-slate-500 mt-1">Confirm everything looks right. When you launch, 12 specialized AI agents will analyze your brand across 3 phases.</p>
            </div>

            <div className="bg-slate-50 rounded-2xl p-6 space-y-3">
              {summaryItems.map((item, i) => (
                <div key={i} className="flex justify-between items-start py-2 border-b border-slate-100 last:border-0">
                  <span className="text-sm font-semibold text-slate-500 w-1/3">{item.label}</span>
                  <span className="text-sm text-slate-900 w-2/3 text-right">{item.value || <span className="text-slate-400 italic">Not provided</span>}</span>
                </div>
              ))}
            </div>

            {/* What happens next */}
            <div className="bg-indigo-50 rounded-2xl p-6 border border-indigo-100">
              <h4 className="font-bold text-indigo-900 mb-3">What happens when you launch:</h4>
              <div className="space-y-2 text-sm text-indigo-800">
                <div className="flex items-start gap-3">
                  <span className="bg-indigo-200 text-indigo-900 text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center flex-shrink-0 mt-0.5">1</span>
                  <span><strong>Website Analysis</strong> - We scrape your site for product signals and context</span>
                </div>
                <div className="flex items-start gap-3">
                  <span className="bg-indigo-200 text-indigo-900 text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center flex-shrink-0 mt-0.5">2</span>
                  <span><strong>Phase 1: Market Research</strong> - 5 agents run in parallel: Market Intel, Competitor Analysis, Audience Discovery, Channel Intelligence, Trend Detection</span>
                </div>
                <div className="flex items-start gap-3">
                  <span className="bg-indigo-200 text-indigo-900 text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center flex-shrink-0 mt-0.5">3</span>
                  <span><strong>Phase 2: Strategy</strong> - 4 agents build your positioning, messaging, narratives, and 90-day campaign plan</span>
                </div>
                <div className="flex items-start gap-3">
                  <span className="bg-indigo-200 text-indigo-900 text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center flex-shrink-0 mt-0.5">4</span>
                  <span><strong>Phase 3: Execution</strong> - 3 agents create content strategy, community playbook, and performance framework</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Auto-save indicator */}
        {!viewMode && autoSaveState !== 'idle' && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            gap: '6px',
            marginTop: '16px',
            fontSize: '12px',
            color: autoSaveState === 'saved' ? '#059669' : '#9CA3AF',
            transition: 'color 0.3s',
          }}>
            {autoSaveState === 'saving' ? (
              <>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
                </svg>
                <span>Saving…</span>
              </>
            ) : (
              <>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                <span>Auto-saved</span>
              </>
            )}
          </div>
        )}

        {/* Navigation */}
        <div className="mt-12 pt-8 border-t border-slate-100 flex justify-between gap-4">
          <button onClick={prevStep} disabled={currentStep === 1 || isLoading}
            className="flex-1 py-4 bg-slate-50 text-slate-400 font-bold rounded-xl hover:bg-slate-100 disabled:opacity-30 transition">
            Back
          </button>
          {viewMode ? (
            <button
              onClick={() => window.history.back()}
              className="flex-[2] py-4 font-bold rounded-xl shadow-lg transition bg-slate-600 text-white hover:shadow-slate-500/30">
              Close
            </button>
          ) : (
            <button onClick={nextStep} disabled={isLoading}
              className={`flex-[2] py-4 font-bold rounded-xl shadow-lg transition ${
                currentStep === totalSteps
                  ? 'bg-emerald-600 text-white hover:shadow-emerald-500/30'
                  : 'bg-indigo-600 text-white hover:shadow-indigo-500/30'
              }`}>
              {isLoading ? 'Processing...' : (currentStep === totalSteps ? 'Launch Agent Network' : 'Continue')}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default InputForm;
