/**
 * Visual Marketing Generator
 *
 * Single-page tool that collects inputs A–F and runs the 6-step
 * agency-grade marketing visual pipeline via Gemini.
 *
 * Steps:
 *   1  Domain & Vibe Detection
 *   2  Creative Brief (agency format)
 *   3  Platform-Ready Copy
 *   4  Visual System (domain-adaptive)
 *   5  Image Generation Prompts (3 variants × Gemini / Midjourney / Nano Banana)
 *   6  Quality Check & Revision
 */

import React, { useState, useCallback } from 'react';
import {
  generateVisualMarketingPlan,
  VisualMarketingInput,
  VisualMarketingOutput,
  Platform,
  Stage,
  ImagePromptVariant,
  Step6QualityCheck,
} from '../services/visualMarketingGeneratorService';

// ─── Constants ────────────────────────────────────────────────────────────────

const PLATFORMS: Platform[] = ['Instagram', 'Twitter', 'Telegram', 'LinkedIn', 'Blog'];
const STAGES: { value: Stage; label: string; description: string }[] = [
  { value: 'pre-launch', label: 'Pre-Launch', description: 'Building before launch' },
  { value: 'community-building', label: 'Community Building', description: 'Growing audience & trust' },
  { value: 'launch', label: 'Launch', description: 'Actively launching now' },
  { value: 'growth', label: 'Growth', description: 'Scaling post-launch' },
];
const TONE_OPTIONS = [
  'premium', 'friendly', 'bold', 'minimalist', 'playful',
  'institutional', 'luxury', 'edgy', 'spiritual', 'clinical',
  'authoritative', 'conversational',
];

const VIBE_LABELS: Record<string, { label: string; color: string; bg: string }> = {
  A_Institutional_Trust: { label: 'Institutional & Trust', color: '#1E3A5F', bg: '#EBF3FC' },
  B_Premium_Minimal:     { label: 'Premium Minimal',       color: '#1A1A1A', bg: '#F5F5F5' },
  C_Bold_High_Energy:    { label: 'Bold & High-Energy',    color: '#C0392B', bg: '#FDECEA' },
  D_Warm_Human:          { label: 'Warm & Human',          color: '#7D4E1B', bg: '#FEF3E2' },
  E_Futuristic_Tech:     { label: 'Futuristic & Tech',     color: '#1A237E', bg: '#E8EAF6' },
  F_Luxury_Craft:        { label: 'Luxury & Craft',        color: '#4A235A', bg: '#F3E5F5' },
  G_Playful_Creator:     { label: 'Playful & Creator',     color: '#0D6E43', bg: '#E8F5E9' },
};

// ─── Sub-components ───────────────────────────────────────────────────────────

function SectionHeader({ step, title, subtitle }: { step: string; title: string; subtitle: string }) {
  return (
    <div className="flex items-start gap-4 mb-6">
      <div className="flex-shrink-0 w-12 h-12 bg-slate-900 text-white rounded-2xl flex items-center justify-center font-black text-xs tracking-widest">
        {step}
      </div>
      <div>
        <h2 className="text-xl font-black text-slate-900 uppercase tracking-tight">{title}</h2>
        <p className="text-sm text-slate-500 mt-0.5">{subtitle}</p>
      </div>
    </div>
  );
}

function Tag({ text, color = '#4F46E5', bg = '#EEF2FF' }: { text: string; color?: string; bg?: string }) {
  return (
    <span
      className="inline-block px-3 py-1 rounded-full text-xs font-bold mr-2 mb-2"
      style={{ color, backgroundColor: bg }}
    >
      {text}
    </span>
  );
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = useCallback(() => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  }, [text]);
  return (
    <button
      onClick={handleCopy}
      className="text-xs text-slate-400 hover:text-indigo-600 transition font-medium ml-2"
    >
      {copied ? 'Copied!' : 'Copy'}
    </button>
  );
}

function ProseBlock({ label, text, copyable = false }: { label: string; text: string; copyable?: boolean }) {
  return (
    <div className="mb-5">
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">{label}</span>
        {copyable && <CopyButton text={text} />}
      </div>
      <p className="text-slate-800 text-sm leading-relaxed whitespace-pre-wrap bg-slate-50 rounded-xl p-4 border border-slate-100">
        {text}
      </p>
    </div>
  );
}

function ScoreMeter({ label, score }: { label: string; score: number }) {
  const pct = (score / 10) * 100;
  const color = score >= 8 ? '#10B981' : score >= 6 ? '#F59E0B' : '#EF4444';
  return (
    <div className="mb-3">
      <div className="flex justify-between items-center mb-1">
        <span className="text-sm font-semibold text-slate-700">{label}</span>
        <span className="text-sm font-black" style={{ color }}>{score}/10</span>
      </div>
      <div className="w-full bg-slate-100 rounded-full h-2">
        <div
          className="h-2 rounded-full transition-all duration-700"
          style={{ width: `${pct}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
}

function PromptBlock({ title, prompt, accent }: { title: string; prompt: string; accent: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border border-slate-100 rounded-xl overflow-hidden mb-3">
      <button
        onClick={() => setOpen(v => !v)}
        className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-slate-50 transition"
      >
        <span className="text-xs font-bold tracking-widest uppercase" style={{ color: accent }}>{title}</span>
        <div className="flex items-center gap-2">
          {open && <CopyButton text={prompt} />}
          <svg
            className={`w-4 h-4 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`}
            fill="none" stroke="currentColor" viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </button>
      {open && (
        <div className="px-4 pb-4">
          <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-wrap bg-slate-50 rounded-lg p-3 border border-slate-100 font-mono">
            {prompt}
          </p>
        </div>
      )}
    </div>
  );
}

function ImageVariantCard({ title, tag, variant, tagColor }: {
  title: string;
  tag: string;
  variant: ImagePromptVariant;
  tagColor: string;
}) {
  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
      <div className="px-6 pt-5 pb-4 border-b border-slate-100">
        <div className="flex items-center gap-3 mb-2">
          <span className="text-xs font-black px-2.5 py-1 rounded-full text-white" style={{ backgroundColor: tagColor }}>
            {tag}
          </span>
          <h4 className="font-black text-slate-900 text-sm uppercase tracking-tight">{title}</h4>
        </div>
        <p className="text-xs text-slate-600">{variant.description}</p>
      </div>
      <div className="p-6 space-y-4">
        <div className="grid grid-cols-2 gap-4 text-xs">
          <div>
            <span className="font-bold text-slate-500 uppercase tracking-wide block mb-1">Scene / Metaphor</span>
            <p className="text-slate-700">{variant.scene_metaphor}</p>
          </div>
          <div>
            <span className="font-bold text-slate-500 uppercase tracking-wide block mb-1">Composition</span>
            <p className="text-slate-700">{variant.composition}</p>
          </div>
          <div>
            <span className="font-bold text-slate-500 uppercase tracking-wide block mb-1">Palette</span>
            <p className="text-slate-700">{variant.color_palette}</p>
          </div>
          <div>
            <span className="font-bold text-slate-500 uppercase tracking-wide block mb-1">Material / Light</span>
            <p className="text-slate-700">{variant.material_lighting}</p>
          </div>
        </div>

        <div>
          <span className="text-xs font-bold text-slate-500 uppercase tracking-wide block mb-2">Avoid</span>
          <div className="flex flex-wrap gap-1">
            {(variant.avoid_list || []).map((item, i) => (
              <span key={i} className="text-xs bg-rose-50 text-rose-700 px-2 py-0.5 rounded-full border border-rose-100">
                {item}
              </span>
            ))}
          </div>
        </div>

        <div className="bg-indigo-50 rounded-xl px-4 py-2 text-xs text-indigo-800 border border-indigo-100">
          <span className="font-bold block mb-0.5">Logo Placement</span>
          {variant.logo_placement}
        </div>

        <div className="space-y-1">
          <PromptBlock title="Gemini Prompt" prompt={variant.gemini_prompt} accent="#4285F4" />
          <PromptBlock title="Midjourney Prompt" prompt={variant.midjourney_prompt} accent="#000000" />
          <PromptBlock title="Nano Banana Prompt" prompt={variant.nano_banana_prompt} accent="#F5A623" />
        </div>
      </div>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

interface Props {
  onBack?: () => void;
}

const VisualMarketingGenerator: React.FC<Props> = ({ onBack }) => {
  const [input, setInput] = useState<VisualMarketingInput>({
    product_description: '',
    website_url: '',
    platform: 'Instagram',
    stage: 'launch',
    brand_name: '',
    logo_url: '',
    brand_colors: '',
    brand_fonts: '',
    audience_location: '',
    tone_keywords: ['bold', 'premium'],
    do_not_include: '',
  });

  const [isGenerating, setIsGenerating] = useState(false);
  const [output, setOutput] = useState<VisualMarketingOutput | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const toggleTone = (tone: string) => {
    setInput(prev => {
      const current = prev.tone_keywords;
      if (current.includes(tone)) {
        return { ...prev, tone_keywords: current.filter(t => t !== tone) };
      }
      if (current.length >= 3) return prev; // max 3
      return { ...prev, tone_keywords: [...current, tone] };
    });
  };

  const validate = (): boolean => {
    const e: Record<string, string> = {};
    if (!input.product_description.trim()) e.product_description = 'Product description is required';
    if (input.tone_keywords.length < 2) e.tone_keywords = 'Select 2–3 tone keywords';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleGenerate = async () => {
    if (!validate()) return;
    setIsGenerating(true);
    setError(null);
    setOutput(null);
    try {
      const result = await generateVisualMarketingPlan(input);
      setOutput(result);
      // Scroll to output
      setTimeout(() => {
        document.getElementById('vmg-output')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 200);
    } catch (err: any) {
      setError(err.message || 'Generation failed. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950">
      {/* Top bar */}
      <div className="sticky top-0 z-30 bg-slate-950/90 backdrop-blur border-b border-slate-800 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          {onBack && (
            <button
              onClick={onBack}
              className="text-slate-400 hover:text-white transition flex items-center gap-1.5 text-sm"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              Back
            </button>
          )}
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-black tracking-widest text-indigo-400 uppercase">Visual Generator</span>
              <span className="text-xs bg-indigo-500/20 text-indigo-300 px-2 py-0.5 rounded-full font-bold">6-Step Pipeline</span>
            </div>
            <h1 className="text-white font-black text-lg leading-tight tracking-tight">
              Agency-Grade Marketing Output
            </h1>
          </div>
        </div>
        {output && (
          <button
            onClick={() => { setOutput(null); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
            className="text-xs text-slate-400 hover:text-white transition border border-slate-700 rounded-lg px-3 py-1.5"
          >
            New Generation
          </button>
        )}
      </div>

      <div className="max-w-5xl mx-auto px-4 py-10">
        {/* ─── INTAKE FORM ─────────────────────────────────────────────────── */}
        <div className="bg-white rounded-3xl shadow-2xl overflow-hidden mb-10">
          <div className="bg-slate-900 px-8 py-8">
            <p className="text-xs font-bold text-indigo-400 uppercase tracking-widest mb-2">Inputs A–F</p>
            <h2 className="text-3xl font-black text-white uppercase tracking-tighter leading-none">
              Tell the generator what to build
            </h2>
            <p className="text-slate-400 text-sm mt-2">
              The more context you give, the more agency-grade the output. Minimum: description + platform + tone.
            </p>
          </div>

          <div className="p-8 space-y-8">
            {/* A) Product Description */}
            <div>
              <label className="block text-sm font-bold text-slate-800 mb-1">
                A) Product / Project Description <span className="text-rose-500">*</span>
              </label>
              <p className="text-xs text-slate-500 mb-2">
                Write freely. Include what you do, who you serve, what makes you different, and what problem you solve.
                The richer this is, the sharper every output.
              </p>
              <textarea
                value={input.product_description}
                onChange={e => setInput(p => ({ ...p, product_description: e.target.value }))}
                rows={6}
                className={`w-full px-4 py-3 rounded-xl border-2 outline-none transition text-sm leading-relaxed ${
                  errors.product_description ? 'border-rose-300 bg-rose-50' : 'border-slate-100 focus:border-indigo-400'
                }`}
                placeholder={`e.g. We're a B2B SaaS that helps indie law firms stop losing clients to BigLaw by automating case update emails. Our customers are solo practitioners and 2-5 attorney firms in the US who are terrible at proactive communication. Most legal software is built for enterprises — we're mobile-first and $49/mo. Our differentiation: we turn case status into plain-English client updates automatically. What's working: referral word of mouth. What's not: LinkedIn presence is zero.`}
              />
              {errors.product_description && (
                <p className="text-xs text-rose-500 mt-1">{errors.product_description}</p>
              )}
            </div>

            {/* B) Website */}
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">
                B) Website URL
                <span className="text-slate-400 font-normal ml-2">(optional)</span>
              </label>
              <input
                type="url"
                value={input.website_url}
                onChange={e => setInput(p => ({ ...p, website_url: e.target.value }))}
                className="w-full px-4 py-3 rounded-xl border-2 border-slate-100 focus:border-indigo-400 outline-none transition text-sm"
                placeholder="https://yourproduct.com"
              />
            </div>

            {/* C) Platform + D) Stage — two columns */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* C) Platform */}
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">
                  C) Platform <span className="text-rose-500">*</span>
                </label>
                <div className="flex flex-wrap gap-2">
                  {PLATFORMS.map(p => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setInput(prev => ({ ...prev, platform: p }))}
                      className={`px-4 py-2 rounded-xl text-sm font-bold transition ${
                        input.platform === p
                          ? 'bg-indigo-600 text-white shadow-md'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>

              {/* D) Stage */}
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">
                  D) Stage <span className="text-rose-500">*</span>
                </label>
                <div className="space-y-2">
                  {STAGES.map(s => (
                    <button
                      key={s.value}
                      type="button"
                      onClick={() => setInput(prev => ({ ...prev, stage: s.value }))}
                      className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm text-left transition ${
                        input.stage === s.value
                          ? 'bg-indigo-600 text-white shadow-md'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      <span className="font-bold">{s.label}</span>
                      <span className={`text-xs ${input.stage === s.value ? 'text-indigo-200' : 'text-slate-400'}`}>
                        {s.description}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* E) Brand Assets */}
            <div className="bg-slate-50 rounded-2xl p-6 border border-slate-100">
              <label className="block text-sm font-bold text-slate-700 mb-4">
                E) Brand Assets
                <span className="text-slate-400 font-normal ml-2">(all optional — we'll propose what's missing)</span>
              </label>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Brand Name</label>
                  <input
                    value={input.brand_name}
                    onChange={e => setInput(p => ({ ...p, brand_name: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl border-2 border-slate-200 focus:border-indigo-400 outline-none transition text-sm bg-white"
                    placeholder="e.g. LexBrief"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Logo URL</label>
                  <input
                    type="url"
                    value={input.logo_url}
                    onChange={e => setInput(p => ({ ...p, logo_url: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl border-2 border-slate-200 focus:border-indigo-400 outline-none transition text-sm bg-white"
                    placeholder="https://…/logo.png or leave blank"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Colors (hex)</label>
                  <input
                    value={input.brand_colors}
                    onChange={e => setInput(p => ({ ...p, brand_colors: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl border-2 border-slate-200 focus:border-indigo-400 outline-none transition text-sm bg-white"
                    placeholder="#1A1A2E, #E8D5B7"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Fonts</label>
                  <input
                    value={input.brand_fonts}
                    onChange={e => setInput(p => ({ ...p, brand_fonts: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl border-2 border-slate-200 focus:border-indigo-400 outline-none transition text-sm bg-white"
                    placeholder="e.g. Inter (body), Fraunces (headline)"
                  />
                </div>
              </div>
            </div>

            {/* F) Constraints */}
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-4">
                F) Constraints
              </label>
              <div className="space-y-4">
                {/* Audience location */}
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Audience Location</label>
                  <input
                    value={input.audience_location}
                    onChange={e => setInput(p => ({ ...p, audience_location: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl border-2 border-slate-100 focus:border-indigo-400 outline-none transition text-sm"
                    placeholder="e.g. United States, UK, India, Global"
                  />
                </div>

                {/* Tone */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-xs font-bold text-slate-600">
                      Tone <span className="text-rose-500">*</span> — pick 2–3
                    </label>
                    <span className="text-xs text-slate-400">{input.tone_keywords.length}/3 selected</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {TONE_OPTIONS.map(tone => (
                      <button
                        key={tone}
                        type="button"
                        onClick={() => toggleTone(tone)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize transition ${
                          input.tone_keywords.includes(tone)
                            ? 'bg-violet-600 text-white'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {tone}
                      </button>
                    ))}
                  </div>
                  {errors.tone_keywords && (
                    <p className="text-xs text-rose-500 mt-1">{errors.tone_keywords}</p>
                  )}
                </div>

                {/* Do NOT include */}
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Do NOT Include</label>
                  <input
                    value={input.do_not_include}
                    onChange={e => setInput(p => ({ ...p, do_not_include: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl border-2 border-slate-100 focus:border-indigo-400 outline-none transition text-sm"
                    placeholder="e.g. human faces, coins, medical claims, competitor names"
                  />
                </div>
              </div>
            </div>

            {/* Error banner */}
            {error && (
              <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 text-rose-700 text-sm">
                {error}
              </div>
            )}

            {/* CTA */}
            <button
              onClick={handleGenerate}
              disabled={isGenerating}
              className="w-full py-5 bg-slate-900 text-white font-black text-base uppercase tracking-widest rounded-2xl shadow-xl hover:shadow-slate-900/30 transition disabled:opacity-50 flex items-center justify-center gap-3"
            >
              {isGenerating ? (
                <>
                  <svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                  </svg>
                  Generating Agency-Grade Output…
                </>
              ) : (
                'Generate 6-Step Marketing Plan'
              )}
            </button>

            {isGenerating && (
              <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-4 text-xs text-indigo-700 text-center">
                Running domain detection, creative brief, copy, visual system, and image prompts — this takes 30–60 seconds.
              </div>
            )}
          </div>
        </div>

        {/* ─── OUTPUT ──────────────────────────────────────────────────────── */}
        {output && (
          <div id="vmg-output" className="space-y-6">
            {/* Output header */}
            <div className="bg-white rounded-3xl shadow-xl overflow-hidden">
              <div className="bg-gradient-to-r from-slate-900 to-indigo-900 px-8 py-6">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-3 mb-2">
                      <span className="bg-emerald-400/20 text-emerald-300 text-xs font-bold px-3 py-1 rounded-full">
                        Agency Output Ready
                      </span>
                      <span className="text-slate-400 text-xs">
                        {output.platform} · {output.stage} · {new Date(output.generated_at).toLocaleTimeString()}
                      </span>
                    </div>
                    <h1 className="text-2xl font-black text-white tracking-tight">
                      {output.brand_name || 'Brand'} — Visual Marketing Plan
                    </h1>
                    <p className="text-slate-400 text-sm mt-1">
                      {output.step1_domain_vibe?.industry_domain} ·{' '}
                      {VIBE_LABELS[output.step1_domain_vibe?.visual_vibe]?.label || output.step1_domain_vibe?.visual_vibe_label}
                    </p>
                  </div>
                  <div className="text-right">
                    {output.step1_domain_vibe?.visual_vibe && (
                      <div
                        className="text-xs font-black px-3 py-1.5 rounded-full"
                        style={{
                          color: VIBE_LABELS[output.step1_domain_vibe.visual_vibe]?.color || '#4F46E5',
                          backgroundColor: VIBE_LABELS[output.step1_domain_vibe.visual_vibe]?.bg || '#EEF2FF',
                        }}
                      >
                        {VIBE_LABELS[output.step1_domain_vibe.visual_vibe]?.label || output.step1_domain_vibe.visual_vibe}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* STEP 1 — Domain & Vibe */}
            <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-8">
              <SectionHeader step="01" title="Domain & Vibe Detection" subtitle="Inferred industry, persona, positioning, visual category, and anti-style" />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div className="bg-slate-50 rounded-2xl p-5 border border-slate-100">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-widest block mb-1">Industry / Domain</span>
                    <p className="text-slate-900 font-bold text-lg">{output.step1_domain_vibe.industry_domain}</p>
                  </div>
                  <div className="bg-slate-50 rounded-2xl p-5 border border-slate-100">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-widest block mb-2">Positioning Angle</span>
                    <p className="text-slate-800 italic text-sm leading-relaxed">
                      "{output.step1_domain_vibe.positioning_angle}"
                    </p>
                  </div>
                  <div
                    className="rounded-2xl p-5 border"
                    style={{
                      backgroundColor: VIBE_LABELS[output.step1_domain_vibe.visual_vibe]?.bg || '#EEF2FF',
                      borderColor: VIBE_LABELS[output.step1_domain_vibe.visual_vibe]?.color + '30' || '#4F46E5',
                    }}
                  >
                    <span className="text-xs font-bold uppercase tracking-widest block mb-1"
                      style={{ color: VIBE_LABELS[output.step1_domain_vibe.visual_vibe]?.color || '#4F46E5' }}>
                      Visual Vibe
                    </span>
                    <p className="font-black text-lg"
                      style={{ color: VIBE_LABELS[output.step1_domain_vibe.visual_vibe]?.color || '#4F46E5' }}>
                      {VIBE_LABELS[output.step1_domain_vibe.visual_vibe]?.label || output.step1_domain_vibe.visual_vibe_label}
                    </p>
                  </div>
                </div>
                <div className="space-y-4">
                  <div className="bg-slate-50 rounded-2xl p-5 border border-slate-100">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-widest block mb-3">Audience Persona</span>
                    <div className="space-y-3 text-sm">
                      <div>
                        <span className="font-bold text-slate-700 block">Who they are</span>
                        <p className="text-slate-600">{output.step1_domain_vibe.audience_persona.who_they_are}</p>
                      </div>
                      <div>
                        <span className="font-bold text-slate-700 block">What they care about</span>
                        <p className="text-slate-600">{output.step1_domain_vibe.audience_persona.what_they_care_about}</p>
                      </div>
                      <div>
                        <span className="font-bold text-slate-700 block">What they fear</span>
                        <p className="text-slate-600">{output.step1_domain_vibe.audience_persona.what_they_fear}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <div className="mt-6">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-widest block mb-3">Anti-Style List — never do these in this domain</span>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                  {(output.step1_domain_vibe.anti_style_list || []).map((item, i) => (
                    <div key={i} className="flex items-start gap-2 bg-rose-50 rounded-xl p-3 border border-rose-100 text-xs text-rose-700">
                      <span className="text-rose-400 font-black flex-shrink-0">✕</span>
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* STEP 2 — Creative Brief */}
            <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-8">
              <SectionHeader step="02" title="Creative Brief" subtitle="One-page agency brief — core message, benefits, proof, CTA, and visual keywords" />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div>
                  <div className="bg-indigo-50 rounded-2xl p-5 border border-indigo-100 mb-5">
                    <span className="text-xs font-bold text-indigo-600 uppercase tracking-widest block mb-2">Core Message</span>
                    <p className="text-slate-900 font-bold text-base leading-snug">
                      {output.step2_creative_brief.core_message}
                    </p>
                  </div>
                  <div className="mb-5">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-widest block mb-3">3 Key Benefits</span>
                    {(output.step2_creative_brief.key_benefits || []).map((b, i) => (
                      <div key={i} className="flex items-start gap-3 mb-2">
                        <span className="w-6 h-6 bg-emerald-100 text-emerald-700 text-xs font-black rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                          {i + 1}
                        </span>
                        <p className="text-sm text-slate-700">{b}</p>
                      </div>
                    ))}
                  </div>
                  <div>
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-widest block mb-3">3 Proof Cues</span>
                    {(output.step2_creative_brief.proof_cues || []).map((c, i) => (
                      <div key={i} className="flex items-start gap-3 mb-2">
                        <span className="w-6 h-6 bg-amber-100 text-amber-700 text-xs font-black rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                          {i + 1}
                        </span>
                        <p className="text-sm text-slate-700">{c}</p>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="space-y-5">
                  <div className="bg-slate-50 rounded-2xl p-5 border border-slate-100">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-widest block mb-2">CTA Style</span>
                    <p className="text-slate-800 font-semibold text-sm">{output.step2_creative_brief.cta_style}</p>
                  </div>
                  <div className="bg-slate-50 rounded-2xl p-5 border border-slate-100">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-widest block mb-2">Content Objective</span>
                    <p className="text-slate-700 text-sm">{output.step2_creative_brief.content_objective}</p>
                  </div>
                  <div>
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-widest block mb-3">Visual Keywords</span>
                    <div className="flex flex-wrap">
                      {(output.step2_creative_brief.visual_keywords || []).map((kw, i) => (
                        <Tag key={i} text={kw} />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* STEP 3 — Copy */}
            <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-8">
              <SectionHeader
                step="03"
                title="Platform-Ready Copy"
                subtitle={`Scroll-stopping copy for ${output.platform} — 2 angles, 5 hooks, 10 hashtags`}
              />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                <ProseBlock label="Main Post" text={output.step3_copy.main_post} copyable />
                <ProseBlock label="Alternative Post (Different Angle)" text={output.step3_copy.alternative_post} copyable />
              </div>
              <div className="mb-6">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-widest block mb-3">5 Hook Options</span>
                <div className="space-y-2">
                  {(output.step3_copy.hooks || []).map((hook, i) => (
                    <div key={i} className="flex items-start gap-3 bg-slate-50 rounded-xl px-4 py-3 border border-slate-100">
                      <span className="text-xs font-black text-slate-400 mt-0.5 w-4 flex-shrink-0">{i + 1}.</span>
                      <p className="text-sm text-slate-800 flex-1">{hook}</p>
                      <CopyButton text={hook} />
                    </div>
                  ))}
                </div>
              </div>
              <div className="mb-4">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-widest block mb-3">10 Hashtags</span>
                <div className="flex flex-wrap">
                  {(output.step3_copy.hashtags || []).map((tag, i) => (
                    <Tag key={i} text={tag.startsWith('#') ? tag : `#${tag}`} color="#0F766E" bg="#F0FDFA" />
                  ))}
                </div>
              </div>
              {output.step3_copy.compliance_disclaimer && (
                <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-xs text-amber-800">
                  <span className="font-bold block mb-1">Compliance Note (regulated industry)</span>
                  {output.step3_copy.compliance_disclaimer}
                </div>
              )}
            </div>

            {/* STEP 4 — Visual System */}
            <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-8">
              <SectionHeader step="04" title="Visual System" subtitle="Reusable domain-adaptive template — color, light, shape, composition, type, space" />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {[
                  { label: 'Color Logic', value: output.step4_visual_system.color_logic },
                  { label: 'Lighting & Texture', value: output.step4_visual_system.lighting_texture },
                  { label: 'Shape Language', value: output.step4_visual_system.shape_language },
                  { label: 'Composition Rules (1:1)', value: output.step4_visual_system.composition_rules_1x1 },
                  { label: 'Typography Placement', value: output.step4_visual_system.typography_placement },
                  { label: 'Negative Space Rules', value: output.step4_visual_system.negative_space_rules },
                ].map((item, i) => (
                  <div key={i} className="bg-slate-50 rounded-2xl p-5 border border-slate-100">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-widest block mb-2">{item.label}</span>
                    <p className="text-sm text-slate-700 leading-relaxed">{item.value}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* STEP 5 — Image Generation Prompts */}
            <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-8">
              <SectionHeader step="05" title="Image Generation Prompts" subtitle="3 variants × Gemini / Midjourney / Nano Banana — with logo placement and avoid lists" />
              <div className="space-y-6">
                <ImageVariantCard
                  title="Hero Concept"
                  tag="HERO"
                  variant={output.step5_image_prompts.hero_concept}
                  tagColor="#7C3AED"
                />
                <ImageVariantCard
                  title="Simple Template"
                  tag="TEMPLATE"
                  variant={output.step5_image_prompts.simple_template}
                  tagColor="#0891B2"
                />
                <ImageVariantCard
                  title="Story Variant"
                  tag="STORY"
                  variant={output.step5_image_prompts.story_variant}
                  tagColor="#0D9488"
                />
              </div>
            </div>

            {/* STEP 6 — Quality Check */}
            <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-8">
              <SectionHeader step="06" title="Quality Check" subtitle="Scored 1–10 on brand consistency, non-genericness, platform fit, and agency feel — with revision" />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div>
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-widest block mb-5">Scores</span>
                  <ScoreMeter label="Brand Consistency" score={output.step6_quality_check.scores.brand_consistency} />
                  <ScoreMeter label="Non-Genericness" score={output.step6_quality_check.scores.non_genericness} />
                  <ScoreMeter label="Platform Suitability" score={output.step6_quality_check.scores.platform_suitability} />
                  <ScoreMeter label="Agency Feel" score={output.step6_quality_check.scores.agency_feel} />
                  <div className="mt-4 pt-4 border-t border-slate-100">
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-bold text-slate-700">Average</span>
                      <span className="text-xl font-black text-indigo-600">
                        {(
                          (output.step6_quality_check.scores.brand_consistency +
                            output.step6_quality_check.scores.non_genericness +
                            output.step6_quality_check.scores.platform_suitability +
                            output.step6_quality_check.scores.agency_feel) / 4
                        ).toFixed(1)}
                        /10
                      </span>
                    </div>
                  </div>
                </div>
                <div className="space-y-4">
                  <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5">
                    <span className="text-xs font-bold text-amber-700 uppercase tracking-widest block mb-2">Weakest Area</span>
                    <p className="text-sm text-amber-900">{output.step6_quality_check.weakest_area}</p>
                  </div>
                  <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5">
                    <span className="text-xs font-bold text-emerald-700 uppercase tracking-widest block mb-2">Revision Applied</span>
                    <p className="text-sm text-emerald-900">{output.step6_quality_check.revision_applied}</p>
                  </div>
                  <div className="bg-slate-50 border border-slate-100 rounded-2xl p-5">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-widest block mb-2">Final Notes</span>
                    <p className="text-sm text-slate-700">{output.step6_quality_check.final_notes}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer action */}
            <div className="flex justify-center pb-10">
              <button
                onClick={() => { setOutput(null); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                className="px-8 py-3 bg-white text-slate-800 font-bold rounded-2xl border border-slate-200 hover:border-indigo-400 hover:text-indigo-600 transition shadow-sm"
              >
                Generate Another
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default VisualMarketingGenerator;
