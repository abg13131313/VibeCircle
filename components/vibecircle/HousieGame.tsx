import React, { useState, useCallback } from 'react';
import { useAppContext, BOLLYWOOD_DIALOGUES } from '../../VibeCircleApp';

const PATTERNS = [
  { name: 'Early Five', emoji: '🐦', desc: 'First 5 numbers marked', points: 25 },
  { name: 'Top Line', emoji: '🥇', desc: 'Complete first row', points: 40 },
  { name: 'Middle Line', emoji: '🥈', desc: 'Complete second row', points: 40 },
  { name: 'Bottom Line', emoji: '🥉', desc: 'Complete third row', points: 40 },
  { name: 'Full House', emoji: '🏆', desc: 'All 15 numbers marked', points: 100 },
];

const CLASSIC_CALLS: Record<number, string> = {
  1: 'Number 1 — Kelly\'s Eye!',
  2: 'Number 2 — One Little Duck!',
  7: 'Lucky 7!',
  11: 'Legs Eleven!',
  21: 'Key of the Door!',
  22: 'Two Little Ducks!',
  88: 'Two Fat Ladies!',
  90: 'Top of the Shop — 90!',
};

function getAnnouncement(num: number, mode: 'classic' | 'bollywood'): string {
  if (mode === 'bollywood') {
    return BOLLYWOOD_DIALOGUES[num] || `Number ${num}!`;
  }
  return CLASSIC_CALLS[num] || `Number ${num}!`;
}

const HousieGame: React.FC = () => {
  const {
    state, navigate, callNumber, markNumber, claimPattern,
    getCurrentParticipant, getParticipantById,
  } = useAppContext();

  const [lastAnnouncement, setLastAnnouncement] = useState<string>('');
  const [showClaim, setShowClaim] = useState(false);
  const [claimResult, setClaimResult] = useState<{ pattern: string; success: boolean } | null>(null);
  const [callingNumber, setCallingNumber] = useState(false);
  const [view, setView] = useState<'ticket' | 'host'>('host');

  const currentParticipant = getCurrentParticipant();
  const myTicket = state.housieTickets.find(t => t.participantId === currentParticipant?.id);

  const handleCallNumber = useCallback(() => {
    if (callingNumber) return;
    setCallingNumber(true);
    const num = callNumber();
    if (num !== null) {
      const mode = state.event?.housieMode || 'classic';
      setLastAnnouncement(getAnnouncement(num, mode));
    }
    setTimeout(() => setCallingNumber(false), 1000);
  }, [callNumber, callingNumber, state.event?.housieMode]);

  const handleMarkNumber = (num: number) => {
    if (state.calledNumbers.includes(num)) {
      markNumber(num);
    }
  };

  const handleClaim = (pattern: string) => {
    const success = claimPattern(pattern);
    setClaimResult({ pattern, success });
    setTimeout(() => setClaimResult(null), 3000);
  };

  const remaining = 90 - state.calledNumbers.length;
  const isGameOver = remaining === 0 || state.housieWinners['Full House'];

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-teal-950 via-cyan-900 to-emerald-950 text-white">
      {/* Top Bar */}
      <div className="bg-black/20 px-6 py-4 border-b border-white/10">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div>
            <p className="text-teal-300 text-xs uppercase tracking-wider">
              {state.event?.housieMode === 'bollywood' ? '🎬 Bollywood' : '🎱 Classic'} Housie
            </p>
            <p className="text-white font-bold">{state.calledNumbers.length} called • {remaining} remaining</p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => setView(v => v === 'ticket' ? 'host' : 'ticket')}
              className="text-teal-300 text-sm hover:text-teal-200 bg-white/10 px-3 py-1 rounded-lg"
            >
              {view === 'ticket' ? '🎛️ Host View' : '🎫 My Ticket'}
            </button>
            <button onClick={() => navigate('host-dashboard')} className="text-teal-400 hover:text-teal-300 text-sm">
              ✕ Exit
            </button>
          </div>
        </div>
      </div>

      {/* Claim Result Toast */}
      {claimResult && (
        <div className={`fixed top-20 left-1/2 -translate-x-1/2 z-50 px-6 py-3 rounded-2xl shadow-xl font-bold text-center transition-all ${
          claimResult.success ? 'bg-green-500 text-white' : 'bg-red-500 text-white'
        }`}>
          {claimResult.success ? `🎉 ${claimResult.pattern} claimed!` : `❌ ${claimResult.pattern} not valid yet!`}
        </div>
      )}

      <div className="flex-1 flex flex-col max-w-4xl mx-auto w-full px-6 py-6 gap-6">

        {/* Last Called Number */}
        <div className="text-center">
          {state.lastCalledNumber ? (
            <div className="inline-flex flex-col items-center bg-white/10 rounded-3xl px-10 py-5 border border-teal-400/30 shadow-xl">
              <p className="text-teal-300 text-xs uppercase tracking-widest font-semibold mb-2">Last Number</p>
              <div className="text-7xl font-extrabold text-white">{state.lastCalledNumber}</div>
              <p className="text-teal-200 font-medium mt-2 text-sm">{lastAnnouncement}</p>
            </div>
          ) : (
            <div className="text-purple-300 text-sm">Hit "Call Number" to begin!</div>
          )}
        </div>

        {/* HOST VIEW */}
        {view === 'host' && (
          <>
            {/* Call Number Button */}
            <div className="text-center">
              <button
                onClick={handleCallNumber}
                disabled={callingNumber || isGameOver}
                className={`px-12 py-5 rounded-2xl font-extrabold text-xl shadow-xl transition-all duration-200 ${
                  callingNumber || isGameOver
                    ? 'bg-white/10 text-white/40 cursor-not-allowed'
                    : 'bg-gradient-to-r from-teal-400 to-cyan-500 hover:from-teal-300 hover:to-cyan-400 text-white hover:scale-[1.05] active:scale-[0.97] shadow-teal-500/40'
                }`}
              >
                {callingNumber ? '🎲 Calling...' : isGameOver ? '🏁 Game Over' : '🎲 Call Number'}
              </button>
            </div>

            {/* Called Numbers Grid */}
            {state.calledNumbers.length > 0 && (
              <div>
                <p className="text-teal-300 text-sm font-semibold mb-3 text-center">Called Numbers ({state.calledNumbers.length})</p>
                <div className="flex flex-wrap gap-2 justify-center">
                  {Array.from({ length: 90 }, (_, i) => i + 1).map(n => {
                    const called = state.calledNumbers.includes(n);
                    const isLast = n === state.lastCalledNumber;
                    return (
                      <div
                        key={n}
                        className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-300 ${
                          isLast ? 'bg-yellow-400 text-black scale-125 shadow-lg shadow-yellow-400/50' :
                          called ? 'bg-teal-500/60 text-white' :
                          'bg-white/5 text-white/30'
                        }`}
                      >
                        {n}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}

        {/* TICKET VIEW */}
        {view === 'ticket' && myTicket && (
          <div>
            <p className="text-center text-teal-300 text-sm mb-4 font-semibold">
              {currentParticipant?.avatar} {currentParticipant?.name}'s Ticket
            </p>
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-teal-400/20 overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr>
                    {['1-9', '10-19', '20-29', '30-39', '40-49', '50-59', '60-69', '70-79', '80-90'].map(h => (
                      <th key={h} className="text-teal-400 text-xs font-semibold py-2 px-1 text-center">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {myTicket.numbers.map((row, ri) => (
                    <tr key={ri}>
                      {row.map((num, ci) => {
                        const marked = num !== null && myTicket.markedNumbers.includes(num);
                        const called = num !== null && state.calledNumbers.includes(num);
                        const isLast = num === state.lastCalledNumber;
                        return (
                          <td key={ci} className="py-1 px-1">
                            {num !== null ? (
                              <button
                                onClick={() => handleMarkNumber(num)}
                                disabled={!called || marked}
                                className={`w-full aspect-square min-w-[2.5rem] rounded-xl flex items-center justify-center font-bold text-sm transition-all duration-200 ${
                                  marked ? 'bg-gradient-to-br from-green-400 to-emerald-500 text-white scale-95 shadow-lg shadow-green-500/30' :
                                  isLast ? 'bg-yellow-400 text-black animate-bounce' :
                                  called ? 'bg-teal-500/50 text-white cursor-pointer hover:bg-teal-400/70 hover:scale-105' :
                                  'bg-white/10 text-white/60'
                                }`}
                              >
                                {marked ? '✓' : num}
                              </button>
                            ) : (
                              <div className="w-full aspect-square min-w-[2.5rem] rounded-xl bg-white/5" />
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-center text-teal-300 text-xs mt-3">
              Marked: {myTicket.markedNumbers.length} / 15
            </p>
          </div>
        )}

        {/* Patterns & Claims */}
        <div>
          <h3 className="text-white font-bold mb-3 text-center">🎯 Claim a Pattern</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {PATTERNS.map(p => {
              const winner = state.housieWinners[p.name];
              const winnerPart = winner ? getParticipantById(winner) : null;
              return (
                <div
                  key={p.name}
                  className={`rounded-xl p-4 border text-center transition-all ${
                    winner ? 'bg-green-500/10 border-green-500/40' : 'bg-white/10 border-white/10'
                  }`}
                >
                  <div className="text-2xl mb-1">{p.emoji}</div>
                  <p className="text-white font-bold text-sm">{p.name}</p>
                  <p className="text-white/50 text-xs mb-3">{p.desc}</p>
                  {winner ? (
                    <p className="text-green-400 text-xs font-bold">
                      {winnerPart?.avatar} {winnerPart?.name}
                    </p>
                  ) : (
                    <button
                      onClick={() => handleClaim(p.name)}
                      className="w-full py-2 bg-gradient-to-r from-teal-500 to-cyan-600 text-white text-xs font-bold rounded-lg hover:scale-[1.03] active:scale-[0.97] transition-all"
                    >
                      Claim!
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Winners summary */}
        {Object.keys(state.housieWinners).length > 0 && (
          <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-2xl p-5">
            <h3 className="text-yellow-400 font-bold mb-3 text-center">🏆 Pattern Winners</h3>
            <div className="space-y-2">
              {PATTERNS.filter(p => state.housieWinners[p.name]).map(p => {
                const w = getParticipantById(state.housieWinners[p.name]);
                return (
                  <div key={p.name} className="flex items-center gap-3 bg-white/5 rounded-xl px-4 py-2">
                    <span>{p.emoji}</span>
                    <span className="flex-1 text-white text-sm font-medium">{p.name}</span>
                    <span className="text-yellow-400 font-bold text-sm">{w?.avatar} {w?.name}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Game over */}
        {isGameOver && (
          <div className="text-center">
            <div className="text-6xl mb-3">🎉</div>
            <h2 className="text-3xl font-extrabold mb-4">
              {state.housieWinners['Full House'] ? 'Full House!' : 'Game Complete!'}
            </h2>
            <button
              onClick={() => navigate('leaderboard')}
              className="px-10 py-4 bg-gradient-to-r from-yellow-400 to-amber-500 text-black font-extrabold rounded-2xl text-lg shadow-xl hover:scale-105 transition-all"
            >
              🏆 View Leaderboard
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default HousieGame;
