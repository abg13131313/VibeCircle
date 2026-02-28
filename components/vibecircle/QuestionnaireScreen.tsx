import React, { useState, useMemo } from 'react';
import { useAppContext, QuestionnaireResponse } from '../../VibeCircleApp';

const SELF_QUESTIONS = [
  { key: 'strength', question: 'Your biggest strength', placeholder: 'e.g. Making everyone laugh instantly' },
  { key: 'weakness', question: 'Your funniest weakness', placeholder: 'e.g. Cannot resist a sale alert' },
  { key: 'talent', question: 'Your hidden talent', placeholder: 'e.g. Sleeping anywhere, anytime' },
];

const ABOUT_OTHERS_QUESTIONS = [
  { key: 'word', question: 'One word that describes her', placeholder: 'e.g. Unstoppable' },
  { key: 'habit', question: 'Her most famous habit', placeholder: 'e.g. Always checking her phone' },
  { key: 'secret', question: 'Something she is secretly good at', placeholder: 'e.g. Convincing everyone she is right' },
];

const QuestionnaireScreen: React.FC = () => {
  const { state, submitQuestionnaire } = useAppContext();

  const currentParticipant = state.participants.find(p => p.id === state.currentParticipantId);

  // Randomly assign 3 other participants for Section B
  const assignedTargets = useMemo(() => {
    const others = state.participants.filter(p => p.id !== state.currentParticipantId);
    const shuffled = [...others].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, Math.min(3, shuffled.length));
  }, [state.participants, state.currentParticipantId]);

  const [selfAnswers, setSelfAnswers] = useState<Record<string, string>>({
    strength: '', weakness: '', talent: '',
  });

  const [othersAnswers, setOthersAnswers] = useState<Record<string, Record<string, string>>>(
    () => Object.fromEntries(assignedTargets.map(t => [t.id, { word: '', habit: '', secret: '' }]))
  );

  const [section, setSection] = useState<'self' | 'others' | number>(
    assignedTargets.length === 0 ? 'self' : 'self'
  );

  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = () => {
    const responses: Omit<QuestionnaireResponse, 'id'>[] = [];

    // Section A
    SELF_QUESTIONS.forEach(q => {
      responses.push({
        participantId: state.currentParticipantId!,
        targetParticipantId: null,
        question: q.question,
        answer: selfAnswers[q.key] || 'No answer',
      });
    });

    // Section B
    assignedTargets.forEach(target => {
      ABOUT_OTHERS_QUESTIONS.forEach(q => {
        responses.push({
          participantId: state.currentParticipantId!,
          targetParticipantId: target.id,
          question: q.question,
          answer: (othersAnswers[target.id]?.[q.key]) || 'No answer',
        });
      });
    });

    submitQuestionnaire(responses);
  };

  const totalSections = 1 + assignedTargets.length;
  const currentSectionIndex = section === 'self' ? 0 : typeof section === 'number' ? section + 1 : 0;
  const progress = ((currentSectionIndex) / totalSections) * 100;

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6 py-10">
      <div className="w-full max-w-lg">

        {/* Header */}
        <div className="text-center mb-6">
          <div className="text-5xl mb-3">{currentParticipant?.avatar || '📝'}</div>
          <h1 className="text-2xl font-extrabold text-white mb-1">Pre-Event Questionnaire</h1>
          <p className="text-purple-300 text-sm">Your answers fuel the games — be honest and funny!</p>
        </div>

        {/* Progress */}
        <div className="mb-6">
          <div className="flex justify-between text-xs text-purple-400 mb-2">
            <span>Section {currentSectionIndex + 1} of {totalSections}</span>
            <span>{Math.round(progress)}%</span>
          </div>
          <div className="h-2 bg-white/10 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-pink-500 to-purple-500 rounded-full transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Section A: About Yourself */}
        {section === 'self' && (
          <div className="bg-white/10 backdrop-blur-md rounded-3xl p-7 border border-white/10">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-pink-500 to-purple-600 flex items-center justify-center text-white font-bold">A</div>
              <div>
                <h2 className="text-white font-bold text-lg">About Yourself</h2>
                <p className="text-purple-300 text-xs">Be fun and honest!</p>
              </div>
            </div>
            <div className="space-y-5">
              {SELF_QUESTIONS.map(q => (
                <div key={q.key}>
                  <label className="block text-sm font-semibold text-purple-200 mb-2">{q.question}</label>
                  <textarea
                    value={selfAnswers[q.key]}
                    onChange={e => setSelfAnswers(s => ({ ...s, [q.key]: e.target.value }))}
                    placeholder={q.placeholder}
                    rows={2}
                    className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white placeholder-purple-400 focus:outline-none focus:ring-2 focus:ring-purple-400 text-sm resize-none transition-all"
                  />
                </div>
              ))}
            </div>
            <button
              onClick={() => {
                if (assignedTargets.length > 0) setSection(0);
                else handleSubmit();
              }}
              className="w-full mt-6 py-3 bg-gradient-to-r from-pink-500 to-purple-600 text-white font-bold rounded-2xl transition-all hover:scale-[1.02] active:scale-[0.98]"
            >
              {assignedTargets.length > 0 ? 'Next: About Others →' : '✅ Submit Answers'}
            </button>
          </div>
        )}

        {/* Section B: About Others */}
        {typeof section === 'number' && assignedTargets[section] && (
          <div className="bg-white/10 backdrop-blur-md rounded-3xl p-7 border border-white/10">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold">B</div>
              <div>
                <h2 className="text-white font-bold text-lg">About {assignedTargets[section].name}</h2>
                <p className="text-purple-300 text-xs">
                  <span className="text-2xl">{assignedTargets[section].avatar}</span> Be playful, not harsh!
                </p>
              </div>
            </div>
            <div className="space-y-5">
              {ABOUT_OTHERS_QUESTIONS.map(q => (
                <div key={q.key}>
                  <label className="block text-sm font-semibold text-purple-200 mb-2">{q.question}</label>
                  <textarea
                    value={othersAnswers[assignedTargets[section].id]?.[q.key] || ''}
                    onChange={e => setOthersAnswers(s => ({
                      ...s,
                      [assignedTargets[section].id]: {
                        ...s[assignedTargets[section].id],
                        [q.key]: e.target.value,
                      },
                    }))}
                    placeholder={q.placeholder}
                    rows={2}
                    className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white placeholder-purple-400 focus:outline-none focus:ring-2 focus:ring-purple-400 text-sm resize-none transition-all"
                  />
                </div>
              ))}
            </div>
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setSection(section === 0 ? 'self' : section - 1)}
                className="flex-1 py-3 bg-white/10 text-white font-bold rounded-2xl border border-white/20 hover:bg-white/20 transition-all"
              >
                ← Back
              </button>
              <button
                onClick={() => {
                  if (section + 1 < assignedTargets.length) {
                    setSection(section + 1);
                  } else {
                    handleSubmit();
                  }
                }}
                className="flex-2 flex-1 py-3 bg-gradient-to-r from-pink-500 to-purple-600 text-white font-bold rounded-2xl transition-all hover:scale-[1.02] active:scale-[0.98]"
              >
                {section + 1 < assignedTargets.length ? `Next →` : '✅ Submit!'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default QuestionnaireScreen;
