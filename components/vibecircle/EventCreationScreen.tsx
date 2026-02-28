import React, { useState } from 'react';
import { useAppContext } from '../../VibeCircleApp';

const THEME_COLORS = [
  { label: 'Purple Dream', value: 'purple', class: 'from-purple-500 to-indigo-600' },
  { label: 'Rose Gold', value: 'rose', class: 'from-pink-400 to-rose-600' },
  { label: 'Teal Glow', value: 'teal', class: 'from-teal-400 to-cyan-600' },
  { label: 'Golden Hour', value: 'amber', class: 'from-amber-400 to-orange-500' },
  { label: 'Emerald', value: 'emerald', class: 'from-emerald-400 to-green-600' },
];

const EventCreationScreen: React.FC = () => {
  const { createEvent, navigate } = useAppContext();
  const [form, setForm] = useState({
    name: '',
    hostName: '',
    date: new Date().toISOString().split('T')[0],
    themeColor: 'purple',
    housieMode: 'classic' as 'classic' | 'bollywood',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.name.trim()) e.name = 'Event name is required';
    if (!form.hostName.trim()) e.hostName = 'Your name is required';
    if (!form.date) e.date = 'Date is required';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    createEvent({
      name: form.name.trim(),
      hostName: form.hostName.trim(),
      date: form.date,
      themeColor: form.themeColor,
      housieMode: form.housieMode,
    });
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6 py-12">
      <div className="w-full max-w-lg">
        {/* Header */}
        <div className="text-center mb-8">
          <button
            onClick={() => navigate('landing')}
            className="text-purple-400 hover:text-purple-300 text-sm mb-4 flex items-center gap-1 mx-auto"
          >
            ← Back
          </button>
          <div className="text-5xl mb-3">🎪</div>
          <h1 className="text-3xl font-extrabold text-white mb-2">Create Your Event</h1>
          <p className="text-purple-300">Set up your VibeCircle experience</p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="bg-white/10 backdrop-blur-md rounded-3xl p-8 border border-white/10 space-y-6">

          {/* Event Name */}
          <div>
            <label className="block text-sm font-semibold text-purple-200 mb-2">Event Name</label>
            <input
              type="text"
              value={form.name}
              onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              placeholder="Priya's Birthday Bash 🎂"
              className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white placeholder-purple-400 focus:outline-none focus:ring-2 focus:ring-purple-400 focus:border-transparent transition-all"
            />
            {errors.name && <p className="text-red-400 text-xs mt-1">{errors.name}</p>}
          </div>

          {/* Host Name */}
          <div>
            <label className="block text-sm font-semibold text-purple-200 mb-2">Your Name (Host)</label>
            <input
              type="text"
              value={form.hostName}
              onChange={e => setForm(f => ({ ...f, hostName: e.target.value }))}
              placeholder="Enter your name"
              className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white placeholder-purple-400 focus:outline-none focus:ring-2 focus:ring-purple-400 focus:border-transparent transition-all"
            />
            {errors.hostName && <p className="text-red-400 text-xs mt-1">{errors.hostName}</p>}
          </div>

          {/* Date */}
          <div>
            <label className="block text-sm font-semibold text-purple-200 mb-2">Event Date</label>
            <input
              type="date"
              value={form.date}
              onChange={e => setForm(f => ({ ...f, date: e.target.value }))}
              className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-purple-400 focus:border-transparent transition-all [color-scheme:dark]"
            />
            {errors.date && <p className="text-red-400 text-xs mt-1">{errors.date}</p>}
          </div>

          {/* Theme Color */}
          <div>
            <label className="block text-sm font-semibold text-purple-200 mb-3">Theme Color</label>
            <div className="flex flex-wrap gap-2">
              {THEME_COLORS.map(c => (
                <button
                  key={c.value}
                  type="button"
                  onClick={() => setForm(f => ({ ...f, themeColor: c.value }))}
                  className={`px-3 py-2 rounded-xl text-white text-sm font-medium bg-gradient-to-r ${c.class} transition-all duration-200 ${
                    form.themeColor === c.value
                      ? 'ring-2 ring-white ring-offset-2 ring-offset-transparent scale-105'
                      : 'opacity-70 hover:opacity-100'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          {/* Housie Mode */}
          <div>
            <label className="block text-sm font-semibold text-purple-200 mb-3">Housie Mode</label>
            <div className="grid grid-cols-2 gap-3">
              {[
                { value: 'classic', label: '🎱 Classic', desc: 'Standard 1–90 Tambola' },
                { value: 'bollywood', label: '🎬 Bollywood', desc: 'AI Bollywood announcements' },
              ].map(m => (
                <button
                  key={m.value}
                  type="button"
                  onClick={() => setForm(f => ({ ...f, housieMode: m.value as 'classic' | 'bollywood' }))}
                  className={`p-4 rounded-xl border text-left transition-all duration-200 ${
                    form.housieMode === m.value
                      ? 'bg-purple-600/60 border-purple-400 text-white'
                      : 'bg-white/5 border-white/10 text-purple-200 hover:bg-white/10'
                  }`}
                >
                  <div className="font-bold text-sm">{m.label}</div>
                  <div className="text-xs opacity-70 mt-1">{m.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            className="w-full py-4 bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-400 hover:to-purple-500 text-white font-bold rounded-2xl text-lg shadow-xl transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
          >
            🚀 Create Event
          </button>
        </form>
      </div>
    </div>
  );
};

export default EventCreationScreen;
