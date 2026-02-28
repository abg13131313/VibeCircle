import React, { useState } from 'react';
import { useAppContext } from '../../VibeCircleApp';

const AVATAR_OPTIONS = ['👸', '🦸‍♀️', '🧚', '🧜‍♀️', '🦋', '🌸', '💃', '🎭', '🌺', '⭐', '🦄', '🍀', '🎪', '🌻', '🎀', '🦩'];

const JoinEventScreen: React.FC = () => {
  const { state, joinEvent, navigate } = useAppContext();
  const [name, setName] = useState('');
  const [avatar, setAvatar] = useState('👸');
  const [eventId, setEventId] = useState(state.event?.id || '');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const e: Record<string, string> = {};
    if (!name.trim()) e.name = 'Please enter your name';
    if (!eventId.trim()) e.eventId = 'Please enter an event ID';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    joinEvent(eventId.trim().toUpperCase(), name.trim(), avatar);
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6 py-12">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <button
            onClick={() => navigate('landing')}
            className="text-purple-400 hover:text-purple-300 text-sm mb-4 flex items-center gap-1 mx-auto"
          >
            ← Back
          </button>
          <div className="text-5xl mb-3">🎟️</div>
          <h1 className="text-3xl font-extrabold text-white mb-2">Join the Party!</h1>
          <p className="text-purple-300">Enter your details to join the event</p>
        </div>

        <form onSubmit={handleJoin} className="bg-white/10 backdrop-blur-md rounded-3xl p-8 border border-white/10 space-y-6">

          {/* Event ID */}
          {!state.event && (
            <div>
              <label className="block text-sm font-semibold text-purple-200 mb-2">Event ID</label>
              <input
                type="text"
                value={eventId}
                onChange={e => setEventId(e.target.value.toUpperCase())}
                placeholder="e.g. ABC123XYZ"
                className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white placeholder-purple-400 focus:outline-none focus:ring-2 focus:ring-purple-400 uppercase font-mono tracking-widest text-center"
              />
              {errors.eventId && <p className="text-red-400 text-xs mt-1">{errors.eventId}</p>}
            </div>
          )}

          {state.event && (
            <div className="bg-purple-600/20 rounded-xl p-4 border border-purple-500/30 text-center">
              <p className="text-purple-300 text-xs mb-1">Joining event</p>
              <p className="text-white font-bold text-lg">{state.event.name}</p>
              <p className="text-purple-300 text-xs mt-1">Hosted by {state.event.hostName}</p>
            </div>
          )}

          {/* Name */}
          <div>
            <label className="block text-sm font-semibold text-purple-200 mb-2">Your Name</label>
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Enter your name"
              className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white placeholder-purple-400 focus:outline-none focus:ring-2 focus:ring-purple-400 transition-all"
            />
            {errors.name && <p className="text-red-400 text-xs mt-1">{errors.name}</p>}
          </div>

          {/* Avatar */}
          <div>
            <label className="block text-sm font-semibold text-purple-200 mb-3">
              Pick Your Avatar <span className="text-2xl ml-2">{avatar}</span>
            </label>
            <div className="grid grid-cols-8 gap-2">
              {AVATAR_OPTIONS.map(a => (
                <button
                  key={a}
                  type="button"
                  onClick={() => setAvatar(a)}
                  className={`text-2xl py-2 rounded-xl transition-all duration-200 ${
                    avatar === a
                      ? 'bg-purple-500/60 ring-2 ring-purple-400 scale-110'
                      : 'bg-white/5 hover:bg-white/15'
                  }`}
                >
                  {a}
                </button>
              ))}
            </div>
          </div>

          {/* Preview */}
          <div className="bg-white/5 rounded-xl p-4 flex items-center gap-4">
            <div className="text-4xl">{avatar}</div>
            <div>
              <p className="text-white font-bold">{name || 'Your name here'}</p>
              <p className="text-purple-300 text-sm">Participant</p>
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-4 bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-400 hover:to-purple-500 text-white font-bold rounded-2xl text-lg shadow-xl transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
          >
            🎉 Join Event
          </button>
        </form>
      </div>
    </div>
  );
};

export default JoinEventScreen;
