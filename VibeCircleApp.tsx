import React, { createContext, useContext, useState, useCallback } from 'react';
import LandingScreen from './components/vibecircle/LandingScreen';
import EventCreationScreen from './components/vibecircle/EventCreationScreen';
import JoinEventScreen from './components/vibecircle/JoinEventScreen';
import QuestionnaireScreen from './components/vibecircle/QuestionnaireScreen';
import HostDashboard from './components/vibecircle/HostDashboard';
import SpotlightGame from './components/vibecircle/SpotlightGame';
import PersonalityReveal from './components/vibecircle/PersonalityReveal';
import RapidFireGame from './components/vibecircle/RapidFireGame';
import HousieGame from './components/vibecircle/HousieGame';
import LeaderboardScreen from './components/vibecircle/LeaderboardScreen';
import ParticipantProfile from './components/vibecircle/ParticipantProfile';

// ============= TYPES =============

export type ScreenType =
  | 'landing'
  | 'create-event'
  | 'host-waiting'
  | 'join-event'
  | 'questionnaire'
  | 'participant-waiting'
  | 'host-dashboard'
  | 'spotlight-game'
  | 'personality-reveal'
  | 'rapid-fire'
  | 'housie'
  | 'leaderboard'
  | 'profile';

export type HousieMode = 'classic' | 'bollywood';

export interface VCEvent {
  id: string;
  name: string;
  hostName: string;
  date: string;
  themeColor: string;
  housieMode: HousieMode;
  createdAt: Date;
}

export interface Participant {
  id: string;
  eventId: string;
  name: string;
  avatar: string;
  isHost: boolean;
  joinedAt: Date;
}

export interface QuestionnaireResponse {
  id: string;
  participantId: string;
  targetParticipantId: string | null;
  question: string;
  answer: string;
}

export interface Achievement {
  id: string;
  participantId: string;
  eventId: string;
  type: string;
  title: string;
  description: string;
  points: number;
  earnedAt: Date;
  emoji: string;
}

export interface HousieTicket {
  participantId: string;
  numbers: (number | null)[][];
  markedNumbers: number[];
}

export interface PersonalityData {
  participantId: string;
  groupImage: string;
  selfImage: string;
  trueIdentity: string;
  pollOptions: string[];
  pollVotes: Record<string, number>;
  userVote: string | null;
}

export interface SpotlightIntro {
  participantId: string;
  introText: string;
  reactions: { funny: number; savage: number; sweet: number };
  userReaction: string | null;
}

export interface RapidFireBattle {
  id: string;
  player1Id: string;
  player2Id: string;
  question: string;
  votes: { player1: number; player2: number };
  winnerId: string | null;
  userVote: string | null;
}

export interface AppState {
  screen: ScreenType;
  event: VCEvent | null;
  participants: Participant[];
  currentParticipantId: string | null;
  isHost: boolean;
  responses: QuestionnaireResponse[];
  achievements: Achievement[];
  housieTickets: HousieTicket[];
  calledNumbers: number[];
  spotlightIntros: SpotlightIntro[];
  currentSpotlightIndex: number;
  personalityData: PersonalityData[];
  currentPersonalityIndex: number;
  rapidFireBattles: RapidFireBattle[];
  currentBattleIndex: number;
  housieWinners: Record<string, string>;
  lastCalledNumber: number | null;
  viewingProfileId: string | null;
}

export interface AppContextType {
  state: AppState;
  navigate: (screen: ScreenType) => void;
  createEvent: (data: Omit<VCEvent, 'id' | 'createdAt'>) => string;
  joinEvent: (eventId: string, name: string, avatar: string) => void;
  addDemoParticipants: () => void;
  submitQuestionnaire: (responses: Omit<QuestionnaireResponse, 'id'>[]) => void;
  startSpotlight: () => void;
  nextSpotlight: () => void;
  reactToSpotlight: (reaction: 'funny' | 'savage' | 'sweet') => void;
  startPersonality: () => void;
  nextPersonality: () => void;
  votePoll: (option: string) => void;
  startRapidFire: () => void;
  nextBattle: () => void;
  voteBattle: (participantId: string) => void;
  startHousie: () => void;
  callNumber: () => number | null;
  markNumber: (number: number) => void;
  claimPattern: (pattern: string) => boolean;
  getCurrentParticipant: () => Participant | null;
  getParticipantById: (id: string) => Participant | null;
  getLeaderboard: () => Array<{ participant: Participant; points: number; achievements: Achievement[] }>;
  setViewingProfile: (participantId: string) => void;
}

// ============= CONSTANTS =============

const AVATARS = ['👸', '🦸‍♀️', '🧚', '🧜‍♀️', '🦋', '🌸', '💃', '🎭', '🌺', '⭐', '🦄', '🍀'];

const GROUP_IMAGES = [
  'Fashion Queen', 'Drama Queen', 'The Mom Friend', 'The Life of the Party',
  'The Secret Genius', 'The Snack Queen', 'The Planner', 'The Wildcard',
  'The Advice Giver', 'The Trendsetter',
];

const SELF_IMAGES = [
  'Simple Girl', 'Just Vibing', 'Introverted Queen', 'Low Maintenance Diva',
  'The Overthinking Type', 'Chill but Deadly', 'Main Character Energy',
  'Background Character', 'The Silent Observer',
];

const TRUE_IDENTITIES = [
  'Budget Destroyer', 'Professional Overthinker', 'Serial Online Shopper',
  'Certified Drama Addict', 'Snack Emergency Expert', 'Google Maps Dependent',
  'The Real Boss', 'Chaos Coordinator', 'Mood: Unpredictable',
];

const POLL_OPTIONS_POOL = [
  'Drama', 'Diplomat', 'Detective', 'Fashion Icon',
  'The Planner', 'The Wildcard', 'The Peacemaker', 'The Rebel',
  'The Dreamer', 'The Realist', 'The Hustler', 'The Vibe',
];

const RAPID_FIRE_QUESTIONS = [
  'Who takes longer to get ready?',
  'Who bargains harder at the market?',
  'Who would survive longest without WiFi?',
  'Who is most likely to start a group chat drama?',
  'Who would win in a dance battle?',
  'Who has the most dramatic reaction to spicy food?',
  'Who would accidentally start a rumour?',
  'Who has the most unread messages right now?',
  'Who is most likely to start a diet on Monday?',
  'Who never actually follows through on that diet?',
  'Who would spend more at a sale?',
  'Who cries first at a sad movie?',
  'Who gives the best advice?',
  'Who is secretly the most competitive?',
  'Who would forget the event date?',
];

const SPOTLIGHT_TEMPLATES = [
  'Known for {trait}, please welcome the unstoppable {name}!',
  'She who {habit} — give it up for the fabulous {name}!',
  'Part-time human, full-time legend — presenting {name}!',
  'The one and only reason {thing} exists — please welcome {name}!',
  'If {adjective} had a face, it would definitely be {name}!',
  'Running on {fuel} and good vibes — here comes {name}!',
  'She needs no introduction but she is getting one anyway — {name}!',
];

const SPOTLIGHT_TRAITS = [
  'finding sales even when there are none',
  'having the most dramatic reactions',
  'turning every situation into a party',
  'knowing everyone\'s business before they do',
  'arriving fashionably late every single time',
  'starting group chats that outlive civilisations',
  'being the unofficial event photographer',
  'giving unsolicited but always accurate advice',
];

const BOLLYWOOD_DIALOGUES: Record<number, string> = {
  1: 'Ek villain! 🎬',
  2: 'Do anjaane! ✨',
  3: 'Tere naam! 💫',
  4: 'Char sau bees! 😎',
  5: 'Paanch! 🖐️',
  6: 'Chhe! 6️⃣',
  7: 'Saat samundar paar! 🌊',
  8: 'Aath! 8️⃣',
  9: 'Nau lakh! 💰',
  10: 'Dus ka dum! 💪',
  11: 'Picture abhi baaki hai mere dost! 🎭',
  13: 'Tera number aayega! ⏰',
  16: 'Solah! 🌟',
  21: 'Main hoon na! 💪',
  22: 'Baarah nahi, baais! 2️⃣2️⃣',
  25: 'Paanch aur bees — silver jubilee! 🥈',
  26: 'Chabbis! Republic Day! 🇮🇳',
  50: 'Pakka paas! Half century! 🏏',
  51: 'Ikyawan! 5️⃣1️⃣',
  69: 'Naya zamana! 🚀',
  70: 'Saat-das! 7️⃣0️⃣',
  80: 'Assi! 8️⃣0️⃣',
  90: 'Navve — Full House is near! 🏆',
};

const DEMO_NAMES = [
  { name: 'Priya Sharma', avatar: '👸' },
  { name: 'Neha Gupta', avatar: '💃' },
  { name: 'Ritu Verma', avatar: '🌸' },
  { name: 'Anjali Singh', avatar: '🦋' },
  { name: 'Kavya Patel', avatar: '🌺' },
];

const ACHIEVEMENT_DEFS: Record<string, { title: string; emoji: string; points: number; description: string }> = {
  'spotlight-star': { title: 'Spotlight Star ⭐', emoji: '⭐', points: 50, description: 'Won the spotlight round!' },
  'spotlight-participant': { title: 'Spotlight Participant', emoji: '🎭', points: 10, description: 'Participated in spotlight!' },
  'mystery-queen': { title: 'Mystery Queen 🎭', emoji: '🎭', points: 40, description: 'Revealed as the Mystery Queen!' },
  'social-butterfly': { title: 'Social Butterfly 🦋', emoji: '🦋', points: 35, description: 'The group\'s social butterfly!' },
  'fashion-icon': { title: 'Fashion Icon 👗', emoji: '👗', points: 35, description: 'Voted the Fashion Icon!' },
  'silent-strategist': { title: 'Silent Strategist 🧠', emoji: '🧠', points: 35, description: 'The silent but deadly strategist!' },
  'rapid-fire-champ': { title: 'Rapid Fire Champ 🔥', emoji: '🔥', points: 30, description: 'Dominated the rapid fire battles!' },
  'rapid-fire-participant': { title: 'Rapid Fire Participant', emoji: '⚡', points: 10, description: 'Battled in rapid fire!' },
  'housie-champion': { title: 'Housie Champion 🏆', emoji: '🏆', points: 100, description: 'Won Full House!' },
  'housie-early-five': { title: 'Early Bird! 🐦', emoji: '🐦', points: 25, description: 'First to get Early Five!' },
  'housie-top-line': { title: 'Top Line Winner 🥇', emoji: '🥇', points: 40, description: 'Won the Top Line!' },
  'housie-middle-line': { title: 'Middle Line Winner 🥈', emoji: '🥈', points: 40, description: 'Won the Middle Line!' },
  'housie-bottom-line': { title: 'Bottom Line Winner 🥉', emoji: '🥉', points: 40, description: 'Won the Bottom Line!' },
};

// ============= UTILITY FUNCTIONS =============

function generateId(): string {
  return Math.random().toString(36).substr(2, 9).toUpperCase();
}

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function shuffleArray<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function generateHousieTicket(): (number | null)[][] {
  const ticket: (number | null)[][] = [Array(9).fill(null), Array(9).fill(null), Array(9).fill(null)];
  const ranges = [[1, 9], [10, 19], [20, 29], [30, 39], [40, 49], [50, 59], [60, 69], [70, 79], [80, 90]];

  for (let attempt = 0; attempt < 200; attempt++) {
    for (let r = 0; r < 3; r++) ticket[r].fill(null);
    const rowCounts = [0, 0, 0];
    let isValid = true;

    for (let col = 0; col < 9; col++) {
      const [min, max] = ranges[col];
      const nums: number[] = [];
      for (let n = min; n <= max; n++) nums.push(n);

      const remaining = 9 - col;
      const needed = 15 - rowCounts.reduce((a, b) => a + b, 0);
      const minCount = Math.max(1, needed - (remaining - 1) * 2);
      const maxCount = Math.min(2, needed - (remaining - 1));

      if (minCount > maxCount || maxCount < 1) { isValid = false; break; }

      const count = minCount === maxCount ? minCount : Math.random() < 0.5 ? minCount : maxCount;
      const available = [0, 1, 2].filter(r => rowCounts[r] < 5);

      if (available.length < count) { isValid = false; break; }

      const rows = shuffleArray(available).slice(0, count).sort((a, b) => a - b);
      const picked = shuffleArray(nums).slice(0, count).sort((a, b) => a - b);

      rows.forEach((r, i) => {
        ticket[r][col] = picked[i];
        rowCounts[r]++;
      });
    }

    if (isValid && rowCounts.every(c => c === 5)) return ticket;
  }

  // Validated fallback
  return [
    [3, 15, null, 33, null, 53, null, 72, null],
    [8, null, 24, null, 42, null, null, 78, 85],
    [null, 19, 27, null, 48, 56, 62, null, null],
  ];
}

function generateSpotlightIntro(name: string): string {
  const template = pickRandom(SPOTLIGHT_TEMPLATES);
  const trait = pickRandom(SPOTLIGHT_TRAITS);
  return template
    .replace('{name}', name)
    .replace('{trait}', trait)
    .replace('{habit}', trait)
    .replace('{thing}', 'fun')
    .replace('{adjective}', 'amazing')
    .replace('{fuel}', 'chai and chaos');
}

function generatePersonalityData(participantId: string): PersonalityData {
  const opts = shuffleArray(POLL_OPTIONS_POOL).slice(0, 4);
  return {
    participantId,
    groupImage: pickRandom(GROUP_IMAGES),
    selfImage: pickRandom(SELF_IMAGES),
    trueIdentity: pickRandom(TRUE_IDENTITIES),
    pollOptions: opts,
    pollVotes: {},
    userVote: null,
  };
}

function createAchievement(participantId: string, eventId: string, type: string): Achievement {
  const def = ACHIEVEMENT_DEFS[type] || { title: type, emoji: '🏅', points: 10, description: type };
  return {
    id: generateId(),
    participantId,
    eventId,
    type,
    title: def.title,
    description: def.description,
    points: def.points,
    earnedAt: new Date(),
    emoji: def.emoji,
  };
}

function generateDemoResponses(participantId: string, targetIds: string[], eventId: string): Omit<QuestionnaireResponse, 'id'>[] {
  const selfAnswers = [
    'Being absolutely fabulous at everything',
    'Takes 3 hours to reply but responds instantly when there is gossip',
    'Can predict drama before it happens',
  ];
  const targetQuestions = ['One word that describes her', 'Her famous habit', 'Something she is secretly good at'];
  const targetAnswers = [
    ['Chaotic', 'Forgetting what she said 5 minutes ago', 'Winning arguments she started'],
    ['Iconic', 'Being late but arriving in style', 'Knowing everyone\'s secrets'],
    ['Unstoppable', 'Starting new projects and abandoning them', 'Making everyone laugh'],
  ];
  const responses: Omit<QuestionnaireResponse, 'id'>[] = [
    { participantId, targetParticipantId: null, question: 'Your biggest strength', answer: selfAnswers[0] },
    { participantId, targetParticipantId: null, question: 'Your funniest weakness', answer: selfAnswers[1] },
    { participantId, targetParticipantId: null, question: 'Your hidden talent', answer: selfAnswers[2] },
  ];
  targetIds.slice(0, 3).forEach((targetId, ti) => {
    targetQuestions.forEach((q, qi) => {
      responses.push({
        participantId,
        targetParticipantId: targetId,
        question: q,
        answer: (targetAnswers[qi] || [])[ti % 3] || 'Absolutely legendary',
      });
    });
  });
  return responses;
}

// ============= CONTEXT =============

const AppContext = createContext<AppContextType | null>(null);

export function useAppContext(): AppContextType {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppContext must be used within VibeCircleApp');
  return ctx;
}

// ============= MAIN APP =============

const initialState: AppState = {
  screen: 'landing',
  event: null,
  participants: [],
  currentParticipantId: null,
  isHost: false,
  responses: [],
  achievements: [],
  housieTickets: [],
  calledNumbers: [],
  spotlightIntros: [],
  currentSpotlightIndex: 0,
  personalityData: [],
  currentPersonalityIndex: 0,
  rapidFireBattles: [],
  currentBattleIndex: 0,
  housieWinners: {},
  lastCalledNumber: null,
  viewingProfileId: null,
};

const VibeCircleApp: React.FC = () => {
  const [state, setState] = useState<AppState>(initialState);

  const navigate = useCallback((screen: ScreenType) => {
    setState(s => ({ ...s, screen }));
  }, []);

  const createEvent = useCallback((data: Omit<VCEvent, 'id' | 'createdAt'>): string => {
    const id = generateId();
    const event: VCEvent = { ...data, id, createdAt: new Date() };
    const hostParticipant: Participant = {
      id: generateId(),
      eventId: id,
      name: data.hostName,
      avatar: '👑',
      isHost: true,
      joinedAt: new Date(),
    };
    setState(s => ({
      ...s,
      event,
      participants: [hostParticipant],
      currentParticipantId: hostParticipant.id,
      isHost: true,
      screen: 'host-waiting',
    }));
    return id;
  }, []);

  const joinEvent = useCallback((eventId: string, name: string, avatar: string) => {
    const participant: Participant = {
      id: generateId(),
      eventId,
      name,
      avatar,
      isHost: false,
      joinedAt: new Date(),
    };
    setState(s => ({
      ...s,
      participants: [...s.participants, participant],
      currentParticipantId: participant.id,
      isHost: false,
      screen: 'questionnaire',
    }));
  }, []);

  const addDemoParticipants = useCallback(() => {
    setState(s => {
      if (!s.event) return s;
      const existing = new Set(s.participants.map(p => p.name));
      const toAdd = DEMO_NAMES.filter(d => !existing.has(d.name));
      const newParticipants: Participant[] = toAdd.map(d => ({
        id: generateId(),
        eventId: s.event!.id,
        name: d.name,
        avatar: d.avatar,
        isHost: false,
        joinedAt: new Date(),
      }));
      const allParticipants = [...s.participants, ...newParticipants];
      // Auto-generate demo responses for new participants
      const allIds = allParticipants.map(p => p.id);
      const newResponses: QuestionnaireResponse[] = [];
      newParticipants.forEach(p => {
        const targetIds = allIds.filter(id => id !== p.id);
        const resps = generateDemoResponses(p.id, targetIds, s.event!.id);
        resps.forEach(r => newResponses.push({ ...r, id: generateId() }));
      });
      return { ...s, participants: allParticipants, responses: [...s.responses, ...newResponses] };
    });
  }, []);

  const submitQuestionnaire = useCallback((responses: Omit<QuestionnaireResponse, 'id'>[]) => {
    const full: QuestionnaireResponse[] = responses.map(r => ({ ...r, id: generateId() }));
    setState(s => ({ ...s, responses: [...s.responses, ...full], screen: 'participant-waiting' }));
  }, []);

  const startSpotlight = useCallback(() => {
    setState(s => {
      const intros: SpotlightIntro[] = s.participants.map(p => ({
        participantId: p.id,
        introText: generateSpotlightIntro(p.name),
        reactions: { funny: Math.floor(Math.random() * 5), savage: Math.floor(Math.random() * 4), sweet: Math.floor(Math.random() * 6) },
        userReaction: null,
      }));
      return { ...s, spotlightIntros: intros, currentSpotlightIndex: 0, screen: 'spotlight-game' };
    });
  }, []);

  const nextSpotlight = useCallback(() => {
    setState(s => {
      const next = s.currentSpotlightIndex + 1;
      if (next >= s.spotlightIntros.length) {
        // Award achievements
        const reactions = s.spotlightIntros.map(si => ({
          id: si.participantId,
          total: si.reactions.funny + si.reactions.savage + si.reactions.sweet,
        }));
        const winner = reactions.reduce((a, b) => a.total > b.total ? a : b);
        const eventId = s.event?.id || '';
        const newAchievements: Achievement[] = [
          createAchievement(winner.id, eventId, 'spotlight-star'),
          ...s.participants
            .filter(p => p.id !== winner.id)
            .map(p => createAchievement(p.id, eventId, 'spotlight-participant')),
        ];
        return {
          ...s,
          achievements: [...s.achievements, ...newAchievements],
          screen: 'host-dashboard',
        };
      }
      return { ...s, currentSpotlightIndex: next };
    });
  }, []);

  const reactToSpotlight = useCallback((reaction: 'funny' | 'savage' | 'sweet') => {
    setState(s => {
      const idx = s.currentSpotlightIndex;
      const intros = s.spotlightIntros.map((si, i) => {
        if (i !== idx || si.userReaction) return si;
        return {
          ...si,
          reactions: { ...si.reactions, [reaction]: si.reactions[reaction] + 1 },
          userReaction: reaction,
        };
      });
      return { ...s, spotlightIntros: intros };
    });
  }, []);

  const startPersonality = useCallback(() => {
    setState(s => {
      const data = s.participants.map(p => generatePersonalityData(p.id));
      return { ...s, personalityData: data, currentPersonalityIndex: 0, screen: 'personality-reveal' };
    });
  }, []);

  const nextPersonality = useCallback(() => {
    setState(s => {
      const next = s.currentPersonalityIndex + 1;
      if (next >= s.personalityData.length) {
        // Award personality achievements based on poll
        const eventId = s.event?.id || '';
        const personalityTypes: Record<string, string> = {
          'Drama': 'mystery-queen', 'Diplomat': 'silent-strategist',
          'Fashion Icon': 'fashion-icon', default: 'social-butterfly',
        };
        const newAchievements: Achievement[] = s.participants.map(p => {
          const pd = s.personalityData.find(d => d.participantId === p.id);
          const topVote = pd ? Object.entries(pd.pollVotes).sort((a, b) => b[1] - a[1])[0]?.[0] : null;
          const type = personalityTypes[topVote || ''] || 'social-butterfly';
          return createAchievement(p.id, eventId, type);
        });
        return { ...s, achievements: [...s.achievements, ...newAchievements], screen: 'host-dashboard' };
      }
      return { ...s, currentPersonalityIndex: next };
    });
  }, []);

  const votePoll = useCallback((option: string) => {
    setState(s => {
      const idx = s.currentPersonalityIndex;
      const data = s.personalityData.map((pd, i) => {
        if (i !== idx || pd.userVote) return pd;
        return {
          ...pd,
          pollVotes: { ...pd.pollVotes, [option]: (pd.pollVotes[option] || 0) + 1 },
          userVote: option,
        };
      });
      return { ...s, personalityData: data };
    });
  }, []);

  const startRapidFire = useCallback(() => {
    setState(s => {
      const shuffled = shuffleArray(s.participants);
      const battles: RapidFireBattle[] = [];
      for (let i = 0; i + 1 < shuffled.length; i += 2) {
        battles.push({
          id: generateId(),
          player1Id: shuffled[i].id,
          player2Id: shuffled[i + 1].id,
          question: pickRandom(RAPID_FIRE_QUESTIONS),
          votes: { player1: Math.floor(Math.random() * 5), player2: Math.floor(Math.random() * 5) },
          winnerId: null,
          userVote: null,
        });
      }
      return { ...s, rapidFireBattles: battles, currentBattleIndex: 0, screen: 'rapid-fire' };
    });
  }, []);

  const nextBattle = useCallback(() => {
    setState(s => {
      const next = s.currentBattleIndex + 1;
      if (next >= s.rapidFireBattles.length) {
        // Tally wins and award achievements
        const winCounts: Record<string, number> = {};
        s.rapidFireBattles.forEach(b => {
          if (b.winnerId) winCounts[b.winnerId] = (winCounts[b.winnerId] || 0) + 1;
        });
        const topWinner = Object.entries(winCounts).sort((a, b) => b[1] - a[1])[0];
        const eventId = s.event?.id || '';
        const newAchievements: Achievement[] = [];
        if (topWinner) newAchievements.push(createAchievement(topWinner[0], eventId, 'rapid-fire-champ'));
        s.participants.forEach(p => {
          if (p.id !== topWinner?.[0]) {
            newAchievements.push(createAchievement(p.id, eventId, 'rapid-fire-participant'));
          }
        });
        return { ...s, achievements: [...s.achievements, ...newAchievements], screen: 'host-dashboard' };
      }
      return { ...s, currentBattleIndex: next };
    });
  }, []);

  const voteBattle = useCallback((participantId: string) => {
    setState(s => {
      const idx = s.currentBattleIndex;
      const battles = s.rapidFireBattles.map((b, i) => {
        if (i !== idx || b.userVote) return b;
        const side = participantId === b.player1Id ? 'player1' : 'player2';
        const newVotes = { ...b.votes, [side]: b.votes[side] + 1 };
        const winner = newVotes.player1 > newVotes.player2 ? b.player1Id : b.player2Id;
        return { ...b, votes: newVotes, userVote: participantId, winnerId: winner };
      });
      return { ...s, rapidFireBattles: battles };
    });
  }, []);

  const startHousie = useCallback(() => {
    setState(s => {
      const tickets: HousieTicket[] = s.participants.map(p => ({
        participantId: p.id,
        numbers: generateHousieTicket(),
        markedNumbers: [],
      }));
      return { ...s, housieTickets: tickets, calledNumbers: [], lastCalledNumber: null, housieWinners: {}, screen: 'housie' };
    });
  }, []);

  const callNumber = useCallback((): number | null => {
    let called: number | null = null;
    setState(s => {
      const all = Array.from({ length: 90 }, (_, i) => i + 1);
      const remaining = all.filter(n => !s.calledNumbers.includes(n));
      if (remaining.length === 0) return s;
      const num = pickRandom(remaining);
      called = num;
      return { ...s, calledNumbers: [...s.calledNumbers, num], lastCalledNumber: num };
    });
    return called;
  }, []);

  const markNumber = useCallback((number: number) => {
    setState(s => {
      const currentId = s.currentParticipantId;
      const tickets = s.housieTickets.map(t => {
        if (t.participantId !== currentId) return t;
        if (t.markedNumbers.includes(number)) return t;
        // Only mark if the number is on the ticket and has been called
        const isOnTicket = t.numbers.some(row => row.includes(number));
        if (!isOnTicket || !s.calledNumbers.includes(number)) return t;
        return { ...t, markedNumbers: [...t.markedNumbers, number] };
      });
      return { ...s, housieTickets: tickets };
    });
  }, []);

  const claimPattern = useCallback((pattern: string): boolean => {
    let success = false;
    setState(s => {
      if (s.housieWinners[pattern]) return s; // already claimed
      const ticket = s.housieTickets.find(t => t.participantId === s.currentParticipantId);
      if (!ticket) return s;

      const marked = new Set(ticket.markedNumbers);
      const row = (r: number) => ticket.numbers[r].filter(Boolean) as number[];
      let valid = false;

      if (pattern === 'Early Five' && marked.size >= 5) valid = true;
      if (pattern === 'Top Line' && row(0).every(n => marked.has(n))) valid = true;
      if (pattern === 'Middle Line' && row(1).every(n => marked.has(n))) valid = true;
      if (pattern === 'Bottom Line' && row(2).every(n => marked.has(n))) valid = true;
      if (pattern === 'Full House') {
        const all = ticket.numbers.flat().filter(Boolean) as number[];
        valid = all.every(n => marked.has(n));
      }

      if (!valid) return s;
      success = true;
      const achievementMap: Record<string, string> = {
        'Early Five': 'housie-early-five',
        'Top Line': 'housie-top-line',
        'Middle Line': 'housie-middle-line',
        'Bottom Line': 'housie-bottom-line',
        'Full House': 'housie-champion',
      };
      const achType = achievementMap[pattern];
      const newAchievement = achType ? createAchievement(s.currentParticipantId!, s.event?.id || '', achType) : null;
      return {
        ...s,
        housieWinners: { ...s.housieWinners, [pattern]: s.currentParticipantId! },
        achievements: newAchievement ? [...s.achievements, newAchievement] : s.achievements,
      };
    });
    return success;
  }, []);

  const getCurrentParticipant = useCallback((): Participant | null => {
    return state.participants.find(p => p.id === state.currentParticipantId) || null;
  }, [state.participants, state.currentParticipantId]);

  const getParticipantById = useCallback((id: string): Participant | null => {
    return state.participants.find(p => p.id === id) || null;
  }, [state.participants]);

  const getLeaderboard = useCallback(() => {
    return state.participants.map(p => {
      const ach = state.achievements.filter(a => a.participantId === p.id);
      return { participant: p, points: ach.reduce((sum, a) => sum + a.points, 0), achievements: ach };
    }).sort((a, b) => b.points - a.points);
  }, [state.participants, state.achievements]);

  const setViewingProfile = useCallback((participantId: string) => {
    setState(s => ({ ...s, viewingProfileId: participantId, screen: 'profile' }));
  }, []);

  const ctx: AppContextType = {
    state,
    navigate,
    createEvent,
    joinEvent,
    addDemoParticipants,
    submitQuestionnaire,
    startSpotlight,
    nextSpotlight,
    reactToSpotlight,
    startPersonality,
    nextPersonality,
    votePoll,
    startRapidFire,
    nextBattle,
    voteBattle,
    startHousie,
    callNumber,
    markNumber,
    claimPattern,
    getCurrentParticipant,
    getParticipantById,
    getLeaderboard,
    setViewingProfile,
  };

  const renderScreen = () => {
    switch (state.screen) {
      case 'landing': return <LandingScreen />;
      case 'create-event': return <EventCreationScreen />;
      case 'host-waiting': return <HostDashboard isWaiting />;
      case 'join-event': return <JoinEventScreen />;
      case 'questionnaire': return <QuestionnaireScreen />;
      case 'participant-waiting': return <ParticipantWaitingRoom />;
      case 'host-dashboard': return <HostDashboard />;
      case 'spotlight-game': return <SpotlightGame />;
      case 'personality-reveal': return <PersonalityReveal />;
      case 'rapid-fire': return <RapidFireGame />;
      case 'housie': return <HousieGame />;
      case 'leaderboard': return <LeaderboardScreen />;
      case 'profile': return <ParticipantProfile />;
      default: return <LandingScreen />;
    }
  };

  return (
    <AppContext.Provider value={ctx}>
      <div className="min-h-screen bg-gradient-to-br from-purple-950 via-indigo-900 to-purple-900 font-sans">
        {renderScreen()}
      </div>
    </AppContext.Provider>
  );
};

// Participant waiting room (inline, simple component)
function ParticipantWaitingRoom() {
  const { state, navigate } = useAppContext();
  const current = state.participants.find(p => p.id === state.currentParticipantId);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 text-white text-center">
      <div className="text-7xl mb-6 animate-bounce">{current?.avatar || '🎉'}</div>
      <h1 className="text-3xl font-bold mb-2">You're all set, {current?.name}!</h1>
      <p className="text-purple-200 text-lg mb-8">Waiting for the host to start the event...</p>
      <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 max-w-sm w-full">
        <p className="text-sm text-purple-200 mb-4">Event</p>
        <p className="text-xl font-bold">{state.event?.name}</p>
        <p className="text-purple-300 mt-2">{state.participants.length} participants joined</p>
      </div>
      <div className="mt-8 flex gap-3">
        <div className="w-3 h-3 rounded-full bg-purple-400 animate-bounce" style={{ animationDelay: '0s' }} />
        <div className="w-3 h-3 rounded-full bg-pink-400 animate-bounce" style={{ animationDelay: '0.2s' }} />
        <div className="w-3 h-3 rounded-full bg-purple-400 animate-bounce" style={{ animationDelay: '0.4s' }} />
      </div>
      {/* Demo shortcut */}
      <button
        onClick={() => navigate('host-dashboard')}
        className="mt-10 text-purple-400 text-sm underline underline-offset-2"
      >
        (Demo: Switch to Host View)
      </button>
    </div>
  );
}

export { BOLLYWOOD_DIALOGUES };
export default VibeCircleApp;
