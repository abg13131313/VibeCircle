import React, { useState } from 'react';
import { useAppContext } from '../../VibeCircleApp';

interface HostDashboardProps {
  isWaiting?: boolean;
}

const HostDashboard: React.FC<HostDashboardProps> = ({ isWaiting = false }) => {
  const { state, navigate, addDemoParticipants, startSpotlight, startPersonality, startRapidFire, startHousie, getLeaderboard, setViewingProfile } = useAppContext();
  const [copied, setCopied] = useState(false);

  const leaderboard = getLeaderboard();
  const participantCount = state.participants.length;
  const hasEnoughParticipants = participantCount >= 2;

  const gamesDone = {
    spotlight: state.spotlightIntros.length > 0 && state.screen !== 'spotlight-game',
    personality: state.personalityData.length > 0 && state.screen !== 'personality-reveal',
    rapidFire: state.rapidFireBattles.length > 0 && state.screen !== 'rapid-fire',
    housie: state.calledNumbers.length > 0 && state.screen !== 'housie',
  };

  const copyLink = () => {
    const link = `vibecircle.app/event/${state.event?.id}`;
    navigator.clipboard.writeText(link).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen text-white pb-10">
      {/* Header */}
      <div className="bg-black/20 backdrop-blur-md border-b border-white/10 px-6 py-5">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div>
            <p className="text-purple-300 text-xs uppercase tracking-widest font-semibold">Host Dashboard</p>
            <h1 className="text-2xl font-extrabold">{state.event?.name}</h1>
            <p className="text-purple-300 text-sm">Hosted by {state.event?.hostName} 👑</p>
          </div>
          <button
            onClick={() => navigate('landing')}
            className="text-purple-400 text-sm hover:text-purple-300"
          >
            ✕ Exit
          </button>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-6 py-8 space-y-8">

        {/* Event Info & Share */}
        <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/10">
          <div className="flex flex-wrap gap-4 items-center justify-between mb-4">
            <div>
              <p className="text-purple-300 text-xs mb-1">Event ID</p>
              <p className="text-2xl font-bold font-mono tracking-widest">{state.event?.id}</p>
            </div>
            <button
              onClick={copyLink}
              className="px-4 py-2 bg-purple-600/40 border border-purple-500/30 rounded-xl text-sm font-medium hover:bg-purple-600/60 transition-all"
            >
              {copied ? '✅ Copied!' : '📋 Copy Link'}
            </button>
          </div>
          <p className="text-purple-300 text-xs">Share this ID with participants to join</p>
          <div className="mt-3 bg-black/20 rounded-xl px-4 py-2 font-mono text-sm text-purple-200">
            vibecircle.app/event/{state.event?.id}
          </div>
        </div>

        {/* Participants */}
        <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/10">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold">
              Participants ({participantCount})
            </h2>
            <button
              onClick={addDemoParticipants}
              className="px-4 py-2 bg-indigo-600/40 border border-indigo-500/30 rounded-xl text-sm font-medium hover:bg-indigo-600/60 transition-all"
            >
              ➕ Add Demo Guests
            </button>
          </div>

          {participantCount === 0 ? (
            <p className="text-purple-400 text-sm text-center py-4">No participants yet. Share the event link!</p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {state.participants.map(p => {
                const entry = leaderboard.find(e => e.participant.id === p.id);
                return (
                  <button
                    key={p.id}
                    onClick={() => setViewingProfile(p.id)}
                    className="bg-white/5 hover:bg-white/15 rounded-xl p-3 flex items-center gap-3 transition-all text-left border border-white/5 hover:border-white/20"
                  >
                    <span className="text-2xl">{p.avatar}</span>
                    <div className="min-w-0">
                      <p className="text-white font-medium text-sm truncate">{p.name}</p>
                      <p className="text-purple-400 text-xs">
                        {p.isHost ? '👑 Host' : `${entry?.points || 0} pts`}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Games */}
        <div>
          <h2 className="text-lg font-bold mb-4">🎮 Games</h2>
          {!hasEnoughParticipants && (
            <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-4 mb-4 text-yellow-300 text-sm">
              ⚠️ Add at least 2 participants to start games. Click "Add Demo Guests" above!
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Spotlight */}
            <GameCard
              emoji="🎤"
              title="Spotlight Intro"
              description="AI-generated hilarious introductions for each guest"
              done={gamesDone.spotlight}
              disabled={!hasEnoughParticipants}
              onClick={startSpotlight}
              color="from-pink-500 to-rose-600"
            />

            {/* Personality Reveal */}
            <GameCard
              emoji="🎭"
              title="Personality Reveal"
              description="Uncover group image vs self image vs true identity"
              done={gamesDone.personality}
              disabled={!hasEnoughParticipants}
              onClick={startPersonality}
              color="from-purple-500 to-indigo-600"
            />

            {/* Rapid Fire */}
            <GameCard
              emoji="⚡"
              title="Rapid Fire Battles"
              description="Head-to-head battles voted on by everyone"
              done={gamesDone.rapidFire}
              disabled={!hasEnoughParticipants}
              onClick={startRapidFire}
              color="from-amber-500 to-orange-600"
            />

            {/* Housie */}
            <GameCard
              emoji="🎱"
              title={`Smart Housie — ${state.event?.housieMode === 'bollywood' ? '🎬 Bollywood' : '🎱 Classic'}`}
              description={state.event?.housieMode === 'bollywood' ? 'Tambola with Bollywood dialogues!' : 'Classic Tambola 1–90'}
              done={gamesDone.housie}
              disabled={!hasEnoughParticipants}
              onClick={startHousie}
              color="from-teal-500 to-cyan-600"
            />
          </div>
        </div>

        {/* Leaderboard Preview */}
        {leaderboard.some(e => e.points > 0) && (
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/10">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold">🏆 Leaderboard</h2>
              <button
                onClick={() => navigate('leaderboard')}
                className="text-purple-400 text-sm hover:text-purple-300"
              >
                View Full →
              </button>
            </div>
            <div className="space-y-2">
              {leaderboard.slice(0, 5).map((entry, idx) => (
                <div
                  key={entry.participant.id}
                  className="flex items-center gap-3 bg-white/5 rounded-xl px-4 py-3"
                >
                  <span className="text-lg font-bold text-purple-300 w-6 text-center">
                    {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`}
                  </span>
                  <span className="text-xl">{entry.participant.avatar}</span>
                  <span className="flex-1 text-white font-medium text-sm">{entry.participant.name}</span>
                  <span className="text-yellow-400 font-bold">{entry.points} pts</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Quick Actions */}
        <div className="flex gap-3 flex-wrap">
          <button
            onClick={() => navigate('leaderboard')}
            className="px-5 py-3 bg-white/10 border border-white/10 rounded-xl text-sm font-medium hover:bg-white/20 transition-all"
          >
            🏆 Full Leaderboard
          </button>
          <button
            onClick={() => navigate('landing')}
            className="px-5 py-3 bg-white/10 border border-white/10 rounded-xl text-sm font-medium hover:bg-white/20 transition-all"
          >
            🏠 Back to Home
          </button>
        </div>
      </div>
    </div>
  );
};

interface GameCardProps {
  emoji: string;
  title: string;
  description: string;
  done: boolean;
  disabled: boolean;
  onClick: () => void;
  color: string;
}

function GameCard({ emoji, title, description, done, disabled, onClick, color }: GameCardProps) {
  return (
    <div className={`bg-white/10 backdrop-blur-md rounded-2xl p-6 border ${done ? 'border-green-500/30' : 'border-white/10'} relative overflow-hidden`}>
      {done && (
        <div className="absolute top-3 right-3 text-green-400 text-xs font-bold bg-green-500/20 rounded-full px-2 py-1">
          ✓ Done
        </div>
      )}
      <div className="text-3xl mb-3">{emoji}</div>
      <h3 className="text-white font-bold mb-1">{title}</h3>
      <p className="text-purple-300 text-sm mb-4">{description}</p>
      <button
        onClick={onClick}
        disabled={disabled}
        className={`w-full py-3 rounded-xl font-bold text-sm transition-all duration-200 ${
          disabled
            ? 'bg-white/10 text-purple-400 cursor-not-allowed'
            : `bg-gradient-to-r ${color} text-white hover:scale-[1.02] active:scale-[0.98] shadow-lg`
        }`}
      >
        {done ? 'Play Again' : disabled ? 'Need More Participants' : `Start ${emoji}`}
      </button>
    </div>
  );
}

export default HostDashboard;
