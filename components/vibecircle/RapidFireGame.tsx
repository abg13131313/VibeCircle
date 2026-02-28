import React, { useState, useEffect } from 'react';
import { useAppContext } from '../../VibeCircleApp';

const RapidFireGame: React.FC = () => {
  const { state, navigate, nextBattle, voteBattle, getParticipantById } = useAppContext();
  const [revealed, setRevealed] = useState(false);
  const [animKey, setAnimKey] = useState(0);

  const battle = state.rapidFireBattles[state.currentBattleIndex];
  const p1 = battle ? getParticipantById(battle.player1Id) : null;
  const p2 = battle ? getParticipantById(battle.player2Id) : null;
  const isLast = state.currentBattleIndex === state.rapidFireBattles.length - 1;

  useEffect(() => {
    setRevealed(false);
    setAnimKey(k => k + 1);
    const t = setTimeout(() => setRevealed(true), 500);
    return () => clearTimeout(t);
  }, [state.currentBattleIndex]);

  if (!battle || !p1 || !p2) {
    return (
      <div className="min-h-screen flex items-center justify-center text-white">
        <div className="text-center">
          <p className="text-xl mb-4">No battles available</p>
          <button onClick={() => navigate('host-dashboard')} className="px-6 py-3 bg-purple-600 rounded-xl font-bold">
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const totalVotes = battle.votes.player1 + battle.votes.player2;
  const p1Pct = totalVotes > 0 ? Math.round((battle.votes.player1 / totalVotes) * 100) : 50;
  const p2Pct = totalVotes > 0 ? Math.round((battle.votes.player2 / totalVotes) * 100) : 50;

  const winnerParticipant = battle.winnerId ? getParticipantById(battle.winnerId) : null;

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-amber-950 via-orange-900 to-red-950 text-white">
      {/* Top Bar */}
      <div className="flex items-center justify-between px-6 py-4 bg-black/20">
        <div>
          <p className="text-amber-300 text-xs uppercase tracking-wider">Rapid Fire</p>
          <p className="text-white font-bold">
            Battle {state.currentBattleIndex + 1} / {state.rapidFireBattles.length}
          </p>
        </div>
        <button onClick={() => navigate('host-dashboard')} className="text-amber-400 hover:text-amber-300 text-sm">
          ✕ Exit
        </button>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center px-6 py-8 max-w-xl mx-auto w-full">

        {/* VS Banner */}
        <div
          key={animKey}
          className={`flex items-center gap-4 mb-8 transition-all duration-600 ${revealed ? 'opacity-100 scale-100' : 'opacity-0 scale-90'}`}
        >
          {/* Player 1 */}
          <div className={`flex-1 text-center transition-all duration-300 ${battle.winnerId && battle.winnerId !== battle.player1Id ? 'opacity-40' : ''}`}>
            <div className={`w-24 h-24 rounded-2xl mx-auto flex items-center justify-center text-5xl mb-2 shadow-xl transition-all duration-300 ${
              battle.userVote === battle.player1Id ? 'bg-gradient-to-br from-amber-400 to-orange-500 scale-110 ring-4 ring-yellow-400' : 'bg-white/10'
            }`}>
              {p1.avatar}
            </div>
            <p className="text-white font-bold text-sm">{p1.name}</p>
            {battle.userVote && (
              <p className="text-amber-300 text-lg font-extrabold mt-1">{battle.votes.player1} votes</p>
            )}
          </div>

          {/* VS */}
          <div className="flex-shrink-0">
            <div className="w-14 h-14 rounded-full bg-gradient-to-br from-amber-400 to-red-500 flex items-center justify-center shadow-xl shadow-amber-500/40">
              <span className="text-white font-extrabold text-lg">VS</span>
            </div>
          </div>

          {/* Player 2 */}
          <div className={`flex-1 text-center transition-all duration-300 ${battle.winnerId && battle.winnerId !== battle.player2Id ? 'opacity-40' : ''}`}>
            <div className={`w-24 h-24 rounded-2xl mx-auto flex items-center justify-center text-5xl mb-2 shadow-xl transition-all duration-300 ${
              battle.userVote === battle.player2Id ? 'bg-gradient-to-br from-amber-400 to-orange-500 scale-110 ring-4 ring-yellow-400' : 'bg-white/10'
            }`}>
              {p2.avatar}
            </div>
            <p className="text-white font-bold text-sm">{p2.name}</p>
            {battle.userVote && (
              <p className="text-amber-300 text-lg font-extrabold mt-1">{battle.votes.player2} votes</p>
            )}
          </div>
        </div>

        {/* Question */}
        <div className={`w-full bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20 mb-6 text-center transition-all duration-500 ${revealed ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
          <p className="text-amber-300 text-xs uppercase tracking-widest font-semibold mb-3">The Question</p>
          <p className="text-white text-2xl font-extrabold leading-tight">⚡ {battle.question}</p>
        </div>

        {/* Vote buttons */}
        {!battle.userVote ? (
          <div className="flex gap-4 w-full mb-6">
            <button
              onClick={() => voteBattle(battle.player1Id)}
              className="flex-1 py-4 bg-gradient-to-br from-pink-500 to-purple-600 text-white font-bold rounded-2xl text-base hover:scale-[1.03] active:scale-[0.97] shadow-lg transition-all duration-200"
            >
              {p1.avatar} {p1.name.split(' ')[0]}
            </button>
            <button
              onClick={() => voteBattle(battle.player2Id)}
              className="flex-1 py-4 bg-gradient-to-br from-teal-500 to-cyan-600 text-white font-bold rounded-2xl text-base hover:scale-[1.03] active:scale-[0.97] shadow-lg transition-all duration-200"
            >
              {p2.avatar} {p2.name.split(' ')[0]}
            </button>
          </div>
        ) : (
          <div className="w-full mb-6">
            {/* Results bar */}
            <div className="bg-white/10 rounded-2xl p-5 border border-white/10">
              <div className="flex justify-between text-sm font-bold mb-2">
                <span className="text-pink-300">{p1.name.split(' ')[0]}</span>
                <span className="text-cyan-300">{p2.name.split(' ')[0]}</span>
              </div>
              <div className="flex h-6 rounded-full overflow-hidden">
                <div
                  className="bg-gradient-to-r from-pink-500 to-purple-500 transition-all duration-700"
                  style={{ width: `${p1Pct}%` }}
                />
                <div
                  className="bg-gradient-to-r from-teal-500 to-cyan-500 transition-all duration-700"
                  style={{ width: `${p2Pct}%` }}
                />
              </div>
              <div className="flex justify-between text-white font-bold mt-2">
                <span>{p1Pct}%</span>
                <span>{p2Pct}%</span>
              </div>

              {winnerParticipant && (
                <div className="mt-4 text-center">
                  <p className="text-yellow-400 font-extrabold text-lg">
                    🏆 {winnerParticipant.avatar} {winnerParticipant.name} wins this round!
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Progress dots */}
        <div className="flex gap-2 mb-6">
          {state.rapidFireBattles.map((_, i) => (
            <div
              key={i}
              className={`w-2 h-2 rounded-full transition-all duration-300 ${
                i === state.currentBattleIndex ? 'bg-amber-400 scale-125' : i < state.currentBattleIndex ? 'bg-orange-400' : 'bg-white/20'
              }`}
            />
          ))}
        </div>

        {/* Next button */}
        {battle.userVote && (
          <button
            onClick={nextBattle}
            className="px-10 py-4 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-white font-bold rounded-2xl text-lg shadow-xl transition-all duration-200 hover:scale-105 active:scale-95"
          >
            {isLast ? '🏆 See Final Results' : 'Next Battle ⚡'}
          </button>
        )}
      </div>
    </div>
  );
};

export default RapidFireGame;
