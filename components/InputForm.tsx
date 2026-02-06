
import React, { useState } from 'react';
import { UserInput } from '../types';

interface Props {
  onSubmit: (input: UserInput) => void;
  isLoading: boolean;
}

const InputForm: React.FC<Props> = ({ onSubmit, isLoading }) => {
  const [currentStep, setCurrentStep] = useState(1);
  const totalSteps = 6;

  const [formData, setFormData] = useState({
    campaign_name: '',
    product_name: '',
    brand_logo: '',  // Add brand logo URL
    website_url: '',
    one_line_description: '',
    industry: '',
    stage: 'early_traction',
    primary_goal: 'leads',
    goal_details: '',
    ideal_customer: '',
    pain_point: '',
    geography: ['United States'],
    known_competitors: '',
    differentiation: '',
    communication_style: 'founder_authentic',
    content_creator: 'founder',
    available_time: '1-2 hours',
    active_channels: [] as string[],
    biggest_challenge: ''
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleCheckbox = (name: 'geography' | 'active_channels', value: string) => {
    setFormData(prev => {
      const current = prev[name];
      const next = current.includes(value) ? current.filter(v => v !== value) : [...current, value];
      return { ...prev, [name]: next };
    });
  };

  const nextStep = () => {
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
        one_line_description: formData.one_line_description
      },
      brand_name: formData.product_name,  // Add brand name
      brand_logo: formData.brand_logo || undefined,  // Add brand logo
      business: {
        industry: formData.industry,
        stage: formData.stage,
        primary_goal: formData.primary_goal,
        goal_details: formData.goal_details
      },
      target_market: {
        ideal_customer: formData.ideal_customer,
        pain_point: formData.pain_point,
        geography: formData.geography
      },
      competitive: {
        known_competitors: formData.known_competitors.split(',').map(s => s.trim()),
        differentiation: formData.differentiation
      },
      brand_personality: {
        communication_style: formData.communication_style,
        content_creator: formData.content_creator,
        available_time: formData.available_time
      },
      current_state: {
        active_channels: formData.active_channels,
        biggest_challenge: formData.biggest_challenge
      }
    };
    onSubmit(input);
  };

  const progressPercent = (currentStep / totalSteps) * 100;

  return (
    <div className="max-w-3xl mx-auto bg-white rounded-3xl shadow-2xl overflow-hidden border border-slate-100">
      <div className="bg-slate-900 p-8 text-center">
        <h2 className="text-3xl font-black text-white uppercase tracking-tighter">Strategic Intake</h2>
        <p className="text-slate-400 text-sm mt-2">Step {currentStep} of {totalSteps}: {
          currentStep === 1 ? 'Product Basics' :
          currentStep === 2 ? 'Business Goals' :
          currentStep === 3 ? 'Target Market' :
          currentStep === 4 ? 'Competitive Edge' :
          currentStep === 5 ? 'Brand personality' : 'Current Status'
        }</p>
        <div className="w-full bg-slate-800 h-1.5 rounded-full mt-6 overflow-hidden">
          <div className="bg-indigo-500 h-full transition-all duration-500" style={{ width: `${progressPercent}%` }}></div>
        </div>
      </div>

      <div className="p-8 md:p-12">
        {currentStep === 1 && (
          <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
            <h3 className="text-2xl font-bold text-slate-900">Let's start with the fundamentals</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Campaign Name *</label>
                <input 
                  required 
                  name="campaign_name" 
                  value={formData.campaign_name} 
                  onChange={handleChange} 
                  className="w-full px-4 py-3 rounded-xl border-2 border-indigo-200 focus:border-indigo-500 outline-none transition bg-indigo-50" 
                  placeholder="e.g., Q1 2025 Launch Campaign, Summer Brand Awareness" 
                />
                <p className="text-xs text-slate-500 mt-1">Give this marketing campaign a memorable name</p>
              </div>
              <div className="border-t border-slate-200 pt-4 mt-4">
                <p className="text-sm font-semibold text-slate-600 mb-3">Product/Service Details</p>
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Product/Service Name *</label>
                <input required name="product_name" value={formData.product_name} onChange={handleChange} className="w-full px-4 py-3 rounded-xl border-2 border-slate-100 focus:border-indigo-500 outline-none transition" placeholder="e.g., CERA Engine" />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Brand Logo URL (Optional)</label>
                <input type="url" name="brand_logo" value={formData.brand_logo} onChange={handleChange} className="w-full px-4 py-3 rounded-xl border-2 border-slate-100 focus:border-indigo-500 outline-none transition" placeholder="https://yourwebsite.com/logo.png" />
                <p className="text-xs text-slate-500 mt-1">URL to your brand logo (for Instagram image generation)</p>
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Website URL *</label>
                <input required type="url" name="website_url" value={formData.website_url} onChange={handleChange} className="w-full px-4 py-3 rounded-xl border-2 border-slate-100 focus:border-indigo-500 outline-none transition" placeholder="https://yourwebsite.com" />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">One-sentence description *</label>
                <textarea required name="one_line_description" value={formData.one_line_description} onChange={handleChange} className="w-full px-4 py-3 rounded-xl border-2 border-slate-100 focus:border-indigo-500 outline-none transition h-24" placeholder="Describe your product in one sentence..." />
              </div>
            </div>
          </div>
        )}

        {currentStep === 2 && (
          <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
            <h3 className="text-2xl font-bold text-slate-900">Business Fundamentals</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Industry/Category</label>
                <input name="industry" value={formData.industry} onChange={handleChange} className="w-full px-4 py-3 rounded-xl border-2 border-slate-100 focus:border-indigo-500 outline-none transition" placeholder="SaaS, Agency, E-commerce..." />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Business Stage</label>
                <select name="stage" value={formData.stage} onChange={handleChange} className="w-full px-4 py-3 rounded-xl border-2 border-slate-100 focus:border-indigo-500 outline-none transition">
                  <option value="pre_launch">Pre-launch</option>
                  <option value="just_launched">Just launched</option>
                  <option value="early_traction">Early traction</option>
                  <option value="growing">Growing</option>
                  <option value="scaling">Scaling</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Primary Goal</label>
                <select name="primary_goal" value={formData.primary_goal} onChange={handleChange} className="w-full px-4 py-3 rounded-xl border-2 border-slate-100 focus:border-indigo-500 outline-none transition">
                  <option value="awareness">Generate awareness</option>
                  <option value="audience">Build audience</option>
                  <option value="leads">Generate leads</option>
                  <option value="revenue">Drive revenue</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {currentStep === 3 && (
          <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
            <h3 className="text-2xl font-bold text-slate-900">Target Market</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Ideal Customer Profile</label>
                <textarea name="ideal_customer" value={formData.ideal_customer} onChange={handleChange} className="w-full px-4 py-3 rounded-xl border-2 border-slate-100 focus:border-indigo-500 outline-none transition h-24" placeholder="Role + Company type..." />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Specific Pain Point</label>
                <textarea name="pain_point" value={formData.pain_point} onChange={handleChange} className="w-full px-4 py-3 rounded-xl border-2 border-slate-100 focus:border-indigo-500 outline-none transition h-24" placeholder="What keeps them up at night?" />
              </div>
            </div>
          </div>
        )}

        {currentStep === 4 && (
          <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
            <h3 className="text-2xl font-bold text-slate-900">Competitive Edge</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Known Competitors (comma separated)</label>
                <input name="known_competitors" value={formData.known_competitors} onChange={handleChange} className="w-full px-4 py-3 rounded-xl border-2 border-slate-100 focus:border-indigo-500 outline-none transition" placeholder="CompA, CompB..." />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">What makes you different?</label>
                <textarea name="differentiation" value={formData.differentiation} onChange={handleChange} className="w-full px-4 py-3 rounded-xl border-2 border-slate-100 focus:border-indigo-500 outline-none transition h-32" placeholder="Your secret sauce..." />
              </div>
            </div>
          </div>
        )}

        {currentStep === 5 && (
          <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
            <h3 className="text-2xl font-bold text-slate-900">Brand Personality</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Communication Style</label>
                <select name="communication_style" value={formData.communication_style} onChange={handleChange} className="w-full px-4 py-3 rounded-xl border-2 border-slate-100 focus:border-indigo-500 outline-none transition">
                  <option value="professional">Professional & Data-driven</option>
                  <option value="founder_authentic">Founder-authentic</option>
                  <option value="educator">Educator & Helpful</option>
                  <option value="bold">Bold & Contrarian</option>
                  <option value="casual">Casual & Relatable</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Available Execution Time</label>
                <select name="available_time" value={formData.available_time} onChange={handleChange} className="w-full px-4 py-3 rounded-xl border-2 border-slate-100 focus:border-indigo-500 outline-none transition">
                  <option value="low">Less than 1 hour/day</option>
                  <option value="medium">1-2 hours/day</option>
                  <option value="high">3+ hours/day</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {currentStep === 6 && (
          <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
            <h3 className="text-2xl font-bold text-slate-900">Current Status</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Current #1 struggle</label>
                <textarea name="biggest_challenge" value={formData.biggest_challenge} onChange={handleChange} className="w-full px-4 py-3 rounded-xl border-2 border-slate-100 focus:border-indigo-500 outline-none transition h-32" placeholder="What's blocking you?" />
              </div>
            </div>
          </div>
        )}

        <div className="mt-12 pt-8 border-t border-slate-100 flex justify-between gap-4">
          <button onClick={prevStep} disabled={currentStep === 1 || isLoading} className="flex-1 py-4 bg-slate-50 text-slate-400 font-bold rounded-xl hover:bg-slate-100 disabled:opacity-30 transition">
            Back
          </button>
          <button onClick={nextStep} disabled={isLoading} className="flex-[2] py-4 bg-indigo-600 text-white font-bold rounded-xl shadow-lg hover:shadow-indigo-500/30 transition">
            {isLoading ? <i className="fas fa-spinner fa-spin mr-2"></i> : (currentStep === totalSteps ? 'Analyze Product' : 'Next Step')}
          </button>
        </div>
      </div>
    </div>
  );
};

export default InputForm;
