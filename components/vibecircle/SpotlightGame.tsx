import React, { useState, useEffect } from 'react';
import { useAppContext } from '../../VibeCircleApp';

const SpotlightGame: React.FC = () => {
  const { state, navigate, nextSpotlight, reactToSpotlight, getParticipantById } = useAppContext();
  const [showIntro, setShowIntro] = useState(false);
  const [animating, setAnimating] = useState(true);

  const currentIntro = state.spotlightIntros[state.currentSpotlightIndex];
  const currentParticipant = currentIntro ? getParticipantById(currentIntro.participantId) : null;
  const isLast = state.currentSpotlightIndex === state.spotlightIntros.length - 1;

  // Animate entry
  useEffect(() => {
    setShowIntro(false);
    setAnimating(true);
    const t1 = setTimeout(() => setAnimating(false), 800);
    const t2 = setTimeout(() => setShowIntro(true), 1200);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [state.currentSpotlightIndex]);

  if (!currentIntro || !currentParticipant) {
    return (
      <div className="min-h-screen flex items-center justify-center text-white">
        <div className="text-center">
          <div className="text-6xl mb-4">🎤</div>
          <p className="text-xl">No spotlight data available</p>
          <button onClick={() => navigate('host-dashboard')} className="mt-4 px-6 py-3 bg-purple-600 rounded-xl font-bold">
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const totalReactions = currentIntro.reactions.funny + currentIntro.reactions.savage + currentIntro.reactions.sweet;

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-purple-950 via-pink-900 to-indigo-950 text-white">
      {/* Top Bar */}
      <div className="flex items-center justify-between px-6 py-4 bg-black/20">
        <div>
          <p className="text-purple-300 text-xs uppercase tracking-wider">Spotlight</p>
          <p className="text-white font-bold">
            {state.currentSpotlightIndex + 1} / {state.spotlightIntros.length}
          </p>
        </div>
        <button
          onClick={() => navigate('host-dashboard')}
          className="text-purple-400 hover:text-purple-300 text-sm"
        >
          ✕ Exit
        </button>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center px-6 py-8 text-center">

        {/* Spotlight Circle */}
        <div className={`relative mb-8 transition-all duration-700 ${animating ? 'scale-50 opacity-0' : 'scale-100 opacity-100'}`}>
          {/* Glow ring */}
          <div className="absolute inset-0 rounded-full bg-yellow-400/20 blur-2xl scale-110" />
          <div className="relative w-44 h-44 rounded-full bg-gradient-to-br from-yellow-300 via-amber-400 to-orange-500 flex items-center justify-center shadow-2xl shadow-yellow-500/40">
            <span className="text-8xl">{currentParticipant.avatar}</span>
          </div>
          {/* Spotlight rays */}
          {!animating && (
            <div className="absolute inset-0 rounded-full animate-ping bg-yellow-400/10" />
          )}
        </div>

        {/* Name */}
        <h1 className={`text-4xl font-extrabold mb-2 transition-all duration-500 ${showIntro ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
          {currentParticipant.name}
        </h1>

        {/* Intro Text */}
        {showIntro && (
          <div className="max-w-lg mx-auto mb-8 animate-fade-in">
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20">
              <p className="text-xl md:text-2xl font-medium text-white leading-relaxed italic">
                "{currentIntro.introText}"
              </p>
            </div>
          </div>
        )}

        {/* Reactions */}
        {showIntro && (
          <div className="mb-8">
            <p className="text-purple-300 text-sm mb-4 font-medium">React to this intro! 👇</p>
            <div className="flex gap-4 justify-center">
              {[
                { type: 'funny' as const, emoji: '😂', label: 'Funniest', count: currentIntro.reactions.funny, color: 'from-yellow-400 to-amber-500' },
                { type: 'savage' as const, emoji: '🔥', label: 'Savage', count: currentIntro.reactions.savage, color: 'from-red-400 to-orange-500' },
                { type: 'sweet' as const, emoji: '❤️', label: 'Sweet', count: currentIntro.reactions.sweet, color: 'from-pink-400 to-rose-500' },
              ].map(r => {
                const voted = currentIntro.userReaction === r.type;
                return (
                  <button
                    key={r.type}
                    onClick={() => reactToSpotlight(r.type)}
                    disabled={!!currentIntro.userReaction}
                    className={`flex flex-col items-center gap-2 px-5 py-4 rounded-2xl border transition-all duration-200 ${
                      voted
                        ? `bg-gradient-to-br ${r.color} border-transparent scale-110 shadow-lg`
                        : currentIntro.userReaction
                        ? 'bg-white/5 border-white/10 opacity-50 cursor-not-allowed'
                        : 'bg-white/10 border-white/20 hover:bg-white/20 hover:scale-105 active:scale-95'
                    }`}
                  >
                    <span className="text-3xl">{r.emoji}</span>
                    <span className="text-white text-xs font-bold">{r.label}</span>
                    <span className="text-white/80 text-sm font-bold">{r.count}</span>
                  </button>
                );
              })}
            </div>
            {currentIntro.userReaction && (
              <p className="text-purple-300 text-sm mt-3 animate-fade-in">
                You reacted with {currentIntro.userReaction === 'funny' ? '😂' : currentIntro.userReaction === 'savage' ? '🔥' : '❤️'}
              </p>
            )}
          </div>
        )}

        {/* Progress dots */}
        <div className="flex gap-2 mb-8">
          {state.spotlightIntros.map((_, i) => (
            <div
              key={i}
              className={`w-2 h-2 rounded-full transition-all duration-300 ${
                i === state.currentSpotlightIndex ? 'bg-pink-400 scale-125' : i < state.currentSpotlightIndex ? 'bg-purple-400' : 'bg-white/20'
              }`}
            />
          ))}
        </div>

        {/* Navigation */}
        {showIntro && (
          <button
            onClick={nextSpotlight}
            className="px-10 py-4 bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-400 hover:to-purple-500 text-white font-bold rounded-2xl text-lg shadow-xl transition-all duration-200 hover:scale-105 active:scale-95"
          >
            {isLast ? '🏆 See Results' : 'Next Spotlight →'}
          </button>
        )}
      </div>

      {/* Leaderboard mini */}
      {showIntro && totalReactions > 0 && (
        <div className="px-6 py-4 bg-black/20 border-t border-white/10">
          <p className="text-center text-purple-300 text-xs">
            Total reactions: {totalReactions} 🎉
          </p>
        </div>
      )}
    </div>
  );
};

export default SpotlightGame;
