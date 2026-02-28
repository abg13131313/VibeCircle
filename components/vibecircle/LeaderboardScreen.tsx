import React from 'react';
import { useAppContext } from '../../VibeCircleApp';

const RANK_STYLES = [
  'text-yellow-400',
  'text-slate-300',
  'text-amber-600',
];

const RANK_EMOJIS = ['🥇', '🥈', '🥉'];

const LeaderboardScreen: React.FC = () => {
  const { navigate, getLeaderboard, state, setViewingProfile } = useAppContext();
  const leaderboard = getLeaderboard();

  const totalGamesPlayed = [
    state.spotlightIntros.length > 0,
    state.personalityData.length > 0,
    state.rapidFireBattles.length > 0,
    state.calledNumbers.length > 0,
  ].filter(Boolean).length;

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-yellow-950 via-amber-900 to-orange-950 text-white">
      {/* Header */}
      <div className="bg-black/20 px-6 py-5 border-b border-white/10">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <div>
            <p className="text-amber-300 text-xs uppercase tracking-widest font-semibold">Final Standings</p>
            <h1 className="text-2xl font-extrabold">🏆 Leaderboard</h1>
            <p className="text-amber-300 text-sm">{totalGamesPlayed} game{totalGamesPlayed !== 1 ? 's' : ''} played</p>
          </div>
          <button onClick={() => navigate('host-dashboard')} className="text-amber-400 hover:text-amber-300 text-sm">
            ← Dashboard
          </button>
        </div>
      </div>

      <div className="flex-1 max-w-2xl mx-auto w-full px-6 py-8 space-y-4">

        {/* Top 3 Podium */}
        {leaderboard.length >= 3 && (
          <div className="flex items-end justify-center gap-4 mb-8 pt-4">
            {/* 2nd */}
            <PodiumPillar entry={leaderboard[1]} rank={2} height="h-24" />
            {/* 1st */}
            <PodiumPillar entry={leaderboard[0]} rank={1} height="h-32" />
            {/* 3rd */}
            <PodiumPillar entry={leaderboard[2]} rank={3} height="h-16" />
          </div>
        )}

        {/* Full Leaderboard */}
        <div className="space-y-3">
          {leaderboard.map((entry, idx) => (
            <button
              key={entry.participant.id}
              onClick={() => setViewingProfile(entry.participant.id)}
              className="w-full bg-white/10 hover:bg-white/20 backdrop-blur-md rounded-2xl p-4 border border-white/10 hover:border-white/20 transition-all duration-200 text-left group"
            >
              <div className="flex items-center gap-4">
                {/* Rank */}
                <div className="w-10 text-center">
                  {idx < 3 ? (
                    <span className="text-2xl">{RANK_EMOJIS[idx]}</span>
                  ) : (
                    <span className={`text-lg font-extrabold ${RANK_STYLES[idx] || 'text-white/50'}`}>#{idx + 1}</span>
                  )}
                </div>

                {/* Avatar */}
                <span className="text-3xl">{entry.participant.avatar}</span>

                {/* Name & achievements */}
                <div className="flex-1 min-w-0">
                  <p className="text-white font-bold text-base truncate">
                    {entry.participant.name}
                    {entry.participant.isHost && <span className="ml-2 text-yellow-400 text-xs">👑 Host</span>}
                  </p>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {entry.achievements.slice(0, 4).map(a => (
                      <span key={a.id} className="text-sm" title={a.title}>{a.emoji}</span>
                    ))}
                    {entry.achievements.length > 4 && (
                      <span className="text-xs text-white/50">+{entry.achievements.length - 4}</span>
                    )}
                  </div>
                </div>

                {/* Points */}
                <div className="text-right">
                  <p className="text-yellow-400 font-extrabold text-xl">{entry.points}</p>
                  <p className="text-white/50 text-xs">points</p>
                </div>

                {/* Arrow */}
                <span className="text-white/30 group-hover:text-white/60 transition-colors">›</span>
              </div>
            </button>
          ))}
        </div>

        {/* Score breakdown */}
        <div className="bg-white/5 rounded-2xl p-5 border border-white/10">
          <h3 className="text-white font-bold mb-4 text-center">Score Guide</h3>
          <div className="grid grid-cols-2 gap-3 text-sm">
            {[
              { emoji: '⭐', label: 'Spotlight Star', pts: '50 pts' },
              { emoji: '🎭', label: 'Spotlight Part.', pts: '10 pts' },
              { emoji: '🔥', label: 'Rapid Fire Champ', pts: '30 pts' },
              { emoji: '⚡', label: 'Rapid Fire Part.', pts: '10 pts' },
              { emoji: '🏆', label: 'Full House', pts: '100 pts' },
              { emoji: '🐦', label: 'Early Five', pts: '25 pts' },
              { emoji: '🥇', label: 'Top Line', pts: '40 pts' },
              { emoji: '🎭', label: 'Personality', pts: '35 pts' },
            ].map(item => (
              <div key={item.label} className="flex items-center gap-2 text-white/70">
                <span>{item.emoji}</span>
                <span className="flex-1 text-xs">{item.label}</span>
                <span className="text-yellow-400 text-xs font-bold">{item.pts}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3 flex-wrap">
          <button
            onClick={() => navigate('host-dashboard')}
            className="flex-1 py-3 bg-white/10 border border-white/10 rounded-xl font-medium hover:bg-white/20 transition-all"
          >
            🎮 Play More Games
          </button>
          <button
            onClick={() => navigate('landing')}
            className="flex-1 py-3 bg-gradient-to-r from-amber-500 to-orange-600 rounded-xl font-bold text-white hover:scale-[1.02] transition-all"
          >
            🏠 Home
          </button>
        </div>
      </div>
    </div>
  );
};

function PodiumPillar({
  entry,
  rank,
  height,
}: {
  entry: { participant: { name: string; avatar: string }; points: number };
  rank: number;
  height: string;
}) {
  const colors: Record<number, string> = {
    1: 'from-yellow-400 to-amber-500',
    2: 'from-slate-300 to-slate-400',
    3: 'from-amber-600 to-orange-700',
  };
  return (
    <div className="flex flex-col items-center gap-2 flex-1">
      <span className="text-3xl">{entry.participant.avatar}</span>
      <p className="text-white text-xs font-bold text-center truncate w-full px-1">{entry.participant.name.split(' ')[0]}</p>
      <p className="text-yellow-400 text-sm font-extrabold">{entry.points} pts</p>
      <div className={`w-full ${height} bg-gradient-to-t ${colors[rank]} rounded-t-xl flex items-center justify-center`}>
        <span className="text-2xl">{['🥇', '🥈', '🥉'][rank - 1]}</span>
      </div>
    </div>
  );
}

export default LeaderboardScreen;
