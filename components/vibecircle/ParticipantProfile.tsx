import React, { useState } from 'react';
import { useAppContext } from '../../VibeCircleApp';

const ParticipantProfile: React.FC = () => {
  const { state, navigate, getLeaderboard } = useAppContext();
  const [shareMsg, setShareMsg] = useState('');

  const participantId = state.viewingProfileId || state.currentParticipantId;
  const participant = state.participants.find(p => p.id === participantId);
  const achievements = state.achievements.filter(a => a.participantId === participantId);
  const leaderboard = getLeaderboard();
  const myEntry = leaderboard.find(e => e.participant.id === participantId);
  const rank = myEntry ? leaderboard.indexOf(myEntry) + 1 : null;

  const spotlightIntro = state.spotlightIntros.find(s => s.participantId === participantId);
  const personalityData = state.personalityData.find(d => d.participantId === participantId);

  const handleShare = (type: 'instagram' | 'whatsapp' | 'copy') => {
    const msg = `🎉 I earned "${achievements[0]?.title || 'a badge'}" at ${state.event?.name}! Play VibeCircle at your next event! #VibeCircle`;
    if (type === 'copy') {
      navigator.clipboard.writeText(msg).catch(() => {});
      setShareMsg('✅ Copied to clipboard!');
    } else if (type === 'whatsapp') {
      setShareMsg('📱 Opening WhatsApp...');
    } else {
      setShareMsg('📸 Opening Instagram...');
    }
    setTimeout(() => setShareMsg(''), 3000);
  };

  if (!participant) {
    return (
      <div className="min-h-screen flex items-center justify-center text-white">
        <div className="text-center">
          <p className="text-xl mb-4">Profile not found</p>
          <button onClick={() => navigate('leaderboard')} className="px-6 py-3 bg-purple-600 rounded-xl font-bold">
            Back
          </button>
        </div>
      </div>
    );
  }

  const totalPoints = myEntry?.points || 0;

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-purple-950 via-indigo-900 to-purple-900 text-white pb-10">
      {/* Header */}
      <div className="bg-black/20 px-6 py-5 border-b border-white/10">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <button
            onClick={() => navigate(state.isHost ? 'leaderboard' : 'leaderboard')}
            className="text-purple-400 hover:text-purple-300 text-sm"
          >
            ← Back
          </button>
          <p className="text-purple-300 text-sm font-medium">Profile</p>
          <div className="w-16" />
        </div>
      </div>

      <div className="flex-1 max-w-2xl mx-auto w-full px-6 py-8 space-y-6">

        {/* Profile Card */}
        <div className="bg-white/10 backdrop-blur-md rounded-3xl p-8 border border-white/10 text-center relative overflow-hidden">
          {/* Background decoration */}
          <div className="absolute inset-0 bg-gradient-to-br from-pink-500/10 to-purple-500/10 pointer-events-none" />

          <div className="relative">
            {/* Avatar with rank badge */}
            <div className="relative inline-block mb-4">
              <div className="w-28 h-28 rounded-full bg-gradient-to-br from-purple-500 to-pink-600 flex items-center justify-center text-6xl shadow-xl mx-auto">
                {participant.avatar}
              </div>
              {rank && rank <= 3 && (
                <div className="absolute -bottom-1 -right-1 text-2xl">
                  {rank === 1 ? '🥇' : rank === 2 ? '🥈' : '🥉'}
                </div>
              )}
              {participant.isHost && (
                <div className="absolute -top-1 -right-1 text-xl">👑</div>
              )}
            </div>

            <h1 className="text-3xl font-extrabold mb-1">{participant.name}</h1>
            <p className="text-purple-300 text-sm mb-2">{state.event?.name}</p>

            {rank && (
              <div className="inline-block bg-yellow-500/20 border border-yellow-500/40 rounded-full px-4 py-1 mb-4">
                <span className="text-yellow-400 font-bold text-sm">
                  {rank === 1 ? '🏆 Champion' : rank === 2 ? '🥈 Runner Up' : rank === 3 ? '🥉 3rd Place' : `#${rank}`}
                </span>
              </div>
            )}

            {/* Stats */}
            <div className="flex justify-center gap-8 mt-2">
              <div>
                <p className="text-3xl font-extrabold text-yellow-400">{totalPoints}</p>
                <p className="text-purple-300 text-xs">Total Points</p>
              </div>
              <div>
                <p className="text-3xl font-extrabold text-pink-400">{achievements.length}</p>
                <p className="text-purple-300 text-xs">Achievements</p>
              </div>
            </div>
          </div>
        </div>

        {/* Spotlight Info */}
        {spotlightIntro && (
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-5 border border-white/10">
            <p className="text-purple-300 text-xs uppercase tracking-wider font-semibold mb-3">🎤 Spotlight Intro</p>
            <p className="text-white italic text-base">"{spotlightIntro.introText}"</p>
            <div className="flex gap-4 mt-4 text-sm">
              <span className="text-yellow-300">😂 {spotlightIntro.reactions.funny}</span>
              <span className="text-red-400">🔥 {spotlightIntro.reactions.savage}</span>
              <span className="text-pink-400">❤️ {spotlightIntro.reactions.sweet}</span>
            </div>
          </div>
        )}

        {/* Personality */}
        {personalityData && (
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-5 border border-white/10">
            <p className="text-purple-300 text-xs uppercase tracking-wider font-semibold mb-4">🎭 Personality Snapshot</p>
            <div className="grid grid-cols-3 gap-3">
              <div className="bg-violet-600/30 rounded-xl p-3 text-center">
                <p className="text-xs text-violet-300 mb-1">Group Sees</p>
                <p className="text-white font-bold text-sm">{personalityData.groupImage}</p>
              </div>
              <div className="bg-pink-600/30 rounded-xl p-3 text-center">
                <p className="text-xs text-pink-300 mb-1">Self Image</p>
                <p className="text-white font-bold text-sm">{personalityData.selfImage}</p>
              </div>
              <div className="bg-amber-600/30 rounded-xl p-3 text-center">
                <p className="text-xs text-amber-300 mb-1">True Identity</p>
                <p className="text-white font-bold text-sm">{personalityData.trueIdentity}</p>
              </div>
            </div>
          </div>
        )}

        {/* Achievements */}
        <div>
          <p className="text-white font-bold mb-4 text-lg">🏅 Achievements ({achievements.length})</p>
          {achievements.length === 0 ? (
            <div className="bg-white/5 rounded-2xl p-6 text-center text-purple-400">
              <p>No achievements yet — play some games!</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {achievements.map(a => (
                <div
                  key={a.id}
                  className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/10 flex items-center gap-4"
                >
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-yellow-400 to-amber-500 flex items-center justify-center text-3xl shadow-lg flex-shrink-0">
                    {a.emoji}
                  </div>
                  <div className="flex-1">
                    <p className="text-white font-bold">{a.title}</p>
                    <p className="text-purple-300 text-sm">{a.description}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-yellow-400 font-extrabold">+{a.points}</p>
                    <p className="text-white/40 text-xs">pts</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Certificate / Share */}
        {achievements.length > 0 && (
          <div className="bg-gradient-to-br from-pink-600/20 to-purple-600/20 rounded-2xl p-6 border border-pink-500/20">
            <h3 className="text-white font-bold text-lg mb-2 text-center">📜 Share Your Certificate</h3>
            <div className="bg-black/20 rounded-xl p-5 mb-4 text-center">
              <div className="text-4xl mb-2">{participant.avatar}</div>
              <p className="text-white font-extrabold text-xl">{participant.name}</p>
              <p className="text-purple-300 text-sm mt-1">earned</p>
              <p className="text-yellow-400 font-bold text-lg mt-1">{achievements[0]?.title}</p>
              <p className="text-purple-300 text-sm mt-2">at {state.event?.name}</p>
              <p className="text-white/30 text-xs mt-3">VibeCircle</p>
            </div>

            {shareMsg && (
              <p className="text-center text-green-400 text-sm mb-3">{shareMsg}</p>
            )}

            <div className="flex gap-3">
              <button
                onClick={() => handleShare('whatsapp')}
                className="flex-1 py-3 bg-green-600 hover:bg-green-500 text-white font-bold rounded-xl text-sm transition-all hover:scale-[1.02] active:scale-[0.98]"
              >
                📱 WhatsApp
              </button>
              <button
                onClick={() => handleShare('instagram')}
                className="flex-1 py-3 bg-gradient-to-r from-pink-500 to-purple-600 text-white font-bold rounded-xl text-sm transition-all hover:scale-[1.02] active:scale-[0.98]"
              >
                📸 Story
              </button>
              <button
                onClick={() => handleShare('copy')}
                className="flex-1 py-3 bg-white/10 border border-white/20 text-white font-bold rounded-xl text-sm transition-all hover:bg-white/20"
              >
                📋 Copy
              </button>
            </div>
          </div>
        )}

        {/* Back button */}
        <button
          onClick={() => navigate('leaderboard')}
          className="w-full py-4 bg-white/10 border border-white/10 rounded-2xl font-bold text-white hover:bg-white/20 transition-all"
        >
          ← Back to Leaderboard
        </button>
      </div>
    </div>
  );
};

export default ParticipantProfile;
