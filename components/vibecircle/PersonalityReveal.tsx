import React, { useState, useEffect } from 'react';
import { useAppContext } from '../../VibeCircleApp';

const CARD_COLORS = [
  { bg: 'from-violet-500 to-purple-700', label: '👥 How Others See You' },
  { bg: 'from-pink-500 to-rose-700', label: '🪞 How You See Yourself' },
  { bg: 'from-amber-500 to-orange-600', label: '✨ True Identity' },
];

const PersonalityReveal: React.FC = () => {
  const { state, navigate, nextPersonality, votePoll, getParticipantById } = useAppContext();
  const [revealStep, setRevealStep] = useState(0); // 0: none, 1: group, 2: self, 3: true, 4: poll
  const [animKey, setAnimKey] = useState(0);

  const current = state.personalityData[state.currentPersonalityIndex];
  const participant = current ? getParticipantById(current.participantId) : null;
  const isLast = state.currentPersonalityIndex === state.personalityData.length - 1;

  useEffect(() => {
    setRevealStep(0);
    setAnimKey(k => k + 1);
    const t = setTimeout(() => setRevealStep(1), 600);
    return () => clearTimeout(t);
  }, [state.currentPersonalityIndex]);

  if (!current || !participant) {
    return (
      <div className="min-h-screen flex items-center justify-center text-white">
        <button onClick={() => navigate('host-dashboard')} className="px-6 py-3 bg-purple-600 rounded-xl font-bold">
          Back to Dashboard
        </button>
      </div>
    );
  }

  const totalVotes = Object.values(current.pollVotes).reduce((a, b) => a + b, 0);

  const revealCard = (step: number, title: string, value: string, gradient: string) => {
    const visible = revealStep >= step;
    return (
      <div
        className={`transition-all duration-500 ${visible ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-6 scale-95'}`}
        style={{ transitionDelay: `${(step - 1) * 150}ms` }}
      >
        <div className={`bg-gradient-to-br ${gradient} rounded-2xl p-5 shadow-xl`}>
          <p className="text-white/70 text-xs font-semibold uppercase tracking-wider mb-2">{title}</p>
          <p className="text-white text-2xl font-extrabold">{value}</p>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-violet-950 via-purple-900 to-indigo-950 text-white">
      {/* Top Bar */}
      <div className="flex items-center justify-between px-6 py-4 bg-black/20">
        <div>
          <p className="text-purple-300 text-xs uppercase tracking-wider">Personality Reveal</p>
          <p className="text-white font-bold">
            {state.currentPersonalityIndex + 1} / {state.personalityData.length}
          </p>
        </div>
        <button onClick={() => navigate('host-dashboard')} className="text-purple-400 hover:text-purple-300 text-sm">
          ✕ Exit
        </button>
      </div>

      <div className="flex-1 flex flex-col items-center px-6 py-8 text-center max-w-lg mx-auto w-full">

        {/* Participant */}
        <div
          key={animKey}
          className="mb-8 transition-all duration-500"
        >
          <div className="w-28 h-28 rounded-full bg-white/10 border-4 border-purple-400 flex items-center justify-center text-6xl mx-auto mb-3 shadow-xl">
            {participant.avatar}
          </div>
          <h1 className="text-3xl font-extrabold">{participant.name}</h1>
          <p className="text-purple-300 text-sm mt-1">Personality Snapshot 🎭</p>
        </div>

        {/* Reveal Cards */}
        <div className="w-full grid gap-4 mb-6">
          {revealCard(1, CARD_COLORS[0].label, current.groupImage, CARD_COLORS[0].bg)}
          {revealCard(2, CARD_COLORS[1].label, current.selfImage, CARD_COLORS[1].bg)}
          {revealStep >= 3 && (
            <div className="transition-all duration-500 opacity-100 translate-y-0 scale-100">
              <div className="bg-gradient-to-br from-amber-500 to-orange-600 rounded-2xl p-5 shadow-xl border-2 border-yellow-400/50">
                <p className="text-white/70 text-xs font-semibold uppercase tracking-wider mb-2">✨ True Identity Revealed!</p>
                <p className="text-white text-3xl font-extrabold">{current.trueIdentity}</p>
              </div>
            </div>
          )}
        </div>

        {/* Reveal steps */}
        {revealStep < 3 && (
          <button
            onClick={() => setRevealStep(s => Math.min(s + 1, 3))}
            className="px-8 py-3 bg-white/10 border border-white/20 text-white font-bold rounded-2xl hover:bg-white/20 transition-all mb-4"
          >
            {revealStep === 1 ? '👁️ Reveal Self Image' : '✨ Reveal True Identity'}
          </button>
        )}

        {/* Poll */}
        {revealStep >= 3 && (
          <div className="w-full bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/10 mb-6">
            <h3 className="text-white font-bold text-lg mb-4">🗳️ Which one is most {participant.name}?</h3>

            {!current.userVote ? (
              <div className="grid grid-cols-2 gap-3">
                {current.pollOptions.map(opt => (
                  <button
                    key={opt}
                    onClick={() => votePoll(opt)}
                    className="py-3 px-4 bg-white/10 border border-white/20 rounded-xl text-white font-medium hover:bg-purple-600/40 hover:border-purple-400/60 transition-all hover:scale-[1.02] active:scale-[0.98]"
                  >
                    {opt}
                  </button>
                ))}
              </div>
            ) : (
              <div className="space-y-3">
                {current.pollOptions.map(opt => {
                  const votes = current.pollVotes[opt] || 0;
                  const pct = totalVotes > 0 ? Math.round((votes / totalVotes) * 100) : 0;
                  const isWinner = opt === Object.entries(current.pollVotes).sort((a, b) => b[1] - a[1])[0]?.[0];
                  return (
                    <div key={opt} className="flex items-center gap-3">
                      <span className="text-white text-sm w-28 text-left font-medium">
                        {isWinner && '👑 '}{opt}
                      </span>
                      <div className="flex-1 bg-white/10 rounded-full h-4 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-700 ${isWinner ? 'bg-gradient-to-r from-yellow-400 to-amber-500' : 'bg-purple-500'}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="text-white/70 text-xs w-10 text-right">{pct}%</span>
                    </div>
                  );
                })}
                <p className="text-purple-300 text-xs mt-2">{totalVotes} votes cast</p>
              </div>
            )}
          </div>
        )}

        {/* Progress dots */}
        <div className="flex gap-2 mb-6">
          {state.personalityData.map((_, i) => (
            <div
              key={i}
              className={`w-2 h-2 rounded-full transition-all duration-300 ${
                i === state.currentPersonalityIndex ? 'bg-pink-400 scale-125' : i < state.currentPersonalityIndex ? 'bg-purple-400' : 'bg-white/20'
              }`}
            />
          ))}
        </div>

        {/* Next button */}
        {revealStep >= 3 && (
          <button
            onClick={nextPersonality}
            className="px-10 py-4 bg-gradient-to-r from-violet-500 to-purple-600 hover:from-violet-400 hover:to-purple-500 text-white font-bold rounded-2xl text-lg shadow-xl transition-all duration-200 hover:scale-105 active:scale-95"
          >
            {isLast ? '🏆 See Results' : 'Next Person →'}
          </button>
        )}
      </div>
    </div>
  );
};

export default PersonalityReveal;
