import React from 'react';
import { useAppContext } from '../../VibeCircleApp';

const features = [
  { emoji: '🎤', title: 'Spotlight Intro', desc: 'AI-powered hilarious introductions for every guest' },
  { emoji: '🎭', title: 'Personality Reveal', desc: 'Uncover who people really are with fun group insights' },
  { emoji: '⚡', title: 'Rapid Fire Battles', desc: 'Head-to-head battles voted on by the crowd' },
  { emoji: '🎱', title: 'Smart Housie', desc: 'Digital Tambola with classic & Bollywood modes' },
];

const LandingScreen: React.FC = () => {
  const { navigate } = useAppContext();

  return (
    <div className="min-h-screen flex flex-col">
      {/* Hero */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-16 text-center text-white">
        <div className="mb-6">
          <span className="text-7xl">🎉</span>
        </div>
        <h1 className="text-5xl md:text-6xl font-extrabold mb-4 bg-gradient-to-r from-pink-300 via-purple-200 to-indigo-300 bg-clip-text text-transparent">
          VibeCircle
        </h1>
        <p className="text-xl md:text-2xl text-purple-200 mb-3 font-medium">
          Turn your group into the entertainment
        </p>
        <p className="text-purple-300 max-w-md mb-10">
          Interactive games powered by AI that bring laughter, insights, and memorable moments to every gathering
        </p>

        <div className="flex flex-col sm:flex-row gap-4 w-full max-w-sm">
          <button
            onClick={() => navigate('create-event')}
            className="flex-1 py-4 px-6 bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-400 hover:to-purple-500 text-white font-bold rounded-2xl text-lg shadow-xl shadow-purple-900/50 transition-all duration-200 hover:scale-105 active:scale-95"
          >
            🎪 Host an Event
          </button>
          <button
            onClick={() => navigate('join-event')}
            className="flex-1 py-4 px-6 bg-white/10 hover:bg-white/20 backdrop-blur-md text-white font-bold rounded-2xl text-lg border border-white/20 transition-all duration-200 hover:scale-105 active:scale-95"
          >
            🎟️ Join Event
          </button>
        </div>

        <p className="mt-4 text-sm text-purple-400">No app download needed • Works on any device</p>
      </div>

      {/* Features */}
      <div className="bg-black/20 backdrop-blur-md px-6 py-12">
        <h2 className="text-center text-white text-2xl font-bold mb-8">What's Inside VibeCircle?</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 max-w-4xl mx-auto">
          {features.map(f => (
            <div
              key={f.title}
              className="bg-white/10 backdrop-blur-md rounded-2xl p-5 text-center hover:bg-white/15 transition-all duration-200 border border-white/10"
            >
              <div className="text-4xl mb-3">{f.emoji}</div>
              <h3 className="text-white font-bold text-base mb-1">{f.title}</h3>
              <p className="text-purple-300 text-sm">{f.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Perfect For */}
      <div className="px-6 py-10 text-center text-white">
        <p className="text-purple-300 text-sm mb-4 uppercase tracking-widest font-semibold">Perfect For</p>
        <div className="flex flex-wrap justify-center gap-3">
          {['Kitty Parties', 'Birthday Gatherings', 'Social Clubs', 'Reunions', 'Team Get-Togethers'].map(tag => (
            <span
              key={tag}
              className="px-4 py-2 bg-purple-700/40 border border-purple-500/30 rounded-full text-sm font-medium"
            >
              {tag}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};

export default LandingScreen;
