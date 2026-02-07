import React, { useState, useRef, useEffect } from 'react';

interface CreateBrandModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (brandData: { brand_name: string; industry?: string; description?: string }) => void;
  isCreating?: boolean;
}

const CreateBrandModal: React.FC<CreateBrandModalProps> = ({ isOpen, onClose, onCreate, isCreating }) => {
  const [brandName, setBrandName] = useState('');
  const [industry, setIndustry] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setBrandName('');
      setIndustry('');
      setDescription('');
      setError('');
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  const handleSubmit = () => {
    if (!brandName.trim()) {
      setError('Brand name is required');
      return;
    }
    onCreate({
      brand_name: brandName.trim(),
      industry: industry.trim() || undefined,
      description: description.trim() || undefined,
    });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />

      {/* Modal */}
      <div className="relative bg-white rounded-3xl shadow-2xl w-full max-w-lg mx-4 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="bg-gradient-to-r from-indigo-600 to-violet-600 px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-white">Create New Brand</h2>
              <p className="text-indigo-200 text-sm mt-1">Set up your brand profile to start building strategies</p>
            </div>
            <button onClick={onClose} className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center text-white hover:bg-white/30 transition">
              <i className="fas fa-times text-sm"></i>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-8 space-y-5">
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1.5">Brand Name *</label>
            <input
              ref={inputRef}
              value={brandName}
              onChange={e => { setBrandName(e.target.value); setError(''); }}
              onKeyDown={e => { if (e.key === 'Enter' && !isCreating) handleSubmit(); }}
              className={`w-full px-4 py-3 rounded-xl border-2 outline-none transition text-lg ${error ? 'border-rose-300 bg-rose-50' : 'border-slate-200 focus:border-indigo-500'}`}
              placeholder="e.g., Acme Corp, FreshMeal, TechPulse"
              disabled={isCreating}
            />
            {error && <p className="text-xs text-rose-500 mt-1.5">{error}</p>}
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1.5">Industry <span className="text-slate-400 font-normal">(optional)</span></label>
            <input
              value={industry}
              onChange={e => setIndustry(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 focus:border-indigo-500 outline-none transition"
              placeholder="e.g., SaaS, E-commerce, Health & Wellness"
              disabled={isCreating}
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1.5">Description <span className="text-slate-400 font-normal">(optional)</span></label>
            <textarea
              value={description}
              onChange={e => setDescription(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 focus:border-indigo-500 outline-none transition h-20 resize-none"
              placeholder="A brief description of your brand"
              disabled={isCreating}
            />
          </div>
        </div>

        {/* Footer */}
        <div className="px-8 pb-8 flex gap-3">
          <button
            onClick={onClose}
            disabled={isCreating}
            className="flex-1 py-3.5 bg-slate-100 text-slate-600 font-semibold rounded-xl hover:bg-slate-200 transition disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={isCreating || !brandName.trim()}
            className="flex-[2] py-3.5 bg-indigo-600 text-white font-bold rounded-xl shadow-lg hover:bg-indigo-700 transition disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {isCreating ? (
              <>
                <i className="fas fa-circle-notch fa-spin"></i>
                Creating...
              </>
            ) : (
              <>
                Create Brand
                <i className="fas fa-arrow-right"></i>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default CreateBrandModal;
