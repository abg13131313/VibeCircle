
import React, { useState, useCallback, useEffect, useRef } from 'react';
import { BrowserRouter, Routes, Route, useNavigate, useParams, useLocation, Navigate } from 'react-router-dom';
import { UserInput, AgentProgress, AgentID, SharedState, ProductSnapshot } from './types';
import InputForm from './components/InputForm';
import ProgressTracker from './components/ProgressTracker';
import StrategyDisplay from './components/StrategyDisplay';
import {
  runAgent,
  compileFinalPlan,
  sleep,
  runContentQualityGate,
  generateCinematicBriefs,
  runPsychologicalArchitecture,
  applyCP1CorrectionsToState,
  analyzeStarredPosts,
  updateFeedbackMemory,
  cancelToken,
} from './services/geminiService';
import { exportToPDF, getPhaseFilename, exportPhasePDF, exportFullStrategyPDF } from './utils/pdfExport';
import { DailyContentProgress } from './components/DailyContentProgress';
import { saveStrategyToLocal } from './utils/localStorage';
import Content360Dashboard from './components/Content360Dashboard';
import MasterContentCalendar from './components/MasterContentCalendar';
import { PhaseReports } from './components/PhaseReports';
import { testConnection, supabase } from './src/config/supabase';
import { BrandSelection } from './src/components/BrandSelection';
import BrandDashboard from './src/components/BrandDashboard';
import { CampaignDashboard } from './components/CampaignDashboard';
import { authDb } from './src/services/authDatabase';
import { scrapeWebsite, formatScrapedDataForAI } from './services/websiteScraperService';
import DOMPurify from 'dompurify';
import PhaseCheckpoint from './components/PhaseCheckpoint';
import {
  CheckpointResearchValidation,
  CheckpointPositioningApproval,
  CheckpointMessageApproval,
  CheckpointContentBatchReview,
  CheckpointVisualDirection,
} from './components/HumanCheckpoints';
import type {
  ResearchValidationFeedback,
  PositioningApprovalFeedback,
  MessageApprovalFeedback,
  ContentBatchReviewFeedback,
  CheckpointFeedbackCollection,
} from './types';
import CreateBrandModal from './components/CreateBrandModal';
import PhaseNavigator from './components/PhaseNavigator';
import BrandToneSelector from './components/BrandToneSelector';
import { WebsiteScrapingResults } from './components/WebsiteScrapingResults';
import { LandingPage } from './components/LandingPage';
import { useAuth } from './src/hooks/useAuth';
import { AGENT_KEY_MAP, PHASE_1_AGENT_IDS, PHASE_2_AGENT_IDS, PHASE_3_AGENT_IDS, logger } from './shared/constants';

// New Marketing Command Center Components
import ContentEditor from './components/ContentEditor';
import AnalyticsDashboard from './components/AnalyticsDashboard';
import SEOTools from './components/SEOTools';
import BudgetManager from './components/BudgetManager';
import LeadsCRM from './components/LeadsCRM';
import CompetitorMonitor from './components/CompetitorMonitor';
import SchedulingQueue from './components/SchedulingQueue';
import CommunityHub from './components/CommunityHub';
import WeeklyReview from './components/WeeklyReview';
import ToastNotification, { showToast } from './components/ToastNotification';
import VisualMarketingGenerator from './components/VisualMarketingGenerator';

const INITIAL_AGENTS: AgentProgress[] = [
  { id: AgentID.ORCHESTRATOR, name: 'Orchestrator', phase: 0, status: 'idle' },
  { id: AgentID.MARKET_INTEL, name: 'Market Intelligence', phase: 1, status: 'idle' },
  { id: AgentID.COMPETITOR_ANALYSIS, name: 'Competitor Analysis', phase: 1, status: 'idle' },
  { id: AgentID.AUDIENCE_DISCOVERY, name: 'Audience Discovery', phase: 1, status: 'idle' },
  { id: AgentID.CHANNEL_INTEL, name: 'Channel Intelligence', phase: 1, status: 'idle' },
  { id: AgentID.TREND_DETECTION, name: 'Trend Detection', phase: 1, status: 'idle' },
  { id: AgentID.VOICE_OF_CUSTOMER, name: 'Voice of Customer', phase: 1, status: 'idle' }, // Sprint 1
  { id: AgentID.POSITIONING, name: 'Positioning Strategy', phase: 2, status: 'idle' },
  { id: AgentID.MESSAGING, name: 'Messaging Architect', phase: 2, status: 'idle' },
  { id: AgentID.NARRATIVE, name: 'Narrative Designer', phase: 2, status: 'idle' },
  { id: AgentID.CAMPAIGN, name: 'Campaign Planner', phase: 2, status: 'idle' },
  { id: AgentID.CONTENT, name: 'Content Strategy', phase: 3, status: 'idle' },
  { id: AgentID.COMMUNITY, name: 'Community Outreach', phase: 3, status: 'idle' },
  { id: AgentID.PERFORMANCE, name: 'Performance Framework', phase: 3, status: 'idle' },
  { id: 'final_compilation', name: 'Plan Consolidation', phase: 4, status: 'idle' },
  { id: AgentID.BRAND_TONE_CURATOR, name: 'Brand Tone Selection', phase: 5, status: 'idle' },
  { id: AgentID.DAILY_CONTENT_SCHEDULER, name: 'Content Scheduler', phase: 5, status: 'idle' },
  { id: AgentID.VISUAL_CONCEPTOR, name: 'Visual Conceptor', phase: 5, status: 'idle' },
  { id: AgentID.PACKAGE_ASSEMBLER, name: 'Package Assembler', phase: 5, status: 'idle' },
];

type FlowStep = 'brand_selection' | 'brand_dashboard' | 'input' | 'processing' | 'checkpoint' | 'tone_selection' | 'execution_generation' | 'generatingDaily' | 'content_preview' | 'roadmap_360' | 'master_calendar' | 'command_center' | 'error';

type CommandCenterTab = 'dashboard' | 'strategy' | 'calendar' | 'content_editor' | 'analytics' | 'seo' | 'budget' | 'leads' | 'competitors' | 'scheduling' | 'community' | 'weekly_review';

const SIDEBAR_ITEMS: { id: CommandCenterTab; label: string; icon: string; section?: string }[] = [
  { id: 'dashboard', label: 'Campaign HQ', icon: '&#127968;', section: 'OVERVIEW' },
  { id: 'strategy', label: 'Strategy Reports', icon: '&#128202;' },
  { id: 'calendar', label: 'Content Calendar', icon: '&#128197;' },
  { id: 'content_editor', label: 'Content Editor', icon: '&#9998;', section: 'CREATE' },
  { id: 'scheduling', label: 'Scheduling Queue', icon: '&#128340;' },
  { id: 'analytics', label: 'Analytics', icon: '&#128200;', section: 'MEASURE' },
  { id: 'weekly_review', label: 'Weekly Review', icon: '&#128214;' },
  { id: 'seo', label: 'SEO Tools', icon: '&#128269;', section: 'GROW' },
  { id: 'leads', label: 'Leads & CRM', icon: '&#128101;' },
  { id: 'budget', label: 'Budget Manager', icon: '&#128176;' },
  { id: 'competitors', label: 'Competitors', icon: '&#127919;', section: 'INTELLIGENCE' },
  { id: 'community', label: 'Community Hub', icon: '&#128172;' },
];

// Map URL path suffixes to FlowStep views
function viewFromPath(pathname: string): FlowStep | undefined {
  if (pathname.match(/\/campaigns\/[^/]+\/create$/)) return 'input';
  if (pathname.match(/\/campaigns\/[^/]+\/processing$/)) return 'processing';
  if (pathname.match(/\/campaigns\/[^/]+\/checkpoint$/)) return 'checkpoint';
  if (pathname.match(/\/campaigns\/[^/]+\/roadmap$/)) return 'roadmap_360';
  if (pathname.match(/\/campaigns\/[^/]+\/calendar$/)) return 'command_center';
  if (pathname.match(/\/campaigns\/[^/]+$/)) return 'command_center';
  if (pathname.match(/\/brands\/[^/]+\/campaigns$/)) return 'brand_dashboard';
  if (pathname.match(/\/brands\/[^/]+$/)) return 'brand_dashboard';
  if (pathname === '/brands') return 'brand_selection';
  return undefined;
}

function App() {
  return (
    <>
      <Routes>
        {/* Visual Marketing Generator — standalone 6-step pipeline */}
        <Route path="/visual-generator" element={<VisualMarketingGeneratorPage />} />
        {/* Use a single AppContent element for all campaign sub-routes to prevent remounting */}
        <Route path="/brands/:brandId/campaigns/:campaignId/*" element={<AppContent />} />
        <Route path="/brands/:brandId/campaigns" element={<AppContent initialView="brand_dashboard" />} />
        <Route path="/brands/:brandId" element={<AppContent initialView="brand_dashboard" />} />
        <Route path="/brands" element={<AppContent initialView="brand_selection" />} />
        <Route path="/" element={<AppContent />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <ToastNotification />
    </>
  );
}

function VisualMarketingGeneratorPage() {
  const navigate = useNavigate();
  return <VisualMarketingGenerator onBack={() => navigate(-1)} />;
}

interface AppContentProps {
  initialView?: FlowStep;
}

function AppContent({ initialView }: AppContentProps) {
  // ─── Router & Auth ────────────────────────────────────────────────────────
  const navigate = useNavigate();
  const location = useLocation();
  const params = useParams<{ brandId?: string; campaignId?: string }>();
  const { user, loading: authLoading } = useAuth();

  // ─── State ───────────────────────────────────────────────────────────────
  const resolvedInitialView = initialView || viewFromPath(location.pathname) || 'brand_selection';
  const [view, setView] = useState<FlowStep>(resolvedInitialView);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [agents, setAgents] = useState<AgentProgress[]>(INITIAL_AGENTS);
  const [currentPhase, setCurrentPhase] = useState<string>('');
  const [lastInputData, setLastInputData] = useState<any>(null);
  /** Sprint 2: Which specialized human checkpoint is currently active (null = show standard PhaseCheckpoint) */
  const [activeSubCheckpoint, setActiveSubCheckpoint] = useState<
    'research_validation' | 'positioning_approval' | 'message_approval' | 'content_review' | 'visual_direction' | null
  >(null);
  const [selectedBrandId, setSelectedBrandId] = useState<string | null>(params.brandId || null);
  const [selectedBrandName, setSelectedBrandName] = useState<string>('');
  const [currentStrategyId, setCurrentStrategyId] = useState<string | null>(params.campaignId || null);
  const [commandCenterTab, setCommandCenterTab] = useState<CommandCenterTab>('dashboard');
  const [showBrandModal, setShowBrandModal] = useState(false);
  const [isBrandCreating, setIsBrandCreating] = useState(false);
  const [showScrapingModal, setShowScrapingModal] = useState(false);
  const [showIntakeFormModal, setShowIntakeFormModal] = useState(false);
  const [phaseVersions, setPhaseVersions] = useState<Record<string, number>>({});
  const [phaseHistory, setPhaseHistory] = useState<Record<string, any[]>>({});

  // ─── Generation Status (real-time AI progress feedback) ───────────────────
  const [generationStatus, setGenerationStatus] = useState<{
    message: string;
    type: 'info' | 'warning' | 'error';
  } | null>(null);
  
  // ─── Stable Callbacks ────────────────────────────────────────────────────
  const navigateToView = useCallback((newView: FlowStep, updateUrl = true, overrides?: { brandId?: string; campaignId?: string }) => {
    console.log('🧭 Navigating to:', newView);
    setView(newView);

    if (!updateUrl) return;

    // Allow callers to pass IDs directly when state hasn't flushed yet (e.g. right after setState)
    const effectiveBrandId = overrides?.brandId ?? selectedBrandId;
    const effectiveCampaignId = overrides?.campaignId ?? currentStrategyId;

    // Update URL based on view
    if (newView === 'brand_selection') {
      navigate('/brands');
    } else if (newView === 'brand_dashboard' && effectiveBrandId) {
      navigate(`/brands/${effectiveBrandId}/campaigns`);
    } else if (newView === 'input' && effectiveBrandId && effectiveCampaignId) {
      navigate(`/brands/${effectiveBrandId}/campaigns/${effectiveCampaignId}/create`);
    } else if (newView === 'processing' && effectiveBrandId && effectiveCampaignId) {
      navigate(`/brands/${effectiveBrandId}/campaigns/${effectiveCampaignId}/processing`);
    } else if (newView === 'checkpoint' && effectiveBrandId && effectiveCampaignId) {
      navigate(`/brands/${effectiveBrandId}/campaigns/${effectiveCampaignId}/checkpoint`);
    } else if (newView === 'roadmap_360' && effectiveBrandId && effectiveCampaignId) {
      navigate(`/brands/${effectiveBrandId}/campaigns/${effectiveCampaignId}/roadmap`);
    } else if (newView === 'master_calendar' && effectiveBrandId && effectiveCampaignId) {
      navigate(`/brands/${effectiveBrandId}/campaigns/${effectiveCampaignId}/calendar`);
    } else if (newView === 'command_center' && effectiveBrandId && effectiveCampaignId) {
      navigate(`/brands/${effectiveBrandId}/campaigns/${effectiveCampaignId}/calendar`);
    }
  }, [navigate, selectedBrandId, currentStrategyId]);
  
  // ─── Effects ─────────────────────────────────────────────────────────────
  // Log app startup
  useEffect(() => {
    console.log('🎯 =================================');
    console.log('🎯 APP STARTED');
    console.log('🎯 View:', view);
    console.log('🎯 URL brandId:', params.brandId);
    console.log('🎯 URL campaignId:', params.campaignId);
    console.log('🎯 Supabase URL:', import.meta.env.VITE_SUPABASE_URL ? '✅ Set' : '❌ Missing');
    console.log('🎯 Gemini Key:', '(server-side only)');
    console.log('🎯 =================================');
  }, []);
  
  // ─── Refs ────────────────────────────────────────────────────────────────
  const orchestrationRunningRef = useRef(false);
  // Each orchestration run gets a unique session token.
  // Async pipeline steps check this before updating state so that switching
  // brands mid-analysis stops stale updates from polluting the new brand's UI.
  const analysisSessionRef = useRef<string | null>(null);
  const campaignLoadedRef = useRef<string | null>(null);
  const pendingResumeRef = useRef<{ input: UserInput; strategyId: string } | null>(null);

  // Load campaign from URL params on mount
  useEffect(() => {
    if (params.campaignId && params.brandId) {
      // Prevent re-loading the same campaign (avoids loop when navigateToView changes URL)
      if (campaignLoadedRef.current === params.campaignId) {
        console.log('🔗 Campaign already loaded, skipping reload:', params.campaignId);
        return;
      }
      if (orchestrationRunningRef.current) {
        console.log('🔗 Orchestration already running, skipping reload');
        return;
      }
      console.log('🔗 Loading from URL - Brand:', params.brandId, 'Campaign:', params.campaignId);
      setSelectedBrandId(params.brandId);
      setCurrentStrategyId(params.campaignId);
      campaignLoadedRef.current = params.campaignId;

      // Load campaign data
      loadExistingCampaign(params.campaignId);
    } else if (params.brandId) {
      console.log('🔗 Loading brand from URL:', params.brandId);
      setSelectedBrandId(params.brandId);
      setView('brand_dashboard');
    }
  }, [params.campaignId, params.brandId]);
  
  // Sync view from URL when location changes (e.g., browser back/forward)
  // but NOT during orchestration (navigateToView already sets the view directly)
  useEffect(() => {
    if (orchestrationRunningRef.current) return;
    const urlView = viewFromPath(location.pathname);
    if (urlView && urlView !== view) {
      console.log('🔗 Syncing view from URL change:', urlView);
      setView(urlView);
    }
  }, [location.pathname, view]);

  // Auto-resume orchestration when pendingResumeRef is set and view is 'processing'
  useEffect(() => {
    if (view === 'processing' && pendingResumeRef.current && !orchestrationRunningRef.current) {
      const { input, strategyId } = pendingResumeRef.current;
      pendingResumeRef.current = null;
      console.log('🚀 Auto-starting orchestration from pending resume');
      resumeOrchestration(input, strategyId);
    }
  }, [view]);

  // Global error boundary
  useEffect(() => {
    const handleError = (event: ErrorEvent) => {
      console.error('🚨 GLOBAL ERROR CAUGHT:');
      console.error('Message:', event.message);
      console.error('Filename:', event.filename);
      console.error('Line:', event.lineno, 'Column:', event.colno);
      console.error('Error object:', event.error);
      
      navigateToView('error');
      setErrorMessage(`Application error: ${event.message}`);
    };

    const handleRejection = (event: PromiseRejectionEvent) => {
      const reason = event.reason;

      // Ignore Supabase auth internal errors (token refresh AbortErrors, fetch failures)
      // These are expected when there is no active session or a network issue and are
      // handled internally by the Supabase client — they must not crash the UI.
      if (
        reason?.name === 'AbortError' ||
        reason?.name === 'AuthRetryableFetchError' ||
        reason?.message?.includes('signal is aborted') ||
        reason?.message?.includes('Failed to fetch')
      ) {
        return;
      }

      console.error('🚨 UNHANDLED PROMISE REJECTION:');
      console.error('Reason:', reason);

      navigateToView('error');
      setErrorMessage(`Promise rejection: ${reason?.message || reason}`);
    };

    window.addEventListener('error', handleError);
    window.addEventListener('unhandledrejection', handleRejection);

    return () => {
      window.removeEventListener('error', handleError);
      window.removeEventListener('unhandledrejection', handleRejection);
    };
  }, []);
  
  // Test Supabase connection on app load
  useEffect(() => {
    const checkConnection = async () => {
      console.log('🔌 Testing Supabase connection...');
      const connected = await testConnection();
      if (connected) {
        console.log('✅ Database ready for use');
      } else {
        console.log('❌ Database connection failed - check your .env file');
        console.log('📝 Make sure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are set');
      }
    };
    
    checkConnection();
  }, []);

  // ─── Generation Status Event Listener ────────────────────────────────────
  // Listens for real-time status updates from geminiService and shows them.
  useEffect(() => {
    const handleGenerationStatus = (e: Event) => {
      const { message, type } = (e as CustomEvent).detail as {
        message: string;
        type: 'info' | 'warning' | 'error';
      };
      setGenerationStatus({ message, type });
      if (type === 'warning' || type === 'error') {
        showToast(type, message);
      }
    };
    window.addEventListener('app:generation-status', handleGenerationStatus);
    return () => window.removeEventListener('app:generation-status', handleGenerationStatus);
  }, []);

  // ─── Shared Strategy State & Ref ─────────────────────────────────────────
  // Declared here (after other hooks) to preserve hook call order.
  const [sharedState, setSharedState] = useState<SharedState>({
    user_input: null,
    product_snapshot: null,
    phase_1_outputs: {},
    phase_2_outputs: {},
    phase_3_outputs: {},
    final_plan: null
  });

  // Ref mirrors sharedState so async callbacks always read the latest value
  // without needing to be re-created when state changes.
  const stateRef = useRef(sharedState);
  const cp4SubmittingRef = useRef(false);
  useEffect(() => {
    stateRef.current = sharedState;
  }, [sharedState]);

  const updateAgent = useCallback((id: string, updates: Partial<AgentProgress>) => {
    setAgents(prev => prev.map(a => a.id === id ? { ...a, ...updates } : a));
  }, []);

  const retryAgent = useCallback(async (agentKey: string) => {
    const keyToIdMap: Record<string, string> = {
      market_intel: AgentID.MARKET_INTEL,
      competitor: AgentID.COMPETITOR_ANALYSIS,
      audience: AgentID.AUDIENCE_DISCOVERY,
      channel: AgentID.CHANNEL_INTEL,
      trend: AgentID.TREND_DETECTION,
      voc: AgentID.VOICE_OF_CUSTOMER, // Sprint 1: Voice of Customer agent
      positioning: AgentID.POSITIONING,
      messaging: AgentID.MESSAGING,
      narrative: AgentID.NARRATIVE,
      campaign: AgentID.CAMPAIGN,
      content: AgentID.CONTENT,
      community: AgentID.COMMUNITY,
      performance: AgentID.PERFORMANCE,
    };

    const agentId = keyToIdMap[agentKey];
    if (!agentId) {
      console.error('Unknown agent key for retry:', agentKey);
      return;
    }

    console.log(`🔄 Retrying agent: ${agentKey} (${agentId})`);
    updateAgent(agentId, { status: 'running', error: undefined });

    try {
      const res = await runAgent(agentId, stateRef.current);

      // Determine which phase this agent belongs to
      const phase1Keys = ['market_intel', 'competitor', 'audience', 'channel', 'trend', 'voc']; // Sprint 1: VOC is Phase 1
      const phase2Keys = ['positioning', 'messaging', 'narrative', 'campaign'];
      const phase3Keys = ['content', 'community', 'performance'];

      setSharedState(prev => {
        const next = { ...prev };
        if (phase1Keys.includes(agentKey)) {
          next.phase_1_outputs = { ...next.phase_1_outputs, [agentKey]: res };
        } else if (phase2Keys.includes(agentKey)) {
          next.phase_2_outputs = { ...next.phase_2_outputs, [agentKey]: res };
        } else if (phase3Keys.includes(agentKey)) {
          next.phase_3_outputs = { ...next.phase_3_outputs, [agentKey]: res };
        }
        return next;
      });

      updateAgent(agentId, { status: 'completed', output: res });

      // Persist the updated outputs
      if (currentStrategyId) {
        const updatedState = stateRef.current;
        if (phase1Keys.includes(agentKey)) {
          await authDb.strategies.update(currentStrategyId, { phase_1_outputs: { ...updatedState.phase_1_outputs, [agentKey]: res } });
        } else if (phase2Keys.includes(agentKey)) {
          await authDb.strategies.update(currentStrategyId, { phase_2_outputs: { ...updatedState.phase_2_outputs, [agentKey]: res } });
        } else if (phase3Keys.includes(agentKey)) {
          await authDb.strategies.update(currentStrategyId, { phase_3_outputs: { ...updatedState.phase_3_outputs, [agentKey]: res } });
        }
      }

      console.log(`✅ Agent ${agentKey} retry succeeded`);
    } catch (e: any) {
      console.error(`❌ Agent ${agentKey} retry failed:`, e);
      updateAgent(agentId, { status: 'error', error: e.message });
    }
  }, [updateAgent, currentStrategyId]);

  // ─── Cancel current analysis (called when user switches brand mid-analysis) ─
  const cancelCurrentAnalysis = useCallback(() => {
    if (!orchestrationRunningRef.current && analysisSessionRef.current === null) return;
    console.log('[ANALYSIS] Cancelling active analysis session');
    analysisSessionRef.current = null;   // Invalidate session – stops all pipeline setSharedState calls
    cancelToken.cancelled = true;         // Interrupt in-flight Gemini retry waits
    orchestrationRunningRef.current = false;
    setAgents(INITIAL_AGENTS.map(a => ({ ...a, status: 'idle' })));
    setCurrentPhase('');
    setActiveSubCheckpoint(null);
    setErrorMessage(null);
  }, []);

  // ─── Phase Helpers ────────────────────────────────────────────────────────
  const getCompletedPhases = (): Set<string> => {
    const completed = new Set<string>();
    if (sharedState.product_snapshot) completed.add('phase0');
    if (sharedState.phase_1_outputs && Object.keys(sharedState.phase_1_outputs).length > 0) completed.add('phase1');
    if (sharedState.phase_2_outputs && Object.keys(sharedState.phase_2_outputs).length > 0) completed.add('phase2');
    if (sharedState.phase_3_outputs && Object.keys(sharedState.phase_3_outputs).length > 0) completed.add('phase3');
    if (sharedState.final_plan) completed.add('phase4');
    if (sharedState.selected_tone || sharedState.execution_layer?.daily_content) completed.add('phase5');
    return completed;
  };

  const getCurrentPhaseId = (): string => {
    if (view === 'input') return 'phase0';
    if (view === 'tone_selection') return 'phase5';
    if (view === 'execution_generation' || view === 'generatingDaily') return 'phase5';
    if (view === 'command_center' || view === 'roadmap_360' || view === 'master_calendar') return 'phase5';
    if (currentPhase === 'phase1') return 'phase1';
    if (currentPhase === 'phase2') return 'phase2';
    if (currentPhase === 'phase3') return 'phase3';
    if (currentPhase === 'execution') return 'phase4';
    return 'phase0';
  };

  const navigateToPhase = (phaseId: string) => {
    console.log(`🧭 Navigating to phase: ${phaseId}`);
    switch (phaseId) {
      case 'phase0':
        navigateToView('input');
        break;
      case 'phase1':
        setCurrentPhase('phase1');
        navigateToView('checkpoint');
        break;
      case 'phase2':
        setCurrentPhase('phase2');
        navigateToView('checkpoint');
        break;
      case 'phase3':
        setCurrentPhase('phase3');
        navigateToView('checkpoint');
        break;
      case 'phase4':
        if (sharedState.brand_tone_options) {
          navigateToView('tone_selection');
        } else if (sharedState.final_plan) {
          setCurrentPhase('phase3');
          navigateToView('checkpoint');
        }
        break;
      case 'phase5':
        if (sharedState.content_360_roadmap || sharedState.execution_layer?.daily_content) {
          navigateToView('command_center');
        } else if (sharedState.brand_tone_options) {
          navigateToView('tone_selection');
        }
        break;
    }
  };

  const handlePhaseRestart = (phaseId: string) => {
    console.log(`🔄 Restarting phase: ${phaseId}`);
    const inputData = lastInputData || sharedState.user_input;
    if (!inputData) {
      console.error('❌ No input data available for phase restart');
      navigateToView('input');
      return;
    }

    const phaseNum = parseInt(phaseId.replace('phase', ''));

    // Save current version to history
    const saveVersionToHistory = (key: string, data: any) => {
      if (data && Object.keys(data).length > 0) {
        setPhaseHistory(prev => ({
          ...prev,
          [key]: [...(prev[key] || []), data],
        }));
        setPhaseVersions(prev => ({
          ...prev,
          [key]: (prev[key] || 1) + 1,
        }));
      }
    };

    // Invalidate any in-flight async work from previous phase
    analysisSessionRef.current = null;
    orchestrationRunningRef.current = false;

    if (phaseNum === 0 || phaseNum === 1) {
      saveVersionToHistory('phase1', stateRef.current.phase_1_outputs);
      setSharedState(prev => ({ ...prev, phase_1_outputs: {}, product_snapshot: null, rendered_html: '' }));
      const resetIds = [AgentID.ORCHESTRATOR, AgentID.MARKET_INTEL, AgentID.COMPETITOR_ANALYSIS, AgentID.AUDIENCE_DISCOVERY, AgentID.CHANNEL_INTEL, AgentID.TREND_DETECTION, AgentID.VOICE_OF_CUSTOMER];
      resetIds.forEach(id => updateAgent(id, { status: 'pending', error: undefined, output: undefined }));
      if (currentStrategyId) {
        resumeOrchestration(inputData, currentStrategyId);
      } else {
        startOrchestration(inputData);
      }
    } else if (phaseNum === 2) {
      saveVersionToHistory('phase2', stateRef.current.phase_2_outputs);
      setSharedState(prev => ({ ...prev, phase_2_outputs: {}, rendered_html: '' }));
      [AgentID.POSITIONING, AgentID.MESSAGING, AgentID.NARRATIVE, AgentID.CAMPAIGN].forEach(id => updateAgent(id, { status: 'pending', error: undefined, output: undefined }));
      proceedToStrategy();
    } else if (phaseNum === 3) {
      saveVersionToHistory('phase3', stateRef.current.phase_3_outputs);
      setSharedState(prev => ({ ...prev, phase_3_outputs: {}, rendered_html: '' }));
      [AgentID.CONTENT, AgentID.COMMUNITY, AgentID.PERFORMANCE].forEach(id => updateAgent(id, { status: 'pending', error: undefined, output: undefined }));
      proceedToTactics();
    } else if (phaseNum === 4) {
      saveVersionToHistory('phase4', stateRef.current.final_plan);
      setSharedState(prev => ({ ...prev, final_plan: null, brand_tone_options: undefined, rendered_html: '' }));
      updateAgent('final_compilation', { status: 'pending', error: undefined, output: undefined });
      updateAgent(AgentID.BRAND_TONE_CURATOR, { status: 'pending', error: undefined, output: undefined });
      proceedToCompilation();
    } else if (phaseNum === 5) {
      saveVersionToHistory('phase5', stateRef.current.execution_layer);
      setSharedState(prev => ({ ...prev, execution_layer: undefined, content_360_roadmap: undefined, selected_tone: undefined, rendered_html: '' }));
      [AgentID.BRAND_TONE_CURATOR, AgentID.DAILY_CONTENT_SCHEDULER, AgentID.VISUAL_CONCEPTOR, AgentID.PACKAGE_ASSEMBLER].forEach(id => updateAgent(id, { status: 'pending', error: undefined, output: undefined }));
      proceedToCompilation();
    }
  };

  const showPhaseNavigator = view !== 'brand_selection' && view !== 'brand_dashboard' && sharedState.user_input !== null;

  // ─── UI Rendering ─────────────────────────────────────────────────────────
  const triggerUIRender = async (data: any, contextDescription: string): Promise<boolean> => {
    const maxAttempts = 3;
    let attempt = 0;
    
    while (attempt < maxAttempts) {
      try {
        attempt++;
        console.log(`Rendering attempt ${attempt}/${maxAttempts} for ${contextDescription}...`);
        
        const renderRes = await runAgent(AgentID.UI_RENDERER, stateRef.current, `Context: ${contextDescription}. JSON Data: ${JSON.stringify(data)}`);
        setSharedState(prev => ({ ...prev, rendered_html: renderRes.html }));
        
        console.log(`✓ Rendering successful for ${contextDescription}`);
        return true;
        
      } catch (error) {
        console.error(`Render attempt ${attempt} failed:`, error);
        
        if (attempt < maxAttempts) {
          const delay = attempt * 3000; // 3s, 6s, 9s
          console.log(`Waiting ${delay}ms before retry...`);
          await new Promise(resolve => setTimeout(resolve, delay));
        } else {
          console.log(`⚠️ Skipping render after ${maxAttempts} attempts. Proceeding with data...`);
          // Don't throw error, just skip rendering
          return false;
        }
      }
    }
    return false;
  };

  // ─── Phase Progression ────────────────────────────────────────────────────
  const selectToneAndGenerate = async (tone: any) => {
    navigateToView('execution_generation');
    const nextState = { ...stateRef.current, selected_tone: tone };
    setSharedState(nextState);
    const sessionId = `s${Date.now()}`;
    analysisSessionRef.current = sessionId;
    cancelToken.cancelled = false;
    orchestrationRunningRef.current = true;
    const assertActive = (step: string) => {
      if (analysisSessionRef.current !== sessionId) throw new Error(`ANALYSIS_CANCELLED: ${step}`);
    };

    try {
      updateAgent(AgentID.DAILY_CONTENT_SCHEDULER, { status: 'running' });
      await generateDailyContentIncremental(sessionId, assertActive);
      nextState.execution_layer = { ...nextState.execution_layer, daily_content: stateRef.current.execution_layer?.daily_content };
      setSharedState({ ...stateRef.current });
      updateAgent(AgentID.DAILY_CONTENT_SCHEDULER, { status: 'completed' });

      // Skip visual concepts and package assembler - not needed for roadmap
      console.log('✅ Daily content generation complete');
      console.log('⏭️ Skipping visual concepts and package assembler');

      // Update execution layer with daily content
      const updatedState = {
        ...stateRef.current,
        selected_tone: tone,
        execution_layer: {
          ...stateRef.current.execution_layer,
          daily_content: {
            week_1_content_calendar: stateRef.current.daily_content_progress?.completed_days || []
          }
        }
      };
      setSharedState(updatedState);

      // Save strategy to Supabase with selected tone and execution layer
      if (currentStrategyId) {
        console.log('💾 Updating strategy with tone and execution layer...');
        await authDb.strategies.update(currentStrategyId, {
          selected_tone: updatedState.selected_tone,
          execution_layer: updatedState.execution_layer,
          brand_tone_options: updatedState.brand_tone_options
        });
        console.log('✅ Strategy updated with execution data');
      }
      
      // Also save to local storage for backward compatibility
      const strategyId = saveStrategyToLocal({
        userInput: updatedState.user_input,
        finalPlan: updatedState.final_plan,
        executionLayer: updatedState.execution_layer,
        selectedTone: updatedState.selected_tone
      });
      console.log('💾 Strategy also saved to localStorage with ID:', strategyId);

      // Sprint 3: Generate cinematic briefs for all posts before CP4 review
      // This runs in the background — if it fails, the workflow continues without briefs
      try {
        console.log('🎬 Sprint 3: Generating cinematic image briefs (Image Art Director)...');
        // completed_days is a flat array — each item IS one post (SINGLE_DAY_CONTENT output).
        // Inject post_id matching the calendar eventId format so MasterContentCalendar can
        // look up briefs via cinematicBriefs?.[eventId] where eventId = 'instagram_day_N'.
        const allPosts = (stateRef.current.daily_content_progress?.completed_days ?? []).map(
          (day: any) => ({ ...day, post_id: `instagram_day_${day.day_number}` })
        );
        if (allPosts.length > 0) {
          const briefs = await generateCinematicBriefs(allPosts, stateRef.current);
          // Key by post_id from the brief. Also key by positional post_id as fallback
          // in case the model didn't faithfully copy the post_id field.
          const briefsMap: Record<string, any> = {};
          for (let i = 0; i < briefs.length; i++) {
            const brief = briefs[i];
            if (brief?.post_id) briefsMap[brief.post_id] = brief;
            const positionalKey = allPosts[i]?.post_id;
            if (positionalKey && !briefsMap[positionalKey]) briefsMap[positionalKey] = brief;
          }
          const stateWithBriefs = {
            ...stateRef.current,
            execution_layer: {
              ...stateRef.current.execution_layer,
              cinematic_briefs: briefsMap,
            },
          };
          setSharedState(stateWithBriefs);
          // Persist briefs to Supabase alongside execution layer
          if (currentStrategyId) {
            await authDb.strategies.update(currentStrategyId, {
              execution_layer: stateWithBriefs.execution_layer,
            } as any).catch(console.warn);
          }
          console.log(`🎬 Sprint 3: Generated ${briefs.length} cinematic briefs`);
        } else {
          console.log('🎬 Sprint 3: No posts found for brief generation — skipping');
        }
      } catch (briefError) {
        console.warn('🎬 Sprint 3: Cinematic brief generation failed (non-fatal):', briefError);
      }

      // Sprint 2: Show Content Batch Review (CP4) before proceeding to roadmap
      console.log('🎯 Sprint 2: Showing Content Batch Review checkpoint...');
      assertActive('content-review-navigate');
      setActiveSubCheckpoint('content_review');
      navigateToView('checkpoint');
    } catch (error: any) {
      if (error?.message?.startsWith('ANALYSIS_CANCELLED')) return;
      console.error("Execution Generation Failed", error);
      setErrorMessage(error?.message || "An unexpected error occurred during execution generation.");
      navigateToView('error');
    } finally {
      orchestrationRunningRef.current = false;
    }
  };

  // ─── Phase Pipeline Functions ─────────────────────────────────────────────
  const proceedToStrategy = async () => {
    navigateToView('processing');
    const state = { ...stateRef.current };
    // Mint a new session so any stale Phase 1 pipeline is invalidated
    const sessionId = `s${Date.now()}`;
    analysisSessionRef.current = sessionId;
    cancelToken.cancelled = false;
    orchestrationRunningRef.current = true;
    const assertActive = (step: string) => {
      if (analysisSessionRef.current !== sessionId) throw new Error(`ANALYSIS_CANCELLED: ${step}`);
    };
    try {
      const phase2KeyMap: Record<string, string> = {
        [AgentID.POSITIONING]: 'positioning',
        [AgentID.MESSAGING]: 'messaging',
        [AgentID.NARRATIVE]: 'narrative',
        [AgentID.CAMPAIGN]: 'campaign',
      };

      // Run agents SEQUENTIALLY to avoid rate limiting (429 errors)
      // Phase 2 agents: Positioning → Messaging → Narrative → Campaign
      const phase2Ids = [AgentID.POSITIONING, AgentID.MESSAGING, AgentID.NARRATIVE, AgentID.CAMPAIGN];

      for (const id of phase2Ids) {
        assertActive(`phase-2-start-${id}`);
        updateAgent(id, { status: 'running' });
        try {
          console.log(`🏃 Running ${id}...`);
          const res = await runAgent(id, state);
          assertActive(`phase-2-done-${id}`);
          state.phase_2_outputs[phase2KeyMap[id]] = res;
          setSharedState({ ...state });
          updateAgent(id, { status: 'completed', output: res });

          // Save partial results to DB (only if has data)
          if (currentStrategyId && Object.keys(state.phase_2_outputs).length > 0) {
            console.log('[TERMINAL] 💾 Saving Phase 2 partial results to DB...');
            await authDb.strategies.update(currentStrategyId, { phase_2_outputs: { ...state.phase_2_outputs } });
          } else if (currentStrategyId && Object.keys(state.phase_2_outputs).length === 0) {
            console.log('[TERMINAL] ⚠️ SKIPPED DB save: Phase 2 outputs are empty');
          }

          console.log(`✅ ${id} completed successfully`);

          // Wait 5 seconds before next agent to stay within Gemini rate limits
          await sleep(5000);
        } catch (e: any) {
          console.error(`❌ ${id} failed:`, e);
          updateAgent(id, { status: 'error', error: e.message });
          state.phase_2_outputs[phase2KeyMap[id]] = null;
        }
      }
      console.log('✅ Phase 2 (All 4 agents) complete');

      // Sprint 4: Run Psychological Architecture agent after Phase 2 so it has
      // both positioning and messaging outputs available.
      try {
        console.log('🧠 Running Psychological Architecture agent...');
        const psychProfile = await runPsychologicalArchitecture(state);
        state.psychological_profile = psychProfile;
        setSharedState({ ...state });
        console.log('✅ Psychological Architecture complete — villain:', psychProfile.the_villain?.substring(0, 60));
        if (currentStrategyId) {
          authDb.strategies.update(currentStrategyId, { psychological_profile: psychProfile } as any).catch(console.warn);
        }
      } catch (e) {
        console.warn('⚠️ Psychological Architecture failed (non-fatal):', e);
      }

      assertActive('phase-2-complete');
      setCurrentPhase('phase2');

      const renderSuccess = await triggerUIRender(state.phase_2_outputs, "Phase 2 Strategy Checkpoint");
      if (!renderSuccess) {
        console.log('Proceeding to checkpoint without rendered HTML');
      }
      // Sprint 2: Show Positioning Approval checkpoint before regular Phase 2 review
      assertActive('phase-2-navigate');
      setActiveSubCheckpoint('positioning_approval');
      navigateToView('checkpoint');
    } catch (error: any) {
      if (error?.message?.startsWith('ANALYSIS_CANCELLED')) return;
      console.error('❌ Phase 2 failed:', error);
      setErrorMessage(error?.message || "Strategy synthesis failed.");
      navigateToView('error');
    } finally {
      orchestrationRunningRef.current = false;
    }
  };

  const proceedToTactics = async () => {
    navigateToView('processing');
    const state = { ...stateRef.current };
    const sessionId = `s${Date.now()}`;
    analysisSessionRef.current = sessionId;
    cancelToken.cancelled = false;
    orchestrationRunningRef.current = true;
    const assertActive = (step: string) => {
      if (analysisSessionRef.current !== sessionId) throw new Error(`ANALYSIS_CANCELLED: ${step}`);
    };
    try {
      const phase3Ids = [AgentID.CONTENT, AgentID.COMMUNITY, AgentID.PERFORMANCE];
      const phase3KeyMap: Record<string, string> = {
        [AgentID.CONTENT]: 'content',
        [AgentID.COMMUNITY]: 'community',
        [AgentID.PERFORMANCE]: 'performance',
      };

      // Run agents SEQUENTIALLY to avoid rate limiting (429 errors)
      // Phase 3 agents: Content → Community → Performance
      for (const id of phase3Ids) {
        assertActive(`phase-3-start-${id}`);
        updateAgent(id, { status: 'running' });
        try {
          console.log(`🏃 Running ${id}...`);
          const res = await runAgent(id, state);
          assertActive(`phase-3-done-${id}`);
          state.phase_3_outputs[phase3KeyMap[id]] = res;
          setSharedState({ ...state });
          updateAgent(id, { status: 'completed', output: res });

          // Save partial results to DB (only if has data)
          if (currentStrategyId && Object.keys(state.phase_3_outputs).length > 0) {
            console.log('[TERMINAL] 💾 Saving Phase 3 partial results to DB...');
            await authDb.strategies.update(currentStrategyId, { phase_3_outputs: { ...state.phase_3_outputs } });
          } else if (currentStrategyId && Object.keys(state.phase_3_outputs).length === 0) {
            console.log('[TERMINAL] ⚠️ SKIPPED DB save: Phase 3 outputs are empty');
          }

          console.log(`✅ ${id} completed successfully`);

          // Wait 5 seconds before next agent to stay within Gemini rate limits
          await sleep(5000);
        } catch (e: any) {
          console.error(`❌ ${id} failed:`, e);
          updateAgent(id, { status: 'error', error: e.message });
          state.phase_3_outputs[phase3KeyMap[id]] = null;
        }
      }

      assertActive('phase-3-complete');
      setCurrentPhase('phase3');
      console.log('✅ Phase 3 complete');

      const renderSuccess = await triggerUIRender(state.phase_3_outputs, "Phase 3 Tactical Plan Checkpoint");
      if (!renderSuccess) {
        console.log('Proceeding to checkpoint without rendered HTML');
      }
      assertActive('phase-3-navigate');
      navigateToView('checkpoint');
    } catch (error: any) {
      if (error?.message?.startsWith('ANALYSIS_CANCELLED')) return;
      console.error('❌ Phase 3 failed:', error);
      setErrorMessage(error?.message || "Tactical planning failed.");
      navigateToView('error');
    } finally {
      orchestrationRunningRef.current = false;
    }
  };

  const proceedToCompilation = async () => {
    navigateToView('processing');
    const state = { ...stateRef.current };
    const sessionId = `s${Date.now()}`;
    analysisSessionRef.current = sessionId;
    cancelToken.cancelled = false;
    orchestrationRunningRef.current = true;
    const assertActive = (step: string) => {
      if (analysisSessionRef.current !== sessionId) throw new Error(`ANALYSIS_CANCELLED: ${step}`);
    };
    try {
      updateAgent('final_compilation', { status: 'running' });
      const finalPlan = await compileFinalPlan(state);
      assertActive('compilation-done');
      state.final_plan = finalPlan;
      setSharedState({ ...state });
      updateAgent('final_compilation', { status: 'completed' });

      // Update strategy in Supabase with final plan
      if (currentStrategyId) {
        console.log('💾 Updating strategy with final plan...');
        await authDb.strategies.update(currentStrategyId, {
          final_plan: finalPlan
        });
        console.log('✅ Strategy updated with final plan');
      }

      assertActive('tone-curator-start');
      updateAgent(AgentID.BRAND_TONE_CURATOR, { status: 'running' });
      const toneOptions = await runAgent(AgentID.BRAND_TONE_CURATOR, state);
      assertActive('tone-curator-done');
      state.brand_tone_options = toneOptions;
      setSharedState({ ...state });
      updateAgent(AgentID.BRAND_TONE_CURATOR, { status: 'completed' });
      
      assertActive('compilation-navigate');
      setCurrentPhase('execution');
      const renderSuccess = await triggerUIRender(toneOptions, "Brand Tone Selection Grid");
      if (!renderSuccess) {
        console.log('Proceeding to tone selection without rendered HTML');
      }
      assertActive('tone-selection-navigate');
      navigateToView('tone_selection');
    } catch (error: any) {
      if (error?.message?.startsWith('ANALYSIS_CANCELLED')) return;
      console.error(error);
      setErrorMessage(error?.message || "Plan compilation failed.");
      navigateToView('error');
    } finally {
      orchestrationRunningRef.current = false;
    }
  };

  // ─── 360° Roadmap & Content Generation ───────────────────────────────────
  const generate360Roadmap = async () => {
    try {
      console.log('🎯 Generating 360° content strategy roadmap...');
      
      const roadmap = await runAgent('CONTENT_360_ROADMAP', stateRef.current);
      
      console.log('✓ Roadmap generated successfully');
      console.log('Roadmap data:', roadmap);
      
      setSharedState(prev => ({
        ...prev,
        content_360_roadmap: roadmap
      }));
      
      // Save roadmap to Supabase and mark strategy as completed
      if (currentStrategyId && selectedBrandId) {
        console.log('💾 Saving 360° roadmap and marking strategy as completed...');
        await authDb.strategies.update(currentStrategyId, {
          content_360_roadmap: roadmap,
          status: 'completed',
          completed_at: new Date().toISOString()
        });
        console.log('✅ Strategy completed and saved to Supabase!');
        
        // Pre-create calendar placeholder entries
        console.log('🗓️ Pre-creating calendar placeholders in Supabase...');
        await preCreateCalendarPlaceholders(currentStrategyId, selectedBrandId, roadmap);
        console.log('✅ Calendar placeholders created!');
      }
      
      // Navigate to command center with calendar tab
      setCommandCenterTab('calendar');
      navigateToView('command_center');

      console.log('✓ View set to command_center');
      
    } catch (error) {
      console.error('❌ Error generating roadmap:', error);
      navigateToView('error');
      setErrorMessage('Failed to generate content roadmap. Please try again.');
    }
  };

  const preCreateCalendarPlaceholders = async (strategyId: string, brandId: string, roadmap: any): Promise<number> => {
    try {
      const placeholders: any[] = [];
      
      // Instagram - 28 days
      const instagramChannel = roadmap.social_media?.find((ch: any) => 
        ch.channel_name.toLowerCase().includes('instagram')
      );
      if (instagramChannel) {
        for (let day = 0; day < 28; day++) {
          const suggestion = instagramChannel.content_suggestions?.[day % (instagramChannel.content_suggestions?.length || 1)];
          const eventId = `instagram_day_${day + 1}`; // Unique event ID
          placeholders.push({
            brand_id: brandId,
            strategy_id: strategyId,
            channel_id: `instagram_day_${day + 1}`,
            event_id: eventId, // FIX: Add event_id for unique constraint
            channel_type: 'Instagram',
            channel_name: 'Instagram',
            channel_data: { day: day + 1, week: Math.floor(day / 7) + 1, suggestion },
            content: null,
            status: 'not_generated', // FIX: Changed from 'generated' to 'not_generated'
            metadata: { pre_created: true, topic: suggestion?.topic, is_placeholder: true }
          });
        }
      }
      
      // Insert placeholders in batches to avoid too large requests
      if (placeholders.length > 0) {
        console.log(`📄 Inserting ${placeholders.length} placeholders...`);
        const { data, error } = await supabase
          .from('generated_content')
          .insert(placeholders)
          .select();
        
        if (error) {
          console.error('❌ Failed to create placeholders:', error);
          return 0;
        }
        return data?.length || 0;
      }
      
      return 0;
    } catch (error) {
      console.error('❌ Error in preCreateCalendarPlaceholders:', error);
      return 0;
    }
  };

  const fetchStrategyContext = async (strategyId: string) => {
    console.log('[TERMINAL] 💾 Fetching latest strategy context from DB for:', strategyId);
    
    try {
      const campaign = await authDb.strategies.getById(strategyId);
      
      if (!campaign) {
        throw new Error(`Strategy not found in database: ${strategyId}`);
      }
      
      console.log('[TERMINAL] ✅ Strategy context loaded from DB:', {
        has_intake: !!campaign.user_input,
        has_phase_1: !!campaign.phase_1_outputs && Object.keys(campaign.phase_1_outputs).length > 0,
        has_phase_2: !!campaign.phase_2_outputs && Object.keys(campaign.phase_2_outputs).length > 0,
        has_phase_3: !!campaign.phase_3_outputs && Object.keys(campaign.phase_3_outputs).length > 0,
        has_final_plan: !!campaign.final_plan,
        has_selected_tone: !!campaign.selected_tone
      });
      
      // Safety checks: warn if critical phase outputs are missing
      if (!campaign.phase_1_outputs || Object.keys(campaign.phase_1_outputs).length === 0) {
        console.warn('[TERMINAL] ⚠️ WARNING: Phase 1 outputs are empty or missing. Market research context unavailable.');
      }
      if (!campaign.phase_2_outputs || Object.keys(campaign.phase_2_outputs).length === 0) {
        console.warn('[TERMINAL] ⚠️ WARNING: Phase 2 outputs are empty or missing. Strategy/positioning context unavailable.');
      }
      if (!campaign.phase_3_outputs || Object.keys(campaign.phase_3_outputs).length === 0) {
        console.warn('[TERMINAL] ⚠️ WARNING: Phase 3 outputs are empty or missing. Execution context unavailable.');
      }
      if (!campaign.final_plan) {
        console.warn('[TERMINAL] ⚠️ WARNING: Final plan is missing. Compiled strategy unavailable.');
      }
      
      // DEBUG: Log what user actually selected for tone/style
      console.log('[TERMINAL] ═══════════════════════════════════════════════');
      console.log('[TERMINAL] 🎭 BRAND TONE & STYLE - USER SELECTIONS FROM DB:');
      console.log('[TERMINAL] ═══════════════════════════════════════════════');
      if (campaign.selected_tone) {
        console.log('[TERMINAL] ✅ Selected Tone Object:', JSON.stringify(campaign.selected_tone, null, 2));
        console.log('[TERMINAL] 🎭 Tone Name:', campaign.selected_tone.name || 'N/A');
        console.log('[TERMINAL] 🎭 Tone ID:', campaign.selected_tone.tone_id || 'N/A');
        console.log('[TERMINAL] 🎭 Voice Characteristics:', campaign.selected_tone.voice_characteristics || 'N/A');
        console.log('[TERMINAL] 📝 Description:', campaign.selected_tone.description?.substring(0, 100) + '...' || 'N/A');
      } else {
        console.log('[TERMINAL] ⚠️ NO TONE SELECTED - Will use default professional tone');
      }
      console.log('[TERMINAL] ═══════════════════════════════════════════════');
      
      return {
        intake: campaign.user_input ?? {},
        phase_1_outputs: campaign.phase_1_outputs ?? {},
        phase_2_outputs: campaign.phase_2_outputs ?? {},
        phase_3_outputs: campaign.phase_3_outputs ?? {},
        final_plan: campaign.final_plan ?? {},
        selected_tone: campaign.selected_tone ?? null,
        content_360_roadmap: campaign.content_360_roadmap ?? null,
        execution_layer: campaign.execution_layer ?? null
      };
    } catch (error) {
      console.error('[TERMINAL] ❌ Failed to fetch strategy context from DB:', error);
      throw error;
    }
  };

  const generateChannelContent = async (channelId: string, channelType: string, channelData: any) => {
    console.log('[TERMINAL] 🚀 Starting content generation for:', channelType);
    console.log('[TERMINAL] Channel ID:', channelId);
    console.log('[TERMINAL] Channel data:', channelData);

    // CRITICAL: Verify strategyId exists before proceeding
    if (!currentStrategyId) {
      const errorMsg = 'Cannot generate content: No active strategy ID. Please ensure a campaign is loaded.';
      console.error('[TERMINAL]', errorMsg);
      showToast('error', errorMsg);
      return;
    }

    // Signal generation has started
    setGenerationStatus({ message: `Preparing ${channelType} content generation...`, type: 'info' });
    showToast('info', `Generating ${channelType} content — this may take a moment`);

    try {
      // STEP 1: Fetch latest strategy context from database (SOURCE OF TRUTH)
      setGenerationStatus({ message: 'Fetching strategy from database...', type: 'info' });
      console.log('[TERMINAL] 📥 Fetching latest strategy context from database...');
      const dbContext = await fetchStrategyContext(currentStrategyId);
      
      console.log('[TERMINAL] ✅ Database context retrieved successfully');
      console.log('[TERMINAL] 📊 Context summary:', {
        intake_fields: Object.keys(dbContext.intake).length,
        phase_1_agents: Object.keys(dbContext.phase_1_outputs).length,
        phase_2_agents: Object.keys(dbContext.phase_2_outputs).length,
        phase_3_agents: Object.keys(dbContext.phase_3_outputs).length,
        has_final_plan: !!dbContext.final_plan && Object.keys(dbContext.final_plan).length > 0
      });
      
      // Import the platform-specific generators
      const {
        generateInstagramContent,
        generateLinkedInContent,
        generateTwitterContent,
        generateYouTubeContent,
        generateBlogContent,
        generateEmailContent
      } = await import('./services/geminiService');

      // STEP 2: Build strategy context FROM DATABASE ONLY (not from in-memory state)
      setGenerationStatus({ message: 'Building content strategy context...', type: 'info' });
      console.log('[TERMINAL] 🏗️ Building strategy context from DB fields...');
      const strategy = {
        // User intake (critical for private domains / non-public info)
        intake: dbContext.intake,
        
        // Phase outputs (analysis pipeline results)
        positioning: dbContext.final_plan?.positioning,
        messaging: dbContext.final_plan?.messaging,
        audience: dbContext.final_plan?.target_audience,
        pain_points: dbContext.final_plan?.pain_points,
        unique_value: dbContext.final_plan?.unique_value_proposition,
        market_analysis: dbContext.phase_1_outputs,
        differentiation: dbContext.phase_2_outputs,
        expertise: dbContext.phase_3_outputs
      };
      
      console.log('[TERMINAL] ✅ Strategy context built from DB');
      console.log('[TERMINAL] 🎯 Using intake data:', !!strategy.intake);
      console.log('[TERMINAL] 🎯 Using phase 1 outputs:', Object.keys(strategy.market_analysis).length, 'agents');
      console.log('[TERMINAL] 🎯 Using phase 2 outputs:', Object.keys(strategy.differentiation).length, 'agents');
      console.log('[TERMINAL] 🎯 Using phase 3 outputs:', Object.keys(strategy.expertise).length, 'agents');

      const selectedTone = dbContext.selected_tone;
      
      // VERIFY: Log tone usage for debugging
      console.log('[TERMINAL] 🎭 Tone used for generation:', selectedTone ? JSON.stringify(selectedTone, null, 2) : 'NONE');
      if (selectedTone?.name) {
        console.log('[TERMINAL] 🎭 Tone name:', selectedTone.name);
        console.log('[TERMINAL] 🎭 Tone characteristics:', selectedTone.voice_characteristics || 'N/A');
      }
      
      const suggestion = channelData.content_suggestions?.[0] || channelData;

      let generatedContent;

      // Route to appropriate generator based on channel
      const channelLower = channelType.toLowerCase();

      setGenerationStatus({ message: `Sending ${channelType} content request to AI (via secure backend)...`, type: 'info' });

      if (channelLower.includes('instagram')) {
        console.log('📷 Generating Instagram content...');
        generatedContent = await generateInstagramContent(
          strategy, 
          selectedTone, 
          suggestion,
          undefined, // dayNumber (not used yet)
          currentStrategyId // NEW: Pass strategy ID for anti-repetition
        );
      }
      else if (channelLower.includes('linkedin')) {
        console.log('💼 Generating LinkedIn content...');
        generatedContent = await generateLinkedInContent(strategy, selectedTone, suggestion);
      }
      else if (channelLower.includes('twitter') || channelLower.includes('x')) {
        console.log('🐦 Generating 3 daily tweets with wordplay...');
        // Generate 3 daily tweets with wordplay variations on the same theme
        generatedContent = await generateTwitterContent(strategy, selectedTone, suggestion, 'daily_tweets');
      }
      else if (channelLower.includes('youtube')) {
        console.log('▶️ Generating YouTube content...');
        // Determine if it's a short or long video
        const videoType = suggestion?.type?.toLowerCase().includes('short') ? 'short' : 'long';
        generatedContent = await generateYouTubeContent(strategy, selectedTone, suggestion, videoType);
      }
      else if (channelLower.includes('blog')) {
        console.log('📝 Generating Blog content...');
        generatedContent = await generateBlogContent(strategy, selectedTone, suggestion);
      }
      else if (channelLower.includes('email')) {
        console.log('📧 Generating Email content...');
        const emailType = suggestion?.type?.toLowerCase().includes('campaign') ? 'campaign' : 'newsletter';
        generatedContent = await generateEmailContent(strategy, selectedTone, suggestion, emailType);
      }
      else {
        throw new Error(`Unknown channel type: ${channelType}`);
      }

      console.log('✅ Content generated successfully:', generatedContent);

      // Save to generated_content in state
      const channelKey = channelData.channel_name.toLowerCase().replace(/\s+/g, '_').replace(/\//g, '_');
      setSharedState(prev => ({
        ...prev,
        generated_content: {
          ...prev.generated_content,
          [channelKey]: {
            channel_id: channelId,
            channel_type: channelType,
            channel_data: channelData,
            content: generatedContent,
            generated_at: new Date().toISOString(),
            status: 'completed'
          }
        }
      }));
      
      // Save to Supabase generated_content table
      setGenerationStatus({ message: 'Saving content to database...', type: 'info' });
      if (currentStrategyId && selectedBrandId) {
        console.log('[TERMINAL] 💾 Saving generated content to Supabase...');
        console.log('[TERMINAL] 📌 Channel ID:', channelId);
        console.log('[TERMINAL] 📌 Event ID (unique post):', channelId); // event_id = channelId for uniqueness
        
        try {
          // Use upsert instead of create to handle duplicates gracefully
          await authDb.content.upsert({
            brand_id: selectedBrandId,
            strategy_id: currentStrategyId,
            channel_id: channelId,
            event_id: channelId, // FIX: Add event_id to allow multiple posts per channel
            channel_type: suggestion?.type || 'General',
            channel_name: channelType,
            channel_data: channelData,
            content: generatedContent,
            status: 'generated',
            created_by: null,
            metadata: {
              suggestion: suggestion,
              context_source: 'database', // Flag that this used DB context
              generation_timestamp: new Date().toISOString()
            }
          } as any);
          console.log('[TERMINAL] ✅ Content upserted to Supabase database');
          
          // Trigger calendar refresh by dispatching custom event
          window.dispatchEvent(new CustomEvent('contentGenerated', { detail: { channelId } }));
          
        } catch (dbError) {
          console.error('[TERMINAL] ⚠️ Failed to save to database (content still in memory):', dbError);
        }
      }

      // Show success notification
      console.log('[TERMINAL] ✅ Content generation complete');
      setGenerationStatus(null);
      showToast('success', `${channelType} content generated successfully!`);

    } catch (error: any) {
      console.error('[TERMINAL] ❌ Error generating channel content:', error);
      setGenerationStatus(null);

      // Check if error is from DB fetch
      if (error.message && error.message.includes('Strategy not found')) {
        showToast('error', 'Strategy not found — the campaign may have been deleted. Please reload or select a different campaign.');
      } else if (error.message && (error.message.includes('fetch') || error.message.includes('network'))) {
        showToast('error', `Network error while generating ${channelType} content. Check your connection and try again.`);
      } else {
        showToast('error', `Failed to generate ${channelType} content: ${error.message || 'Unknown error'}`);
      }
    }
  };

  // ─── Callback Handlers (replaces window.* globals to prevent XSS) ────────
  const handleSelectTone = useCallback((toneId: string) => {
    const options = stateRef.current.brand_tone_options?.brand_tone_options || stateRef.current.brand_tone_options;
    const selected = Array.isArray(options) ? options.find((t: any) => t.tone_id === toneId || t.name === toneId) : null;
    if (selected) {
      selectToneAndGenerate(selected);
    }
  }, []);

  const handleCheckpointContinue = useCallback(() => {
    // Block progression if any agents produced null output in the current phase
    const findFailedAgents = (outputs: Record<string, any>): string[] =>
      Object.entries(outputs)
        .filter(([, v]) => v === null || v === undefined)
        .map(([k]) => k);

    if (Object.keys(stateRef.current.phase_3_outputs).length > 0) {
      const failed = findFailedAgents(stateRef.current.phase_3_outputs);
      if (failed.length > 0) {
        showToast('error', `${failed.length} agent(s) failed: ${failed.join(', ')}. Please retry them before proceeding.`);
        return;
      }
      proceedToCompilation();
    } else if (Object.keys(stateRef.current.phase_2_outputs).length > 0) {
      const failed = findFailedAgents(stateRef.current.phase_2_outputs);
      if (failed.length > 0) {
        showToast('error', `${failed.length} agent(s) failed: ${failed.join(', ')}. Please retry them before proceeding.`);
        return;
      }
      proceedToTactics();
    } else if (Object.keys(stateRef.current.phase_1_outputs).length > 0) {
      const failed = findFailedAgents(stateRef.current.phase_1_outputs);
      if (failed.length > 0) {
        showToast('error', `${failed.length} agent(s) failed: ${failed.join(', ')}. Please retry them before proceeding.`);
        return;
      }
      proceedToStrategy();
    }
  }, []);

  const handleCheckpointAdjust = useCallback(() => setView('input'), []);

  // ─── Sprint 2: Human Checkpoint Handlers ─────────────────────────────────

  /** CP1: Research Validation submitted → save feedback, apply corrections to product_intelligence, clear sub-checkpoint */
  const handleCP1Submit = useCallback((feedback: ResearchValidationFeedback) => {
    console.log('[CP1] Research Validation submitted:', feedback);
    setSharedState(prev => {
      // Sprint 4: Apply CP1 corrections (remove/add competitors, audience corrections)
      // back into product_intelligence and phase_1_outputs so Phase 2 sees corrected data.
      const withFeedback = {
        ...prev,
        checkpoint_feedback: {
          ...prev.checkpoint_feedback,
          checkpoint_1: feedback,
        } as CheckpointFeedbackCollection,
      };
      const corrected = applyCP1CorrectionsToState(withFeedback);
      console.log('[CP1] Corrections applied to product_intelligence and competitor outputs');
      return corrected;
    });
    setActiveSubCheckpoint(null);
  }, []);

  /** CP2: Positioning Approved → advance to CP3 (Message Approval) */
  const handleCP2Approve = useCallback((feedback: PositioningApprovalFeedback) => {
    console.log('[CP2] Positioning Approved:', feedback);
    setSharedState(prev => ({
      ...prev,
      checkpoint_feedback: {
        ...prev.checkpoint_feedback,
        checkpoint_2: feedback,
      } as CheckpointFeedbackCollection,
    }));
    setActiveSubCheckpoint('message_approval');
  }, []);

  /** CP2: User requests positioning regeneration → re-run Phase 2 with correction note */
  const handleCP2Regenerate = useCallback((note: string) => {
    console.log('[CP2] Positioning Regeneration requested:', note);
    setActiveSubCheckpoint(null);
    // Re-run Phase 2 with the correction note injected as extra context
    // For now navigate back to processing and re-run
    proceedToStrategy();
  }, []);

  /** CP3: Message Approval submitted → save feedback (updates Specificity Pack + FeedbackMemory), clear sub-checkpoint → show Phase 2 data review */
  const handleCP3Submit = useCallback((feedback: MessageApprovalFeedback) => {
    console.log('[CP3] Message Approval submitted:', feedback);
    console.log('[CP3] Starred messages (mandatory in Specificity Pack):', feedback.starred_messages);
    console.log('[CP3] Flagged messages (banned angles):', feedback.flagged_messages);

    // Sprint 4: compute updated memory BEFORE setSharedState so we can persist it too
    const updatedMemory = updateFeedbackMemory(stateRef.current.feedback_memory, {
      mandatory_angles: feedback.starred_messages,
      banned_angles: feedback.flagged_messages,
      ...(feedback.missing_message_note
        ? { tone_shift_note: `Missing angle flagged at CP3: ${feedback.missing_message_note}` }
        : {}),
    });

    setSharedState(prev => ({
      ...prev,
      feedback_memory: updatedMemory,
      checkpoint_feedback: {
        ...prev.checkpoint_feedback,
        checkpoint_3: feedback,
      } as CheckpointFeedbackCollection,
    }));

    // Persist checkpoint feedback + feedback memory to DB
    if (currentStrategyId) {
      const updatedFeedback = {
        ...(stateRef.current.checkpoint_feedback ?? {}),
        checkpoint_3: feedback,
      };
      authDb.strategies.update(currentStrategyId, {
        checkpoint_feedback: updatedFeedback,
        feedback_memory: updatedMemory,
      }).catch(console.warn);
    }
    setActiveSubCheckpoint(null);
  }, [currentStrategyId]);

  /** CP4: Content Batch Review submitted → AI-analyze starred posts → build StyleReference → update FeedbackMemory → proceed to roadmap */
  const handleCP4Submit = useCallback(async (feedback: ContentBatchReviewFeedback) => {
    if (cp4SubmittingRef.current) return;
    cp4SubmittingRef.current = true;
    console.log('[CP4] Content Batch Review submitted:', feedback);

    // Sprint 4: AI-analyze starred vs flagged posts to extract real voice patterns
    const currentState = stateRef.current;
    const allContent: any[] = currentState.execution_layer?.daily_content ?? [];

    const starredPosts = allContent.filter((p: any) =>
      feedback.starred_post_ids.includes(p.id ?? p.post_id ?? '')
    );
    const flaggedPosts = allContent.filter((p: any) =>
      feedback.flagged_post_ids.includes(p.id ?? p.post_id ?? '')
    );

    console.log('[CP4] Running AI analysis on', starredPosts.length, 'starred posts and', flaggedPosts.length, 'flagged posts...');
    let styleRef;
    try {
      styleRef = await analyzeStarredPosts(
        starredPosts,
        flaggedPosts,
        feedback.free_text_feedback,
        currentState
      );
      console.log('[CP4] StyleReference built:', styleRef.common_voice_patterns.length, 'patterns found, hook_style:', styleRef.hook_style);
    } catch (e) {
      console.warn('[CP4] analyzeStarredPosts failed, using fallback:', e);
      styleRef = {
        starred_post_count: feedback.starred_post_ids.length,
        common_voice_patterns: [],
        hook_style: '',
        tone_descriptors: [],
        avoid_patterns: [],
        raw_feedback: feedback.free_text_feedback,
      };
    }

    // Sprint 4: compute updated memory BEFORE setSharedState so we can persist it
    const cp4Memory = updateFeedbackMemory(stateRef.current.feedback_memory, {
      starred_post_ids: feedback.starred_post_ids,
      style_patterns: styleRef.common_voice_patterns,
      hook_style: styleRef.hook_style || stateRef.current.feedback_memory?.hook_style,
      ...(feedback.free_text_feedback
        ? { tone_shift_note: feedback.free_text_feedback }
        : {}),
      week_number: 1,
      week_starred_ids: feedback.starred_post_ids,
      week_flagged_ids: feedback.flagged_post_ids,
      week_feedback_notes: feedback.free_text_feedback,
      week_style_patterns: styleRef.common_voice_patterns,
    });

    setSharedState(prev => ({
      ...prev,
      feedback_memory: cp4Memory,
      checkpoint_feedback: {
        ...prev.checkpoint_feedback,
        checkpoint_4: feedback,
        style_reference: styleRef,
      } as CheckpointFeedbackCollection,
    }));

    if (currentStrategyId) {
      const updatedFeedback = {
        ...(stateRef.current.checkpoint_feedback ?? {}),
        checkpoint_4: feedback,
        style_reference: styleRef,
      };
      authDb.strategies.update(currentStrategyId, {
        checkpoint_feedback: updatedFeedback,
        feedback_memory: cp4Memory,
      }).catch(console.warn);
    }
    setActiveSubCheckpoint(null);
    console.log('[CP4] Proceeding to 360° roadmap...');
    try {
      await generate360Roadmap();
    } finally {
      cp4SubmittingRef.current = false;
    }
  }, [currentStrategyId]);

  const handleApproveDownload = useCallback(async () => {
    if (!localStorage.getItem('marketmind_latest_strategy')) {
      saveStrategyToLocal({
        userInput: stateRef.current.user_input,
        finalPlan: stateRef.current.final_plan,
        executionLayer: stateRef.current.execution_layer,
        selectedTone: stateRef.current.selected_tone
      });
    }
    await generate360Roadmap();
  }, []);

  const handleChangeTone = useCallback(() => {
    navigateToView('tone_selection');
  }, []);

  // ─── Debug Effect ─────────────────────────────────────────────────────────
  useEffect(() => {
    console.log('📍 Current view:', view);
    console.log('📊 Has roadmap:', !!sharedState.content_360_roadmap);
    if (sharedState.content_360_roadmap) {
      console.log('Roadmap sections:', Object.keys(sharedState.content_360_roadmap));
    }
    
    // Alert if we're looping back to tone_selection unexpectedly
    if (view === 'tone_selection' && sharedState.execution_layer?.daily_content) {
      console.warn('⚠️ WARNING: Looped back to tone_selection after execution completed!');
      console.warn('This should not happen. Check for auto-triggered callbacks.');
    }
  }, [view, sharedState.content_360_roadmap]);

  // ─── Content Generation Functions ────────────────────────────────────────
  // Declared after all hooks/effects but before early returns so that
  // useEffect callbacks can safely reference them on every render.

  const generateDailyContentIncremental = async (sessionId?: string, assertActive?: (step: string) => void) => {
    const totalDays = 7;
    const completedDays: any[] = [];

    setSharedState(prev => ({
      ...prev,
      daily_content_progress: {
        current_day: 1,
        completed_days: [],
        is_generating: true
      }
    }));

    setView('generatingDaily');

    for (let day = 1; day <= totalDays; day++) {
      assertActive?.(`daily-content-day-${day}-start`);
      setSharedState(prev => ({
        ...prev,
        daily_content_progress: {
          current_day: day,
          completed_days: completedDays,
          is_generating: true
        }
      }));

      try {
        const dayContent = await runAgent('SINGLE_DAY_CONTENT', {
          ...stateRef.current,
          day_number: day,
          previous_days: completedDays,
          selected_tone: stateRef.current.selected_tone,
          final_plan: {
            // Include consolidated plan
            ...stateRef.current.final_plan,
            // Also include individual phase outputs for comprehensive access
            phase_1_outputs: stateRef.current.phase_1_outputs,
            phase_2_outputs: stateRef.current.phase_2_outputs,
            phase_3_outputs: stateRef.current.phase_3_outputs,
            // Include product snapshot for website scraping data
            product_snapshot: stateRef.current.product_snapshot
          }
        });

        assertActive?.(`daily-content-day-${day}-done`);
        completedDays.push(dayContent);

        setSharedState(prev => ({
          ...prev,
          daily_content_progress: {
            current_day: day,
            completed_days: [...completedDays],
            is_generating: true
          }
        }));

        await new Promise(resolve => setTimeout(resolve, 1500));

      } catch (error: any) {
        if (error?.message?.startsWith('ANALYSIS_CANCELLED')) throw error;
        console.error(`Error generating day ${day}:`, error);
        navigateToView('error');
        setErrorMessage(`Failed to generate Day ${day} content. Please try again.`);
        return null;
      }
    }
    
    setSharedState(prev => ({
      ...prev,
      execution_layer: {
        ...prev.execution_layer,
        daily_content: {
          week_1_content_calendar: completedDays
        }
      },
      daily_content_progress: {
        current_day: totalDays,
        completed_days: completedDays,
        is_generating: false
      }
    }));
    
    console.log('All 7 days generated! Waiting 5 seconds before continuing...');
    await new Promise(resolve => setTimeout(resolve, 5000));
    
    return completedDays;
  };

  // ─── Campaign Loading & Orchestration ────────────────────────────────────
  const loadExistingCampaign = async (campaignId: string) => {
    try {
      console.log('📂 Loading existing campaign:', campaignId);
      
      // Load campaign from database
      const campaign = await authDb.strategies.getById(campaignId);
      
      if (!campaign) {
        console.error('❌ Campaign not found:', campaignId);
        alert('Campaign not found');
        return;
      }
      
      console.log('✅ Campaign loaded:', campaign.strategy_name);
      console.log('📊 Campaign status:', campaign.status);
      console.log('🗓️ Has roadmap?', !!campaign.content_360_roadmap);
      console.log('📋 Has final_plan?', !!campaign.final_plan);
      console.log('📊 Phase outputs:', {
        phase_1: Object.keys(campaign.phase_1_outputs || {}).length,
        phase_2: Object.keys(campaign.phase_2_outputs || {}).length,
        phase_3: Object.keys(campaign.phase_3_outputs || {}).length
      });
      console.log('📊 Phase 1 keys:', Object.keys(campaign.phase_1_outputs || {}));
      console.log('📊 Phase 2 keys:', Object.keys(campaign.phase_2_outputs || {}));
      console.log('📊 Phase 3 keys:', Object.keys(campaign.phase_3_outputs || {}));
      
      // Restore state from campaign
      const loadedState: SharedState = {
        user_input: campaign.user_input,
        product_snapshot: null,
        phase_1_outputs: campaign.phase_1_outputs || {},
        phase_2_outputs: campaign.phase_2_outputs || {},
        phase_3_outputs: campaign.phase_3_outputs || {},
        final_plan: campaign.final_plan,
        brand_tone_options: campaign.brand_tone_options,
        selected_tone: campaign.selected_tone,
        execution_layer: campaign.execution_layer,
        daily_content_progress: campaign.daily_content_progress,
        content_360_roadmap: campaign.content_360_roadmap,
        generated_content: {}
      };
      
      setSharedState(loadedState);
      stateRef.current = loadedState;

      // CRITICAL: Set lastInputData from DB so processing page can use it
      if (campaign.user_input) {
        console.log('📋 Setting lastInputData from saved campaign user_input');
        setLastInputData(campaign.user_input);
      }

      // Restore agent completion statuses based on saved data
      console.log('🔄 Restoring agent completion statuses...');
      const updatedAgents = [...INITIAL_AGENTS];

      // Mark Orchestrator as completed if we have phase data
      if (campaign.phase_1_outputs || campaign.phase_2_outputs || campaign.phase_3_outputs) {
        const orchestratorIdx = updatedAgents.findIndex(a => a.id === AgentID.ORCHESTRATOR);
        if (orchestratorIdx !== -1) {
          updatedAgents[orchestratorIdx] = {
            ...updatedAgents[orchestratorIdx],
            status: 'completed',
            output: loadedState.product_snapshot || 'Completed'
          };
        }
      }

      // Mark phase agents as completed using shared constants
      const phaseConfigs = [
        { outputs: campaign.phase_1_outputs, agentIds: PHASE_1_AGENT_IDS, label: 'Phase 1' },
        { outputs: campaign.phase_2_outputs, agentIds: PHASE_2_AGENT_IDS, label: 'Phase 2' },
        { outputs: campaign.phase_3_outputs, agentIds: PHASE_3_AGENT_IDS, label: 'Phase 3' },
      ];

      for (const { outputs, agentIds, label } of phaseConfigs) {
        if (outputs && Object.keys(outputs).length > 0) {
          agentIds.forEach(agentId => {
            const key = AGENT_KEY_MAP[agentId];
            if (outputs[key]) {
              const idx = updatedAgents.findIndex(a => a.id === agentId);
              if (idx !== -1) {
                updatedAgents[idx] = {
                  ...updatedAgents[idx],
                  status: 'completed',
                  output: outputs[key]
                };
              }
            }
          });
          logger.debug(`${label} agents marked as completed`);
        }
      }

      // Mark final compilation as completed if final_plan exists
      if (campaign.final_plan) {
        const compilationIdx = updatedAgents.findIndex(a => a.id === 'final_compilation');
        if (compilationIdx !== -1) {
          updatedAgents[compilationIdx] = {
            ...updatedAgents[compilationIdx],
            status: 'completed',
            output: campaign.final_plan
          };
        }
        console.log('✅ Final compilation marked as completed');
      }

      // Mark execution layer agents as completed if data exists
      if (campaign.selected_tone) {
        const toneIdx = updatedAgents.findIndex(a => a.id === AgentID.BRAND_TONE_CURATOR);
        if (toneIdx !== -1) {
          updatedAgents[toneIdx] = {
            ...updatedAgents[toneIdx],
            status: 'completed',
            output: campaign.brand_tone_options
          };
        }
      }

      if (campaign.execution_layer?.daily_content) {
        const schedulerIdx = updatedAgents.findIndex(a => a.id === AgentID.DAILY_CONTENT_SCHEDULER);
        if (schedulerIdx !== -1) {
          updatedAgents[schedulerIdx] = {
            ...updatedAgents[schedulerIdx],
            status: 'completed',
            output: campaign.execution_layer.daily_content
          };
        }
      }

      setAgents(updatedAgents);
      console.log('✅ Agent statuses restored successfully');

      // IMPORTANT: Navigate to appropriate view IMMEDIATELY based on campaign data
      // that is already available. Do NOT wait for the content DB query below,
      // as that creates a race condition where the async completion overrides
      // the user's tab navigation (e.g., clicking "Content Calendar" gets reset
      // back to "Campaign HQ" when the content query finally resolves).
      if (campaign.status === 'completed' || campaign.content_360_roadmap) {
        console.log('🎯 ✅ Campaign has roadmap/content - Going to COMMAND CENTER');
        setCommandCenterTab('dashboard');
        navigateToView('command_center');
      } else if (campaign.final_plan) {
        console.log('📋 Campaign has final plan, showing checkpoint');
        navigateToView('checkpoint');
      } else if (campaign.phase_3_outputs && Object.keys(campaign.phase_3_outputs).length > 0) {
        console.log('📊 Phase 3 completed, showing tactics checkpoint');
        navigateToView('checkpoint');
      } else if (campaign.phase_2_outputs && Object.keys(campaign.phase_2_outputs).length > 0) {
        console.log('📊 Phase 2 completed, showing strategy checkpoint');
        navigateToView('checkpoint');
      } else if (campaign.phase_1_outputs && Object.keys(campaign.phase_1_outputs).length > 0) {
        console.log('📊 Phase 1 completed, showing research checkpoint');
        navigateToView('checkpoint');
      } else if (campaign.user_input) {
        console.log('[TERMINAL] 📝 Campaign has user_input but no phase outputs');
        console.log('[TERMINAL] ⚠️ NOT auto-resuming orchestration - user must manually trigger if needed');
        navigateToView('checkpoint');
      } else {
        console.log('📝 Campaign has no data, redirecting to input form');
        navigateToView('input');
      }

      // BACKGROUND: Check for generated content in Supabase.
      // This runs AFTER navigation has already been decided above,
      // so it won't override the user's tab selection.
      try {
        const content = await authDb.content.getByStrategy(campaignId);
        const hasGeneratedContent = content && content.length > 0;
        console.log('📊 Has generated content in DB?', hasGeneratedContent, `(${content?.length || 0} items)`);

        // If no roadmap but has content, create a minimal roadmap structure
        // and update React state properly (not mutating the already-set object)
        if (hasGeneratedContent && !campaign.content_360_roadmap) {
          console.log('🛠️ Creating minimal roadmap from existing content...');
          const minimalRoadmap = {
            social_media: [
              { channel_name: 'Instagram', content_suggestions: [] },
              { channel_name: 'LinkedIn', content_suggestions: [] },
              { channel_name: 'Twitter', content_suggestions: [] },
              { channel_name: 'YouTube', content_suggestions: [] }
            ],
            owned_media: [
              { channel_name: 'Blog', content_suggestions: [] },
              { channel_name: 'Email Marketing', content_suggestions: [] }
            ],
            paid_media: [],
            lifecycle: [],
            earned_media: [],
            measurement: { channel_name: 'Analytics', content_suggestions: [] }
          };
          // Update state properly via setSharedState instead of mutating the object
          setSharedState(prev => ({ ...prev, content_360_roadmap: minimalRoadmap as any }));
          console.log('✅ Minimal roadmap created and state updated');

          // Navigate to command center if we weren't already there
          // (e.g., campaign wasn't completed but had generated content)
          // Don't reset commandCenterTab - the user may have already navigated
          navigateToView('command_center');
        }
      } catch (err) {
        console.log('⚠️ Could not check for generated content:', err);
      }
    } catch (error) {
      console.error('❌ Failed to load campaign:', error);
      alert('Failed to load campaign: ' + error);
    }
  };

  // Resume orchestration for an existing campaign (loaded from DB)
  const resumeOrchestration = async (input: UserInput, existingStrategyId: string) => {
    if (orchestrationRunningRef.current) {
      console.log('[TERMINAL] ⚠️ Orchestration already running, skipping resume');
      return;
    }
    // Mint a new session token so any stale async work from a previous brand stops
    const sessionId = `s${Date.now()}`;
    analysisSessionRef.current = sessionId;
    cancelToken.cancelled = false;  // Reset global cancel flag for fresh run
    orchestrationRunningRef.current = true;
    console.log('[TERMINAL] 🔄 Resuming orchestration for existing campaign:', existingStrategyId);
    console.log('[TERMINAL] 📋 Using saved user_input:', input.brand_name || input.product?.name);

    // Use the existing strategy ID - do NOT create a new one
    const strategyIdRef = existingStrategyId;
    setCurrentStrategyId(existingStrategyId);

    // Store input data for potential retry
    setLastInputData(input);

    // FIX: Load existing phase outputs from DB before resuming
    // Do NOT overwrite with empty objects
    console.log('[TERMINAL] 📥 Loading existing phase outputs from DB before resume...');
    let existingPhaseOutputs = {
      phase_1_outputs: {},
      phase_2_outputs: {},
      phase_3_outputs: {},
      final_plan: null
    };
    
    try {
      const campaign = await authDb.strategies.getById(existingStrategyId);
      if (campaign) {
        existingPhaseOutputs = {
          phase_1_outputs: campaign.phase_1_outputs || {},
          phase_2_outputs: campaign.phase_2_outputs || {},
          phase_3_outputs: campaign.phase_3_outputs || {},
          final_plan: campaign.final_plan || null
        };
        console.log('[TERMINAL] ✅ Existing phase outputs loaded:', {
          phase_1_keys: Object.keys(existingPhaseOutputs.phase_1_outputs).length,
          phase_2_keys: Object.keys(existingPhaseOutputs.phase_2_outputs).length,
          phase_3_keys: Object.keys(existingPhaseOutputs.phase_3_outputs).length
        });
      }
    } catch (err) {
      console.error('[TERMINAL] ⚠️ Could not load existing phase outputs:', err);
    }

    // Don't navigate again - we're already on processing page
    const state: SharedState = {
      user_input: input,
      product_snapshot: null,
      phase_1_outputs: existingPhaseOutputs.phase_1_outputs,  // FIX: Preserve existing data
      phase_2_outputs: existingPhaseOutputs.phase_2_outputs,  // FIX: Preserve existing data
      phase_3_outputs: existingPhaseOutputs.phase_3_outputs,  // FIX: Preserve existing data
      final_plan: existingPhaseOutputs.final_plan  // FIX: Preserve existing data
    };
    setSharedState(state);

    try {
      // Update existing strategy status to in_progress
      console.log('[TERMINAL] 💾 Updating existing strategy status to in_progress...');
      await authDb.strategies.update(existingStrategyId, {
        status: 'in_progress'
      });

      // Run the same orchestration pipeline as startOrchestration
      await runOrchestrationPipeline(input, state, strategyIdRef, sessionId);
    } catch (error: any) {
      if (error?.message?.startsWith('ANALYSIS_CANCELLED')) {
        console.log('[ANALYSIS] Resume pipeline stopped – brand was switched');
        return;
      }
      console.error('[TERMINAL] ❌ Resume orchestration failed:', error);
      setErrorMessage(error?.message || "Orchestration failed.");
      navigateToView('error');
    } finally {
      orchestrationRunningRef.current = false;
    }
  };

  const startOrchestration = async (input: UserInput) => {
    if (orchestrationRunningRef.current) {
      console.log('[TERMINAL] ⚠️ Orchestration already running, skipping start');
      return;
    }
    // Mint a new session – any lingering async pipeline will notice and stop
    const sessionId = `s${Date.now()}`;
    analysisSessionRef.current = sessionId;
    cancelToken.cancelled = false;  // Reset global cancel flag for fresh run
    orchestrationRunningRef.current = true;
    console.log('[TERMINAL] 🚀 Starting orchestration for:', input.brand_name || input.product?.name);

    // Local variable to avoid stale closure on currentStrategyId state
    let strategyIdRef: string | null = currentStrategyId;

    // Store input data for potential retry
    setLastInputData(input);

    navigateToView('processing');
    const state: SharedState = {
      user_input: input,
      product_snapshot: null,
      phase_1_outputs: {},
      phase_2_outputs: {},
      phase_3_outputs: {},
      final_plan: null
    };
    setSharedState(state);

    try {
      // Create strategy in Supabase if brand is selected
      if (selectedBrandId) {
        console.log('💾 Creating strategy in Supabase for brand:', selectedBrandName);

        const campaignName = input.campaign_name || input.product?.name || selectedBrandName || 'New Campaign';

        const newStrategy = await authDb.strategies.create({
          brand_id: selectedBrandId,
          strategy_name: campaignName,
          status: 'in_progress',
          user_input: input,
          phase_1_outputs: {},
          phase_2_outputs: {},
          phase_3_outputs: {}
          // created_by: ANONYMOUS_USER_ID  // Commented out - let it be NULL
        });

        setCurrentStrategyId(newStrategy.id);
        strategyIdRef = newStrategy.id;
        console.log('✅ Strategy created with ID:', newStrategy.id, 'Name:', campaignName);
      }

      // Run the shared orchestration pipeline
      await runOrchestrationPipeline(input, state, strategyIdRef, sessionId);
    } catch (error: any) {
      if (error?.message?.startsWith('ANALYSIS_CANCELLED')) {
        console.log('[ANALYSIS] Pipeline stopped – brand was switched');
        return;
      }
      console.error('❌ Agent failed:', error);
      console.error('Error details:', {
        message: error.message,
        stack: error.stack,
        name: error.name
      });
      setErrorMessage(error?.message || "Market research orchestration failed.");
      navigateToView('error');
    } finally {
      orchestrationRunningRef.current = false;
    }
  };

  // Shared orchestration pipeline used by both startOrchestration and resumeOrchestration
  const runOrchestrationPipeline = async (input: UserInput, state: SharedState, strategyIdRef: string | null, sessionId: string) => {
      // Helper: throw if the session was cancelled (user switched brand)
      const assertActive = (step: string) => {
        if (analysisSessionRef.current !== sessionId) {
          throw new Error(`ANALYSIS_CANCELLED: stopped at ${step}`);
        }
      };

      // STEP 1: Scrape website if URL provided
      console.log('🌍 ============================================');
      console.log('🌍 STEP 1: WEBSITE SCRAPING');
      console.log('🌍 ============================================');

      let scrapedData = null;
      let websiteWarning = null;

      if (input.product?.url && input.product.url.trim() !== '') {
        console.log('🌐 Website URL provided:', input.product.url);
        console.log('🔍 Starting website scraping...');

        updateAgent(AgentID.ORCHESTRATOR, { status: 'running', output: 'Scraping website for product information...' });

        try {
          scrapedData = await scrapeWebsite(input.product.url);

          if (scrapedData.success) {
            console.log('✅ Website scraped successfully!');
            console.log('📊 Extracted data:');
            console.log('  - Product features:', scrapedData.extracted_info.product_features.length);
            console.log('  - Value propositions:', scrapedData.extracted_info.value_propositions.length);
            console.log('  - USPs:', scrapedData.extracted_info.unique_selling_points.length);
            console.log('  - Target audience hints:', scrapedData.extracted_info.target_audience_hints.length);

            // Save scraped data to database
            if (currentStrategyId) {
              try {
                await authDb.websiteScraping.create({
                  strategy_id: currentStrategyId,
                  brand_id: selectedBrandId || '',
                  url: scrapedData.url,
                  success: scrapedData.success,
                  page_title: scrapedData.metadata.title,
                  meta_description: scrapedData.metadata.description,
                  meta_keywords: Array.isArray(scrapedData.metadata.keywords) 
                    ? scrapedData.metadata.keywords.join(', ') 
                    : scrapedData.metadata.keywords,
                  og_title: scrapedData.metadata.og_title,
                  og_description: scrapedData.metadata.og_description,
                  og_image: scrapedData.metadata.og_image,
                  h1_headings: scrapedData.content.headings.h1,
                  h2_headings: scrapedData.content.headings.h2,
                  h3_headings: scrapedData.content.headings.h3,
                  paragraphs: scrapedData.content.paragraphs,
                  internal_links: scrapedData.content.links.internal,
                  external_links: scrapedData.content.links.external,
                  has_nav: scrapedData.structure.hasNav,
                  has_footer: scrapedData.structure.hasFooter,
                  has_blog: scrapedData.structure.hasBlog,
                  has_products: scrapedData.structure.hasProducts,
                  has_pricing: scrapedData.structure.hasPricing,
                  has_about: scrapedData.structure.hasAbout,
                  has_contact: scrapedData.structure.hasContact,
                  product_features: scrapedData.extracted_info.product_features,
                  value_propositions: scrapedData.extracted_info.value_propositions,
                  target_audience_hints: scrapedData.extracted_info.target_audience_hints,
                  company_mission: scrapedData.extracted_info.company_mission,
                  unique_selling_points: scrapedData.extracted_info.unique_selling_points,
                  // Sprint 0: new scraper fields
                  scrape_method: scrapedData.scrape_method,
                  requires_manual_input: scrapedData.requires_manual_input,
                  scrape_layers_attempted: scrapedData.scrape_layers_attempted || [],
                  scored_fields: {
                    product_name: scrapedData.product_name,
                    tagline: scrapedData.tagline,
                    headline: scrapedData.headline,
                    key_features: scrapedData.key_features,
                    pricing_model: scrapedData.pricing_model,
                    target_customer_language: scrapedData.target_customer_language,
                    value_propositions: scrapedData.value_propositions,
                    social_proof: scrapedData.social_proof,
                    brand_voice: scrapedData.brand_voice,
                    social_media_handles: scrapedData.social_media_handles,
                    blog_topics: scrapedData.blog_topics,
                    ctas: scrapedData.ctas
                  }
                });
                console.log('💾 Website scraping data saved to database');
              } catch (dbError) {
                console.error('❌ Failed to save website scraping data:', dbError);
              }
            }

            // Show success message in UI
            updateAgent(AgentID.ORCHESTRATOR, {
              status: 'running',
              output: '✅ Website scraped successfully! Enhanced context available.'
            });
          } else {
            console.warn('⚠️ Website scraping failed:', scrapedData.error);
            websiteWarning = scrapedData.warning || 'Website could not be scraped';

            // Save failed scraping attempt to database
            if (currentStrategyId) {
              try {
                await authDb.websiteScraping.create({
                  strategy_id: currentStrategyId,
                  brand_id: selectedBrandId || '',
                  url: input.product.url,
                  success: false,
                  error: scrapedData.error,
                  warning: scrapedData.warning
                });
                console.log('💾 Failed scraping attempt logged to database');
              } catch (dbError) {
                console.error('❌ Failed to save scraping error:', dbError);
              }
            }

            // Show warning in UI
            updateAgent(AgentID.ORCHESTRATOR, {
              status: 'running',
              output: `⚠️ ${websiteWarning}. Proceeding with manual input...`
            });
          }
        } catch (error) {
          console.error('❌ Website scraping error:', error);
          websiteWarning = 'Website scraping encountered an error';

          updateAgent(AgentID.ORCHESTRATOR, {
            status: 'running',
            output: '⚠️ Website scraping failed. Proceeding with manual input...'
          });
        }

        // Small delay to show scraping status
        await sleep(1000);
      } else {
        console.log('⚠️ No website URL provided');
        websiteWarning = 'No website URL provided';
        updateAgent(AgentID.ORCHESTRATOR, {
          status: 'running',
          output: '⚠️ No website URL provided. Using manual input only...'
        });
        await sleep(1000);
      }

      // STEP 1.5: Store scraped data in SharedState and persist to Supabase
      assertActive('step-1.5-scrape');
      if (scrapedData) {
        state.scraped_website_data = scrapedData;
        setSharedState({ ...state });
        if (currentStrategyId) {
          try {
            await authDb.strategies.update(currentStrategyId, { scraped_website_data: scrapedData });
          } catch (e: any) {
            console.warn('⚠️ Failed to persist scraped_website_data:', e.message);
          }
        }
      }

      // STEP 1.6: Run Product Intelligence agent (Phase 0)
      // Synthesizes scrape + intake into a structured dossier before any strategy work
      if (scrapedData?.success || input.product?.url) {
        console.log('🧠 ============================================');
        console.log('🧠 STEP 1.6: PRODUCT INTELLIGENCE AGENT (Phase 0)');
        console.log('🧠 ============================================');
        try {
          updateAgent(AgentID.ORCHESTRATOR, { status: 'running', output: 'Building Product Intelligence dossier...' });
          const intelligenceDossier = await runAgent(AgentID.PRODUCT_INTELLIGENCE, state);
          assertActive('step-1.6-product-intel');
          state.product_intelligence = intelligenceDossier;
          setSharedState({ ...state });
          console.log('✅ Product Intelligence dossier created');
          if (currentStrategyId) {
            try {
              await authDb.strategies.update(currentStrategyId, { product_intelligence: intelligenceDossier });
            } catch (e: any) {
              console.warn('⚠️ Failed to persist product_intelligence:', e.message);
            }
          }
        } catch (e: any) {
          console.warn('⚠️ Product Intelligence agent failed (non-critical):', e.message);
          // Non-critical — continue without dossier
        }
      }

      // STEP 2: Run Orchestrator with enhanced context
      console.log('🚀 ============================================');
      console.log('🚀 STEP 2: ORCHESTRATOR AGENT');
      console.log('🚀 ============================================');
      console.log('🚀 Starting Orchestrator with enhanced context...');

      updateAgent(AgentID.ORCHESTRATOR, { status: 'running', output: 'Analyzing product and creating snapshot...' });

      // Create enhanced input for orchestrator
      const enhancedInput = {
        ...input,
        scraped_website_context: scrapedData ? formatScrapedDataForAI(scrapedData) : null,
        website_scraping_status: scrapedData?.success ? 'success' : 'failed',
        website_warning: websiteWarning
      };

      // Update state with enhanced input
      state.user_input = enhancedInput;

      const snapshot: ProductSnapshot = await runAgent(AgentID.ORCHESTRATOR, state);
      assertActive('step-2-orchestrator');

      // Attach scraped data to snapshot for use by other agents
      if (scrapedData) {
        snapshot.website_scraped_data = scrapedData;
      }

      state.product_snapshot = snapshot;
      setSharedState({ ...state });
      updateAgent(AgentID.ORCHESTRATOR, { status: 'completed', output: snapshot });
      console.log('✅ Orchestrator completed with', scrapedData?.success ? 'enhanced website context' : 'manual input only');

      // Run Phase 1 agents sequentially to avoid rate limiting (429 errors)
      logger.debug('Running Phase 1 agents sequentially...');

      for (const id of PHASE_1_AGENT_IDS) {
        assertActive(`phase-1-start-${id}`);
        logger.debug(`Starting Phase 1 agent: ${id}`);
        updateAgent(id, { status: 'running' });
        try {
          const res = await runAgent(id, state);
          assertActive(`phase-1-done-${id}`);
          const key = AGENT_KEY_MAP[id] || id;
          state.phase_1_outputs[key] = res;
          setSharedState({ ...state });
          updateAgent(id, { status: 'completed', output: res });
          // Save partial results to DB as each agent completes
          if (strategyIdRef && Object.keys(state.phase_1_outputs).length > 0) {
            const phase1Update: Partial<import('./src/config/supabase').Strategy> = {
              phase_1_outputs: { ...state.phase_1_outputs },
            };
            // Sprint 4: Also persist psychological_profile as a top-level column for direct DB access
            if (state.psychological_profile) {
              phase1Update.psychological_profile = state.psychological_profile;
            }
            await authDb.strategies.update(strategyIdRef, phase1Update);
          }
        } catch (e: any) {
          console.error(`Agent ${id} failed:`, e.message);
          updateAgent(id, { status: 'error', error: e.message });
          state.phase_1_outputs[AGENT_KEY_MAP[id] || id] = null;
          // Persist the failed state so the DB reflects which agents ran (even if null)
          if (strategyIdRef) {
            await authDb.strategies.update(strategyIdRef, {
              phase_1_outputs: { ...state.phase_1_outputs }
            }).catch(dbErr => console.error('Failed to persist error state to DB:', dbErr));
          }
        }

        await sleep(5000);
      }
      assertActive('phase-1-complete');
      setSharedState({ ...state });
      setCurrentPhase('phase1');

      const renderSuccess = await triggerUIRender(state.phase_1_outputs, "Phase 1 Research Summary Checkpoint");
      if (!renderSuccess) {
        console.log('Proceeding to checkpoint without rendered HTML');
      }
      // Sprint 2: Show Research Validation checkpoint before regular Phase 1 review
      assertActive('phase-1-navigate');
      setActiveSubCheckpoint('research_validation');
      navigateToView('checkpoint');
  };

  // ─── Early Returns ────────────────────────────────────────────────────────
  // Placed after all function declarations so that useEffect callbacks (which
  // fire after the first render) can safely reference those functions even when
  // the initial render exits early due to auth state.

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 text-lg">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <LandingPage
        onGetStarted={() => {
          navigate('/brands');
        }}
      />
    );
  }

  // ─── Render ───────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-slate-50 pb-12">
      {/* Generation status banner — shows real-time AI progress to the user */}
      {generationStatus && (
        <div style={{
          position: 'fixed',
          bottom: '80px',
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 9998,
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          background: generationStatus.type === 'warning' ? '#FFFBEB'
            : generationStatus.type === 'error' ? '#FEF2F2'
            : '#EFF6FF',
          border: `1.5px solid ${
            generationStatus.type === 'warning' ? '#FCD34D'
            : generationStatus.type === 'error' ? '#FCA5A5'
            : '#93C5FD'
          }`,
          borderRadius: '10px',
          padding: '10px 18px',
          boxShadow: '0 4px 20px rgba(0,0,0,0.12)',
          maxWidth: '480px',
          whiteSpace: 'nowrap',
        }}>
          {/* Spinner for in-progress states */}
          {generationStatus.type === 'info' && (
            <svg
              style={{ width: 18, height: 18, animation: 'spin 1s linear infinite', flexShrink: 0 }}
              viewBox="0 0 24 24" fill="none"
            >
              <circle cx="12" cy="12" r="10" stroke="#93C5FD" strokeWidth="3" />
              <path d="M12 2 A10 10 0 0 1 22 12" stroke="#2563EB" strokeWidth="3" strokeLinecap="round" />
              <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
            </svg>
          )}
          {generationStatus.type === 'warning' && (
            <span style={{ color: '#D97706', fontWeight: 800, fontSize: 15, flexShrink: 0 }}>!</span>
          )}
          <span style={{
            fontSize: '13px',
            fontWeight: 600,
            color: generationStatus.type === 'warning' ? '#92400E'
              : generationStatus.type === 'error' ? '#991B1B'
              : '#1E40AF',
          }}>
            {generationStatus.message}
          </span>
        </div>
      )}
      <nav className="bg-white border-b border-slate-200 px-8 py-4 sticky top-0 z-[100] shadow-sm">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div
            className="flex items-center space-x-3 cursor-pointer"
            onClick={() => { cancelCurrentAnalysis(); navigateToView('brand_selection'); }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                cancelCurrentAnalysis();
                navigateToView('brand_selection');
              }
            }}
            tabIndex={0}
            role="button"
            aria-label="Go to home"
            style={{ transition: 'opacity 0.2s' }}
            onMouseEnter={(e) => { e.currentTarget.style.opacity = '0.8'; }}
            onMouseLeave={(e) => { e.currentTarget.style.opacity = '1'; }}
          >
            <div className="bg-indigo-600 w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-lg shadow-indigo-200">
              <i className="fas fa-brain"></i>
            </div>
            <h1 className="text-xl font-black text-slate-900 tracking-tight uppercase">MarketMind <span className="text-indigo-600">Pro V2.1</span></h1>
          </div>
          {(view === 'roadmap_360' || view === 'master_calendar' || view === 'command_center' || view === 'error') && (
            <button onClick={() => window.location.reload()} className="text-indigo-600 font-bold text-sm bg-indigo-50 px-4 py-2 rounded-lg hover:bg-indigo-100 transition">
              New Analysis
            </button>
          )}
          {(view === 'input' || view === 'processing' || view === 'checkpoint' || view === 'tone_selection') && selectedBrandName && (
            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                onClick={() => {
                  // Cancel any in-flight analysis before navigating away
                  if (orchestrationRunningRef.current) {
                    cancelCurrentAnalysis();
                  }
                  navigateToView('brand_dashboard');
                }}
                className="text-indigo-600 font-bold text-sm bg-indigo-50 px-4 py-2 rounded-lg hover:bg-indigo-100 transition"
              >
                ← Back to {selectedBrandName}
              </button>
              {sharedState.product_snapshot?.website_scraped_data && (
                <button
                  onClick={() => setShowScrapingModal(true)}
                  className="text-emerald-600 font-bold text-sm bg-emerald-50 px-4 py-2 rounded-lg hover:bg-emerald-100 transition"
                >
                  🌐 View Website Data
                </button>
              )}
              {(sharedState.user_input || lastInputData) && (
                <button
                  onClick={() => setShowIntakeFormModal(true)}
                  className="text-blue-600 font-bold text-sm bg-blue-50 px-4 py-2 rounded-lg hover:bg-blue-100 transition"
                >
                  📋 View Intake Form
                </button>
              )}
            </div>
          )}
        </div>
      </nav>

      {/* ── Brand / Strategy Context Ribbon ────────────────────────────────── */}
      {/* Always visible when user is inside a brand/campaign to prevent confusion */}
      {(selectedBrandName || sharedState.user_input?.brand_name) && view !== 'brand_selection' && (
        <div style={{
          background: 'linear-gradient(90deg,#1E1B4B,#312E81)',
          padding: '7px 24px',
          display: 'flex',
          alignItems: 'center',
          gap: 0,
          borderBottom: '2px solid #4338CA',
          fontSize: 12,
          overflowX: 'auto',
          whiteSpace: 'nowrap',
        }}>
          {/* Brand */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginRight: 20 }}>
            <div style={{ width: 7, height: 7, borderRadius: '50%', background: '#A5B4FC', flexShrink: 0 }} />
            <span style={{ color: 'rgba(165,180,252,0.7)', fontWeight: 600 }}>Brand:</span>
            <span style={{ color: 'white', fontWeight: 800 }}>
              {selectedBrandName || sharedState.user_input?.brand_name}
            </span>
          </div>

          {/* Divider */}
          <div style={{ width: 1, height: 16, background: 'rgba(99,102,241,0.4)', marginRight: 20 }} />

          {/* Campaign / Strategy */}
          {(sharedState.user_input?.campaign_name || sharedState.user_input?.product?.name) && (
            <>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginRight: 20 }}>
                <span style={{ color: 'rgba(165,180,252,0.7)', fontWeight: 600 }}>Campaign:</span>
                <span style={{ color: 'white', fontWeight: 700 }}>
                  {sharedState.user_input?.campaign_name || sharedState.user_input?.product?.name}
                </span>
              </div>
              <div style={{ width: 1, height: 16, background: 'rgba(99,102,241,0.4)', marginRight: 20 }} />
            </>
          )}

          {/* Current Phase */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginRight: 20 }}>
            <span style={{ color: 'rgba(165,180,252,0.7)', fontWeight: 600 }}>Stage:</span>
            <span style={{ color: '#A5B4FC', fontWeight: 700 }}>
              {view === 'input' && 'Intake Form'}
              {view === 'processing' && `Running Agents (${agents.filter(a => a.status === 'running').length} active)`}
              {view === 'checkpoint' && `Phase Review — ${currentPhase === 'phase1' ? 'Research' : currentPhase === 'phase2' ? 'Strategy' : 'Execution'}`}
              {view === 'tone_selection' && 'Brand Tone Selection'}
              {view === 'execution_generation' && 'Content Generation'}
              {view === 'generatingDaily' && 'Daily Content Generation'}
              {view === 'command_center' && 'Marketing Command Center'}
              {view === 'roadmap_360' && '360° Strategy Roadmap'}
              {view === 'brand_dashboard' && 'Campaign Dashboard'}
            </span>
          </div>

          {/* Objective */}
          {sharedState.user_input?.business?.primary_goal && (
            <>
              <div style={{ width: 1, height: 16, background: 'rgba(99,102,241,0.4)', marginRight: 20 }} />
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ color: 'rgba(165,180,252,0.7)', fontWeight: 600 }}>Goal:</span>
                <span style={{ color: '#C7D2FE', fontWeight: 600, maxWidth: 300, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {sharedState.user_input.business.primary_goal}
                </span>
              </div>
            </>
          )}

          {/* PDF download for completed phases */}
          {(view === 'checkpoint' || view === 'command_center') && (sharedState.phase_1_outputs || sharedState.phase_2_outputs) && (
            <button
              onClick={() => {
                exportFullStrategyPDF(
                  sharedState,
                  selectedBrandName || sharedState.user_input?.brand_name || 'Brand',
                  sharedState.user_input?.campaign_name || sharedState.user_input?.product?.name || '',
                );
              }}
              style={{
                marginLeft: 'auto',
                background: 'rgba(16,185,129,0.15)',
                border: '1px solid rgba(16,185,129,0.4)',
                color: '#10B981',
                padding: '4px 12px',
                borderRadius: 8,
                cursor: 'pointer',
                fontSize: 11,
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                flexShrink: 0,
              }}
            >
              📥 Download Strategy PDF
            </button>
          )}
        </div>
      )}

      {/* Phase Navigator Bar - always visible when in a campaign */}
      {showPhaseNavigator && (
        <PhaseNavigator
          currentPhase={getCurrentPhaseId()}
          completedPhases={getCompletedPhases()}
          onNavigateToPhase={navigateToPhase}
          onRestartPhase={handlePhaseRestart}
          phaseVersions={phaseVersions}
        />
      )}

      <main className="px-6 py-12" style={{ display: 'flex', gap: '0' }}>
        {/* Fixed Workflow Sidebar - visible during strategy creation phases */}
        {(view === 'processing' || view === 'checkpoint' || view === 'tone_selection' || view === 'execution_generation' || view === 'generatingDaily' || view === 'content_preview') && (
          <div style={{
            width: '260px',
            minWidth: '260px',
            background: '#0F172A',
            borderRadius: '20px',
            padding: '24px 0',
            position: 'sticky',
            top: '100px',
            height: 'fit-content',
            maxHeight: 'calc(100vh - 120px)',
            overflowY: 'auto',
            marginRight: '24px',
            boxShadow: '0 8px 32px rgba(15,23,42,0.2)',
            flexShrink: 0,
          }}>
            {/* Brand Info */}
            <div style={{ padding: '0 20px 20px', borderBottom: '1px solid #1E293B' }}>
              <div style={{ fontSize: '10px', fontWeight: '800', color: '#6366F1', letterSpacing: '1.5px', textTransform: 'uppercase', marginBottom: '6px' }}>
                Strategy Builder
              </div>
              <div style={{ fontSize: '14px', fontWeight: '700', color: 'white', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {selectedBrandName || sharedState.user_input?.brand_name || 'New Campaign'}
              </div>
            </div>

            {/* Workflow Steps */}
            <div style={{ padding: '16px 12px' }}>
              {[
                { id: 'intake', label: 'Intake', icon: 'fa-clipboard-list', phase: 'phase0', views: ['input'] },
                { id: 'research', label: 'Research', icon: 'fa-search', phase: 'phase1', views: ['processing'] },
                { id: 'strategy', label: 'Strategy', icon: 'fa-chess', phase: 'phase2', views: ['processing'] },
                { id: 'execution', label: 'Execution Plan', icon: 'fa-tasks', phase: 'phase3', views: ['processing', 'checkpoint'] },
                { id: 'compile', label: 'Compile', icon: 'fa-layer-group', phase: 'phase4', views: ['processing'] },
                { id: 'tone', label: 'Brand Tone', icon: 'fa-palette', phase: 'phase5', views: ['tone_selection'] },
                { id: 'content', label: 'Content Generation', icon: 'fa-magic', phase: 'phase5', views: ['execution_generation', 'generatingDaily'] },
              ].map((step) => {
                const completedPhases = getCompletedPhases();
                const currentPhaseId = getCurrentPhaseId();
                const isCompleted = completedPhases.has(step.phase) && (
                  step.id !== 'tone' || sharedState.selected_tone
                ) && (
                  step.id !== 'content' || sharedState.execution_layer?.daily_content
                );
                const isCurrent = step.views.includes(view) || (
                  view === 'processing' && currentPhaseId === step.phase
                );
                const isActive = isCurrent && !isCompleted;

                return (
                  <div
                    key={step.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      padding: '10px 14px',
                      borderRadius: '10px',
                      marginBottom: '4px',
                      background: isActive ? '#6366F1' : isCompleted ? 'rgba(16,185,129,0.1)' : 'transparent',
                      transition: 'all 0.2s',
                    }}
                  >
                    <div style={{
                      width: '28px',
                      height: '28px',
                      borderRadius: '8px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '12px',
                      background: isCompleted ? '#10B981' : isActive ? 'rgba(255,255,255,0.2)' : '#1E293B',
                      color: isCompleted || isActive ? 'white' : '#64748B',
                      flexShrink: 0,
                    }}>
                      {isCompleted ? (
                        <i className="fas fa-check" />
                      ) : (
                        <i className={`fas ${step.icon}`} />
                      )}
                    </div>
                    <span style={{
                      fontSize: '13px',
                      fontWeight: '600',
                      color: isActive ? 'white' : isCompleted ? '#10B981' : '#94A3B8',
                    }}>
                      {step.label}
                    </span>
                    {isActive && (
                      <div style={{
                        marginLeft: 'auto',
                        width: '8px',
                        height: '8px',
                        borderRadius: '50%',
                        background: '#FCD34D',
                        animation: 'pulse 2s infinite',
                      }} />
                    )}
                  </div>
                );
              })}
            </div>

            {/* Current Status */}
            <div style={{ padding: '16px 20px', borderTop: '1px solid #1E293B', marginTop: '8px' }}>
              <div style={{ fontSize: '11px', fontWeight: '700', color: '#64748B', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '8px' }}>
                Current Status
              </div>
              <div style={{
                fontSize: '13px',
                fontWeight: '600',
                color: '#E2E8F0',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}>
                <div style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  background: view === 'tone_selection' ? '#F59E0B' : '#6366F1',
                  animation: 'pulse 2s infinite',
                }} />
                {view === 'processing' && 'Agents working...'}
                {view === 'checkpoint' && 'Review required'}
                {view === 'tone_selection' && 'Select brand tone'}
                {view === 'execution_generation' && 'Generating content...'}
                {view === 'generatingDaily' && 'Creating daily content...'}
                {view === 'content_preview' && 'Preview ready'}
              </div>
            </div>

            {/* Back button */}
            {selectedBrandName && (
              <div style={{ padding: '12px 12px 0', borderTop: '1px solid #1E293B', marginTop: '8px' }}>
                <button
                  onClick={() => {
                    if (orchestrationRunningRef.current) cancelCurrentAnalysis();
                    navigateToView('brand_dashboard');
                  }}
                  style={{
                    width: '100%',
                    padding: '10px',
                    borderRadius: '10px',
                    border: '1px solid #334155',
                    background: 'transparent',
                    color: '#94A3B8',
                    cursor: 'pointer',
                    fontSize: '12px',
                    fontWeight: '600',
                  }}
                >
                  &#8592; Back to {selectedBrandName}
                </button>
              </div>
            )}
          </div>
        )}

        {/* Main Content Area */}
        <div style={{ flex: 1, minWidth: 0 }}>
        {view === 'brand_selection' && (
          <>
            <BrandSelection
              onSelectBrand={(brandId, brandName) => {
                console.log('🎯 Selected brand:', brandName);
                // Stop any in-flight analysis for a different brand
                cancelCurrentAnalysis();
                setCurrentStrategyId(null);
                setSelectedBrandId(brandId);
                setSelectedBrandName(brandName);
                navigateToView('brand_dashboard', true, { brandId });
              }}
              onCreateNew={() => setShowBrandModal(true)}
            />
            <CreateBrandModal
              isOpen={showBrandModal}
              onClose={() => setShowBrandModal(false)}
              isCreating={isBrandCreating}
              onCreate={async (brandData) => {
                setIsBrandCreating(true);
                try {
                  console.log('💾 Creating brand in Supabase:', brandData.brand_name);
                  const newBrand = await authDb.brands.create({
                    brand_name: brandData.brand_name,
                    brand_slug: brandData.brand_name.toLowerCase().replace(/\s+/g, '-'),
                    industry: brandData.industry,
                    description: brandData.description,
                    settings: {}
                  });
                  console.log('✅ Brand created:', newBrand.id);
                  setSelectedBrandId(newBrand.id);
                  setSelectedBrandName(newBrand.brand_name);
                  setShowBrandModal(false);
                  navigateToView('brand_dashboard', true, { brandId: newBrand.id });
                } catch (error: any) {
                  console.error('❌ Failed to create brand:', error);
                  alert(`Failed to create brand: ${error.message}`);
                } finally {
                  setIsBrandCreating(false);
                }
              }}
            />
          </>
        )}

        {view === 'brand_dashboard' && selectedBrandId && (
          <CampaignDashboard
            brandId={selectedBrandId}
            brandName={selectedBrandName}
            onCreateCampaign={() => {
              console.log('➕ Creating new campaign for:', selectedBrandName);
              // Brand is already selected, go to input form to create new campaign
              navigateToView('input');
            }}
            onSelectCampaign={(campaignId) => {
              console.log('👁️ Selecting campaign:', campaignId);
              setCurrentStrategyId(campaignId);
              // Load campaign and go to roadmap view
              loadExistingCampaign(campaignId);
            }}
            onBack={() => {
              console.log('← Back to brand selection');
              cancelCurrentAnalysis();
              setSelectedBrandId(null);
              setSelectedBrandName('');
              setCurrentStrategyId(null);
              navigateToView('brand_selection');
            }}
          />
        )}

        {view === 'input' && (
          <div className="space-y-12">
            <div className="text-center max-w-2xl mx-auto space-y-4">
              <h2 className="text-5xl font-black text-slate-900 leading-tight uppercase tracking-tighter">Build Your <br/> Brand Strategy.</h2>
              <p className="text-lg text-slate-500">Tell us about your brand. 12 specialized AI agents will research your market, craft positioning, and build an execution plan.</p>
            </div>
            <InputForm onSubmit={startOrchestration} isLoading={false} />
          </div>
        )}

        {view === 'processing' && (
          <div className="space-y-8">
            {/* ── Processing Header ─────────────────────────────────────── */}
            <div style={{
              background: 'linear-gradient(135deg,#1E1B4B,#312E81)',
              borderRadius: 20,
              padding: '28px 32px',
              color: 'white',
              boxShadow: '0 8px 32px rgba(49,46,129,0.3)',
            }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
                <div>
                  <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: 2, textTransform: 'uppercase', color: '#A5B4FC', marginBottom: 6 }}>
                    AI Agent Network Active
                  </div>
                  <div style={{ fontSize: 22, fontWeight: 900, marginBottom: 4 }}>
                    Building Strategy for{' '}
                    <span style={{ color: '#A5B4FC' }}>
                      {sharedState.user_input?.brand_name || sharedState.user_input?.product?.name || 'Your Brand'}
                    </span>
                  </div>
                  <div style={{ fontSize: 13, color: 'rgba(165,180,252,0.75)', marginBottom: 12 }}>
                    {agents.filter(a => a.status === 'running').length > 0
                      ? `${agents.filter(a => a.status === 'running').length} agent(s) currently working — please wait`
                      : agents.filter(a => a.status === 'error').length > 0
                      ? `${agents.filter(a => a.status === 'error').length} agent(s) failed — retry required before proceeding`
                      : 'Preparing agents…'}
                  </div>
                  {/* Live agent status */}
                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                    {[
                      { label: 'Running', count: agents.filter(a => a.status === 'running').length, color: '#6366F1', bg: 'rgba(99,102,241,0.2)' },
                      { label: 'Completed', count: agents.filter(a => a.status === 'completed').length, color: '#10B981', bg: 'rgba(16,185,129,0.2)' },
                      { label: 'Failed', count: agents.filter(a => a.status === 'error').length, color: '#EF4444', bg: 'rgba(239,68,68,0.2)' },
                      { label: 'Queued', count: agents.filter(a => a.status === 'pending' || a.status === 'idle').length, color: '#94A3B8', bg: 'rgba(148,163,184,0.15)' },
                    ].map(({ label, count, color, bg }) => (
                      <div key={label} style={{
                        background: bg, border: `1px solid ${color}44`,
                        padding: '5px 12px', borderRadius: 20,
                        display: 'flex', alignItems: 'center', gap: 6,
                      }}>
                        <span style={{ fontSize: 15, fontWeight: 900, color }}>{count}</span>
                        <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.6)', fontWeight: 600 }}>{label}</span>
                      </div>
                    ))}
                  </div>
                </div>
                {orchestrationRunningRef.current && (
                  <button
                    onClick={() => {
                      cancelCurrentAnalysis();
                      navigateToView('brand_dashboard');
                    }}
                    style={{
                      background: 'rgba(239,68,68,0.15)',
                      border: '1px solid rgba(239,68,68,0.4)',
                      color: '#FCA5A5',
                      padding: '8px 16px',
                      borderRadius: 10,
                      cursor: 'pointer',
                      fontSize: 13,
                      fontWeight: 700,
                      flexShrink: 0,
                    }}
                  >
                    Stop Analysis
                  </button>
                )}
              </div>

              {/* Failed agents warning */}
              {agents.filter(a => a.status === 'error').length > 0 && !orchestrationRunningRef.current && (
                <div style={{
                  marginTop: 16,
                  background: 'rgba(239,68,68,0.15)',
                  border: '1px solid rgba(239,68,68,0.4)',
                  borderRadius: 10,
                  padding: '10px 14px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                }}>
                  <span style={{ fontSize: 18 }}>⚠️</span>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 800, color: '#FCA5A5' }}>
                      {agents.filter(a => a.status === 'error').length} agent(s) failed
                    </div>
                    <div style={{ fontSize: 12, color: 'rgba(252,165,165,0.8)', marginTop: 2 }}>
                      Failed agents: {agents.filter(a => a.status === 'error').map(a => a.name).join(', ')}. You must retry them before proceeding to the next phase.
                    </div>
                  </div>
                </div>
              )}
            </div>
            <ProgressTracker
              agents={agents}
              onRetry={() => {
                console.log('[TERMINAL] 🔄 Restart button clicked - Restarting orchestration...');
                // Invalidate current session before restarting
                analysisSessionRef.current = null;
                orchestrationRunningRef.current = false;
                setAgents(agents.map(agent => ({ ...agent, status: 'pending' })));
                const inputData = lastInputData || sharedState.user_input;
                if (inputData) {
                  console.log('[TERMINAL] 📋 Reusing input data:', inputData.brand_name || inputData.product?.name);
                  if (currentStrategyId) {
                    resumeOrchestration(inputData, currentStrategyId);
                  } else {
                    startOrchestration(inputData);
                  }
                } else {
                  console.error('[TERMINAL] ❌ No input data available for restart');
                  navigateToView('input');
                }
              }}
              onRestartPhase={(phaseNum) => {
                console.log(`[TERMINAL] 🔄 Restart Phase ${phaseNum} clicked`);
                // Invalidate session before restarting to stop any in-flight work
                analysisSessionRef.current = null;
                orchestrationRunningRef.current = false;
                const inputData = lastInputData || sharedState.user_input;
                if (!inputData) {
                  console.error('[TERMINAL] ❌ No input data available for phase restart');
                  navigateToView('input');
                  return;
                }

                if (phaseNum === 0 || phaseNum === 1) {
                  // Reset orchestrator + phase 1 agents and re-run full pipeline
                  setSharedState(prev => ({ ...prev, phase_1_outputs: {}, product_snapshot: null, rendered_html: '' }));
                  const resetIds = [AgentID.ORCHESTRATOR, AgentID.MARKET_INTEL, AgentID.COMPETITOR_ANALYSIS, AgentID.AUDIENCE_DISCOVERY, AgentID.CHANNEL_INTEL, AgentID.TREND_DETECTION, AgentID.VOICE_OF_CUSTOMER];
                  resetIds.forEach(id => updateAgent(id, { status: 'pending', error: undefined, output: undefined }));
                  if (currentStrategyId) {
                    resumeOrchestration(inputData, currentStrategyId);
                  } else {
                    startOrchestration(inputData);
                  }
                } else if (phaseNum === 2) {
                  setSharedState(prev => ({ ...prev, phase_2_outputs: {}, rendered_html: '' }));
                  [AgentID.POSITIONING, AgentID.MESSAGING, AgentID.NARRATIVE, AgentID.CAMPAIGN].forEach(id => updateAgent(id, { status: 'pending', error: undefined, output: undefined }));
                  proceedToStrategy();
                } else if (phaseNum === 3) {
                  setSharedState(prev => ({ ...prev, phase_3_outputs: {}, rendered_html: '' }));
                  [AgentID.CONTENT, AgentID.COMMUNITY, AgentID.PERFORMANCE].forEach(id => updateAgent(id, { status: 'pending', error: undefined, output: undefined }));
                  proceedToTactics();
                } else if (phaseNum === 4) {
                  setSharedState(prev => ({ ...prev, final_plan: null, rendered_html: '' }));
                  updateAgent('final_compilation', { status: 'pending', error: undefined, output: undefined });
                  updateAgent(AgentID.BRAND_TONE_CURATOR, { status: 'pending', error: undefined, output: undefined });
                  proceedToCompilation();
                }
              }}
            />
          </div>
        )}

        {view === 'execution_generation' && (
          <div className="space-y-8">
            <div className="text-center space-y-2">
              <h2 className="text-3xl font-bold text-slate-900">Generating Content Pack</h2>
              <p className="text-slate-500">Collaborating across specialized agents.</p>
            </div>
            <ProgressTracker
              agents={agents}
              onRetry={() => {
                console.log('[TERMINAL] 🔄 Restart button clicked - Restarting orchestration...');
                analysisSessionRef.current = null;
                orchestrationRunningRef.current = false;
                setAgents(agents.map(agent => ({ ...agent, status: 'pending' })));
                if (lastInputData) {
                  console.log('[TERMINAL] 📋 Reusing input data:', lastInputData.brand_name);
                  startOrchestration(lastInputData);
                } else {
                  console.error('[TERMINAL] ❌ No input data available for restart');
                  alert('Please go back and fill in the form again.');
                  navigateToView('input');
                }
              }}
              onRestartPhase={(phaseNum) => {
                console.log(`[TERMINAL] 🔄 Restart Phase ${phaseNum} from execution_generation`);
                analysisSessionRef.current = null;
                orchestrationRunningRef.current = false;
                if (phaseNum === 5) {
                  // Restart content generation phase
                  [AgentID.BRAND_TONE_CURATOR, AgentID.DAILY_CONTENT_SCHEDULER, AgentID.VISUAL_CONCEPTOR, AgentID.PACKAGE_ASSEMBLER].forEach(id => updateAgent(id, { status: 'pending', error: undefined, output: undefined }));
                  proceedToCompilation();
                }
              }}
            />
          </div>
        )}

        {view === 'generatingDaily' && sharedState.daily_content_progress && (
          <DailyContentProgress
            currentDay={sharedState.daily_content_progress.current_day}
            totalDays={7}
            completedDays={sharedState.daily_content_progress.completed_days}
          />
        )}

        {view === 'checkpoint' && (() => {
          // Sprint 2: Render specialized human checkpoint UIs when active
          if (activeSubCheckpoint === 'research_validation') {
            return (
              <CheckpointResearchValidation
                phase1Outputs={sharedState.phase_1_outputs}
                onSubmit={handleCP1Submit}
                onSkip={() => { handleCP1Submit({ checkpoint_type: 'research_validation', confirmed_competitors: [], removed_competitors: [], audience_corrections: '', additional_competitors: '', approved: true }); }}
              />
            );
          }

          if (activeSubCheckpoint === 'positioning_approval') {
            return (
              <CheckpointPositioningApproval
                positioningOutput={sharedState.phase_2_outputs?.positioning}
                onApprove={handleCP2Approve}
                onRegenerate={handleCP2Regenerate}
                onSkip={() => setActiveSubCheckpoint('message_approval')}
              />
            );
          }

          if (activeSubCheckpoint === 'message_approval') {
            return (
              <CheckpointMessageApproval
                messagingOutput={sharedState.phase_2_outputs?.messaging}
                onSubmit={handleCP3Submit}
                onSkip={() => { handleCP3Submit({ checkpoint_type: 'message_approval', starred_messages: [], flagged_messages: [] }); }}
              />
            );
          }

          if (activeSubCheckpoint === 'content_review') {
            return (
              <CheckpointContentBatchReview
                dailyContent={sharedState.execution_layer?.daily_content}
                onSubmit={handleCP4Submit}
                onSkip={() => { handleCP4Submit({ checkpoint_type: 'content_batch_review', starred_post_ids: [], flagged_post_ids: [], free_text_feedback: '' }); }}
              />
            );
          }

          if (activeSubCheckpoint === 'visual_direction') {
            return (
              <CheckpointVisualDirection
                brandName={selectedBrandName || sharedState.user_input?.brand_name}
                onSubmit={(feedback) => {
                  setSharedState(prev => ({
                    ...prev,
                    checkpoint_feedback: { ...prev.checkpoint_feedback, checkpoint_5: feedback } as CheckpointFeedbackCollection,
                  }));
                  if (currentStrategyId) {
                    const updatedFeedback = {
                      ...(stateRef.current.checkpoint_feedback ?? {}),
                      checkpoint_5: feedback,
                    };
                    authDb.strategies.update(currentStrategyId, { checkpoint_feedback: updatedFeedback }).catch(console.warn);
                  }
                  setActiveSubCheckpoint(null);
                }}
                onSkip={() => setActiveSubCheckpoint(null)}
              />
            );
          }

          // Guard: execution phase has no standard phase data to review — show loading state
          // while generate360Roadmap() completes and navigates to command_center.
          if (currentPhase === 'execution') {
            return (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', gap: '16px' }}>
                <div style={{ width: '48px', height: '48px', border: '4px solid #E5E7EB', borderTopColor: '#6366F1', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
                <p style={{ color: '#6B7280', fontSize: '16px', fontWeight: '500' }}>Generating your 360° roadmap…</p>
              </div>
            );
          }

          // Default: Standard phase data review checkpoint
          const phaseKey = currentPhase as 'phase1' | 'phase2' | 'phase3';
          const phaseDataForCheckpoint =
            currentPhase === 'phase1' ? sharedState.phase_1_outputs :
            currentPhase === 'phase2' ? sharedState.phase_2_outputs :
            sharedState.phase_3_outputs;
          const brandNameForPDF = selectedBrandName || sharedState.user_input?.brand_name || 'Brand';
          const campaignNameForPDF = sharedState.user_input?.campaign_name || sharedState.user_input?.product?.name || '';
          const failedAgentCount = Object.values(phaseDataForCheckpoint || {}).filter(v => v === null).length;

          return (
            <div>
              {/* Phase PDF download bar */}
              <div style={{
                background: 'white',
                border: '2px solid #E5E7EB',
                borderRadius: 16,
                padding: '14px 20px',
                marginBottom: 16,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 12,
                boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
              }}>
                <div>
                  <div style={{ fontSize: 15, fontWeight: 800, color: '#111827' }}>
                    {currentPhase === 'phase1' ? '🔍 Phase 1: Market Research Complete' :
                     currentPhase === 'phase2' ? '♟️ Phase 2: Strategy Synthesis Complete' :
                     '🚀 Phase 3: Execution Planning Complete'}
                  </div>
                  <div style={{ fontSize: 12, color: '#6B7280', marginTop: 2 }}>
                    {brandNameForPDF}{campaignNameForPDF ? ` · ${campaignNameForPDF}` : ''}
                    {failedAgentCount > 0 && (
                      <span style={{ color: '#EF4444', fontWeight: 700, marginLeft: 8 }}>
                        ⚠️ {failedAgentCount} agent(s) failed — retry required
                      </span>
                    )}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <button
                    onClick={() => exportPhasePDF(phaseKey, phaseDataForCheckpoint || {}, brandNameForPDF, campaignNameForPDF)}
                    style={{
                      background: 'linear-gradient(135deg,#6366F1,#4F46E5)',
                      color: 'white', padding: '8px 16px',
                      border: 'none', borderRadius: 10,
                      cursor: 'pointer', fontSize: 13, fontWeight: 700,
                      display: 'flex', alignItems: 'center', gap: 6,
                      boxShadow: '0 2px 8px rgba(99,102,241,0.35)',
                    }}
                  >
                    📥 Download Phase PDF
                  </button>
                  <button
                    onClick={() => exportFullStrategyPDF(sharedState, brandNameForPDF, campaignNameForPDF)}
                    style={{
                      background: 'linear-gradient(135deg,#10B981,#059669)',
                      color: 'white', padding: '8px 16px',
                      border: 'none', borderRadius: 10,
                      cursor: 'pointer', fontSize: 13, fontWeight: 700,
                      display: 'flex', alignItems: 'center', gap: 6,
                      boxShadow: '0 2px 8px rgba(16,185,129,0.3)',
                    }}
                  >
                    📋 Full Strategy PDF
                  </button>
                </div>
              </div>

              <PhaseCheckpoint
                phaseNumber={currentPhase === 'phase1' ? 1 : currentPhase === 'phase2' ? 2 : 3}
                phaseData={phaseDataForCheckpoint}
                onContinue={handleCheckpointContinue}
                onAdjust={handleCheckpointAdjust}
                onRetryAgent={retryAgent}
                onRestartPhase={() => {
                  const phaseId = currentPhase === 'phase1' ? 'phase1' : currentPhase === 'phase2' ? 'phase2' : 'phase3';
                  handlePhaseRestart(phaseId);
                }}
                onNavigateToPhase={(phaseNum) => navigateToPhase(`phase${phaseNum}`)}
                completedPhases={(() => {
                  const completed: number[] = [];
                  if (Object.keys(sharedState.phase_1_outputs || {}).length > 0) completed.push(1);
                  if (Object.keys(sharedState.phase_2_outputs || {}).length > 0) completed.push(2);
                  if (Object.keys(sharedState.phase_3_outputs || {}).length > 0) completed.push(3);
                  return completed;
                })()}
                renderedHtml={sharedState.rendered_html ? DOMPurify.sanitize(sharedState.rendered_html) : undefined}
                onExportPDF={sharedState.rendered_html ? () => exportToPDF(sharedState.rendered_html || '', getPhaseFilename(currentPhase)) : undefined}
              />
            </div>
          );
        })()}

        {(view === 'tone_selection') && (() => {
          const rawOptions = stateRef.current.brand_tone_options?.brand_tone_options || stateRef.current.brand_tone_options;
          const toneArray = Array.isArray(rawOptions) ? rawOptions : [];
          return (
            <BrandToneSelector
              toneOptions={toneArray}
              brandName={selectedBrandName || sharedState.user_input?.brand_name}
              onSelectTone={(tone) => {
                console.log('Selected tone:', tone.name);
                selectToneAndGenerate(tone);
              }}
              onBack={() => {
                console.log('Back to checkpoint from tone selection');
                setCurrentPhase('phase3');
                navigateToView('checkpoint');
              }}
              onSkip={() => {
                console.log('Skip tone selection - using default');
                const defaultTone = toneArray.length > 0 ? toneArray[0] : { tone_id: 'default', name: 'Professional' };
                selectToneAndGenerate(defaultTone);
              }}
            />
          );
        })()}

        {view === 'content_preview' && (
          <div style={{ maxWidth: '900px', margin: '0 auto', padding: '40px 20px' }}>
            {!sharedState.rendered_html && (
              <div style={{ 
                backgroundColor: '#FEF3C7', 
                border: '2px solid #F59E0B',
                borderRadius: '12px',
                padding: '20px',
                marginBottom: '20px',
                textAlign: 'center'
              }}>
                <p style={{ color: '#78350F', marginBottom: '10px' }}>
                  Having trouble seeing the formatted view? Your data is safe.
                </p>
                <button
                  onClick={async () => {
                    navigateToView('processing');
                    await triggerUIRender(sharedState.execution_layer?.final_package, 'Retry Execution Package Render');
                    setView('content_preview');
                  }}
                  style={{
                    backgroundColor: '#3B82F6',
                    color: 'white',
                    padding: '10px 24px',
                    border: 'none',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    fontSize: '14px',
                    fontWeight: '600'
                  }}
                >
                  🔄 Retry Rendering
                </button>
              </div>
            )}
            
            {/* 360 Roadmap Button */}
            <button
              onClick={async () => {
                console.log('Proceeding to 360° roadmap...');
                await generate360Roadmap();
              }}
              style={{
                backgroundColor: '#8B5CF6',
                color: 'white',
                padding: '16px 32px',
                border: 'none',
                borderRadius: '8px',
                fontSize: '16px',
                fontWeight: '600',
                cursor: 'pointer',
                marginBottom: '20px',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                boxShadow: '0 4px 12px rgba(139, 92, 246, 0.3)',
                width: '100%',
                justifyContent: 'center'
              }}
            >
              🎯 Continue to 360° Content Strategy Roadmap →
            </button>
            
            {sharedState.rendered_html && (
              <button
                onClick={() => exportToPDF(sharedState.rendered_html || '', getPhaseFilename(currentPhase))}
                style={{
                  backgroundColor: '#DC2626',
                  color: 'white',
                  padding: '12px 24px',
                  border: 'none',
                  borderRadius: '8px',
                  fontSize: '16px',
                  fontWeight: '600',
                  cursor: 'pointer',
                  marginBottom: '20px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }}
              >
                📄 Download Execution Plan as PDF
              </button>
            )}
            {sharedState.rendered_html && (
              <div 
                style={{ 
                  backgroundColor: 'white', 
                  padding: '40px', 
                  borderRadius: '12px', 
                  boxShadow: '0 4px 6px rgba(0,0,0,0.1)' 
                }}
                dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(sharedState.rendered_html || '') }}
                onClick={(e) => {
                  // Prevent AI-generated buttons from auto-triggering callbacks
                  const target = e.target as HTMLElement;
                  if (target.tagName === 'BUTTON') {
                    const buttonText = target.textContent?.toLowerCase() || '';
                    if (buttonText.includes('change') && buttonText.includes('tone')) {
                      console.log('🚫 Blocked auto tone change from rendered HTML');
                      e.preventDefault();
                      e.stopPropagation();
                      return false;
                    }
                  }
                }}
              />
            )}
          </div>
        )}

        {/* ================================================================== */}
        {/* MARKETING COMMAND CENTER - The full marketing team replacement */}
        {/* ================================================================== */}
        {(view === 'roadmap_360' || view === 'master_calendar' || view === 'command_center') && (
          <div style={{ display: 'flex', minHeight: 'calc(100vh - 80px)', margin: '-48px -24px -48px -24px' }}>
            {/* Sidebar Navigation */}
            <div style={{
              width: '240px', minWidth: '240px', background: '#111827', padding: '20px 0',
              display: 'flex', flexDirection: 'column', overflowY: 'auto', position: 'sticky', top: '72px', height: 'calc(100vh - 72px)'
            }}>
              {/* Brand + Strategy Identity */}
              <div style={{ padding: '0 16px 16px', borderBottom: '1px solid #1F2937' }}>
                <div style={{ fontSize: '10px', fontWeight: '800', color: '#6366F1', letterSpacing: '1.5px', marginBottom: '6px', textTransform: 'uppercase' }}>
                  Marketing Command Center
                </div>
                <div style={{ fontSize: '15px', fontWeight: '900', color: 'white', marginBottom: '2px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {selectedBrandName || sharedState.user_input?.brand_name || 'Campaign'}
                </div>
                {(sharedState.user_input?.campaign_name || sharedState.user_input?.product?.name) && (
                  <div style={{ fontSize: '11px', color: '#6B7280', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginBottom: '6px' }}>
                    {sharedState.user_input?.campaign_name || sharedState.user_input?.product?.name}
                  </div>
                )}
                {/* PDF Download button in sidebar */}
                <button
                  onClick={() => exportFullStrategyPDF(
                    sharedState,
                    selectedBrandName || sharedState.user_input?.brand_name || 'Brand',
                    sharedState.user_input?.campaign_name || sharedState.user_input?.product?.name || '',
                  )}
                  style={{
                    width: '100%', marginTop: '8px',
                    background: 'linear-gradient(135deg,#10B981,#059669)',
                    color: 'white', padding: '7px 10px',
                    border: 'none', borderRadius: 8,
                    cursor: 'pointer', fontSize: 11, fontWeight: 700,
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5,
                  }}
                >
                  📥 Download Strategy PDF
                </button>
              </div>

              <div style={{ flex: 1, padding: '8px 8px' }}>
                {SIDEBAR_ITEMS.map((item, i) => (
                  <React.Fragment key={item.id}>
                    {item.section && (
                      <div style={{ fontSize: '10px', fontWeight: '800', color: '#4B5563', letterSpacing: '1.5px', padding: '16px 12px 6px', marginTop: i > 0 ? '4px' : 0 }}>
                        {item.section}
                      </div>
                    )}
                    <button
                      onClick={() => {
                        setCommandCenterTab(item.id);
                        if (view !== 'command_center' && view !== 'master_calendar' && view !== 'roadmap_360') {
                          setView('command_center');
                        }
                      }}
                      style={{
                        width: '100%', display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 12px',
                        borderRadius: '8px', border: 'none', cursor: 'pointer', fontSize: '13px', fontWeight: '600',
                        background: commandCenterTab === item.id ? '#6366F1' : 'transparent',
                        color: commandCenterTab === item.id ? 'white' : '#9CA3AF',
                        transition: 'all 0.15s', textAlign: 'left'
                      }}
                      onMouseOver={e => { if (commandCenterTab !== item.id) e.currentTarget.style.background = '#1F2937'; }}
                      onMouseOut={e => { if (commandCenterTab !== item.id) e.currentTarget.style.background = 'transparent'; }}
                    >
                      <span style={{ fontSize: '16px' }} dangerouslySetInnerHTML={{ __html: item.icon }} />
                      {item.label}
                    </button>
                  </React.Fragment>
                ))}
              </div>

              {/* Back to Brands button at bottom */}
              <div style={{ padding: '16px', borderTop: '1px solid #1F2937' }}>
                <button onClick={() => { setSelectedBrandId(null); setSelectedBrandName(''); navigateToView('brand_selection'); }}
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #374151', background: 'transparent', color: '#9CA3AF', cursor: 'pointer', fontSize: '13px', fontWeight: '600' }}>
                  ← All Brands
                </button>
              </div>
            </div>

            {/* Main Content Area */}
            <div style={{ flex: 1, background: '#F9FAFB', minHeight: '100%', overflow: 'auto' }}>
              {/* Dashboard / Campaign HQ */}
              {commandCenterTab === 'dashboard' && (
                <div style={{ padding: '24px', maxWidth: '1400px', margin: '0 auto' }}>
                  {/* Brand Identity Header */}
                  <div style={{
                    background: 'linear-gradient(135deg,#1E1B4B,#4C1D95)',
                    borderRadius: 16, padding: '20px 24px', marginBottom: 24,
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12,
                  }}>
                    <div>
                      <div style={{ fontSize: 11, color: '#A5B4FC', fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase', marginBottom: 4 }}>
                        Brand Strategy — Active
                      </div>
                      <div style={{ fontSize: 22, fontWeight: 900, color: 'white', marginBottom: 2 }}>
                        {selectedBrandName || sharedState.user_input?.brand_name || 'Brand'}
                      </div>
                      {(sharedState.user_input?.campaign_name || sharedState.user_input?.product?.name) && (
                        <div style={{ fontSize: 13, color: 'rgba(165,180,252,0.8)' }}>
                          Campaign: {sharedState.user_input?.campaign_name || sharedState.user_input?.product?.name}
                        </div>
                      )}
                      {sharedState.user_input?.business?.primary_goal && (
                        <div style={{ fontSize: 12, color: 'rgba(165,180,252,0.6)', marginTop: 4, maxWidth: 500 }}>
                          Goal: {sharedState.user_input.business.primary_goal}
                        </div>
                      )}
                    </div>
                    <button
                      onClick={() => exportFullStrategyPDF(
                        sharedState,
                        selectedBrandName || sharedState.user_input?.brand_name || 'Brand',
                        sharedState.user_input?.campaign_name || sharedState.user_input?.product?.name || '',
                      )}
                      style={{
                        background: 'rgba(16,185,129,0.2)', border: '1px solid rgba(16,185,129,0.5)',
                        color: '#10B981', padding: '10px 18px', borderRadius: 10,
                        cursor: 'pointer', fontSize: 13, fontWeight: 700,
                        display: 'flex', alignItems: 'center', gap: 6,
                      }}
                    >
                      📥 Download Full Strategy PDF
                    </button>
                  </div>

                  {/* Quick Stats */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px', marginBottom: '24px' }}>
                    {[
                      { label: 'Campaign Status', value: sharedState.content_360_roadmap ? 'Active' : 'Setup', color: '#10B981' },
                      { label: 'Content Pieces', value: Object.keys(sharedState.generated_content || {}).length.toString(), color: '#6366F1' },
                      { label: 'Channels Active', value: sharedState.content_360_roadmap ? String((sharedState.content_360_roadmap.social_media?.length || 0) + (sharedState.content_360_roadmap.owned_media?.length || 0)) : '0', color: '#F59E0B' },
                      { label: 'Campaign Duration', value: '90 days', color: '#8B5CF6' },
                    ].map((stat, i) => (
                      <div key={i} style={{ background: 'white', borderRadius: '12px', padding: '20px', border: '2px solid #E5E7EB' }}>
                        <div style={{ fontSize: '13px', color: '#6B7280', fontWeight: '600' }}>{stat.label}</div>
                        <div style={{ fontSize: '28px', fontWeight: '800', color: stat.color }}>{stat.value}</div>
                      </div>
                    ))}
                  </div>

                  {/* Quick Actions Grid */}
                  <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#111827', marginBottom: '12px' }}>Quick Actions</h3>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px', marginBottom: '24px' }}>
                    {[
                      { label: 'Edit Content', desc: 'Refine AI-generated content', icon: '&#9998;', tab: 'content_editor' as CommandCenterTab },
                      { label: 'View Analytics', desc: 'Track campaign performance', icon: '&#128200;', tab: 'analytics' as CommandCenterTab },
                      { label: 'Schedule Posts', desc: 'Queue content for publishing', icon: '&#128340;', tab: 'scheduling' as CommandCenterTab },
                      { label: 'Check SEO', desc: 'Keyword research & scoring', icon: '&#128269;', tab: 'seo' as CommandCenterTab },
                      { label: 'Manage Budget', desc: 'Track spend and ROI', icon: '&#128176;', tab: 'budget' as CommandCenterTab },
                      { label: 'Track Leads', desc: 'Pipeline and CRM', icon: '&#128101;', tab: 'leads' as CommandCenterTab },
                      { label: 'Community', desc: 'Engage and build relationships', icon: '&#128172;', tab: 'community' as CommandCenterTab },
                      { label: 'Weekly Review', desc: 'Performance digest', icon: '&#128214;', tab: 'weekly_review' as CommandCenterTab },
                    ].map((action, i) => (
                      <button key={i} onClick={() => setCommandCenterTab(action.tab)} style={{
                        background: 'white', borderRadius: '12px', padding: '20px', border: '2px solid #E5E7EB',
                        cursor: 'pointer', textAlign: 'left', transition: 'all 0.2s', display: 'flex', gap: '12px', alignItems: 'flex-start'
                      }}
                        onMouseOver={e => { e.currentTarget.style.borderColor = '#6366F1'; e.currentTarget.style.transform = 'translateY(-2px)'; }}
                        onMouseOut={e => { e.currentTarget.style.borderColor = '#E5E7EB'; e.currentTarget.style.transform = 'translateY(0)'; }}
                      >
                        <span style={{ fontSize: '24px' }} dangerouslySetInnerHTML={{ __html: action.icon }} />
                        <div>
                          <div style={{ fontSize: '14px', fontWeight: '700', color: '#111827' }}>{action.label}</div>
                          <div style={{ fontSize: '12px', color: '#6B7280' }}>{action.desc}</div>
                        </div>
                      </button>
                    ))}
                  </div>

                  {/* Phase Reports */}
                  {sharedState.content_360_roadmap && (
                    <PhaseReports sharedState={sharedState} onRestartPhase={(phaseNum) => handlePhaseRestart(`phase${phaseNum}`)} />
                  )}

                  {/* Quick strategy access buttons */}
                  {(Object.keys(sharedState.phase_1_outputs || {}).length > 0 || Object.keys(sharedState.phase_2_outputs || {}).length > 0) && (
                    <div style={{ marginTop: 24 }}>
                      <h3 style={{ fontSize: 16, fontWeight: 700, color: '#111827', marginBottom: 12 }}>Strategy Reports</h3>
                      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                        <button
                          onClick={() => setCommandCenterTab('strategy')}
                          style={{
                            background: 'linear-gradient(135deg,#6366F1,#4F46E5)',
                            color: 'white', padding: '10px 18px',
                            border: 'none', borderRadius: 10,
                            cursor: 'pointer', fontSize: 13, fontWeight: 700,
                            display: 'flex', alignItems: 'center', gap: 6,
                          }}
                        >
                          📊 View Full Strategy Reports
                        </button>
                        <button
                          onClick={() => exportFullStrategyPDF(
                            sharedState,
                            selectedBrandName || sharedState.user_input?.brand_name || 'Brand',
                            sharedState.user_input?.campaign_name || sharedState.user_input?.product?.name || '',
                          )}
                          style={{
                            background: 'linear-gradient(135deg,#10B981,#059669)',
                            color: 'white', padding: '10px 18px',
                            border: 'none', borderRadius: 10,
                            cursor: 'pointer', fontSize: 13, fontWeight: 700,
                            display: 'flex', alignItems: 'center', gap: 6,
                          }}
                        >
                          📥 Download Full Strategy PDF
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Strategy Reports Tab */}
              {commandCenterTab === 'strategy' && (
                <div style={{ padding: '24px' }}>
                  <StrategyDisplay
                    plan={sharedState.final_plan}
                    execution={sharedState.execution_layer}
                    sharedState={sharedState}
                    brandName={selectedBrandName || sharedState.user_input?.brand_name || 'Brand'}
                    campaignName={sharedState.user_input?.campaign_name || sharedState.user_input?.product?.name || ''}
                  />
                </div>
              )}

              {/* Content Calendar */}
              {commandCenterTab === 'calendar' && (
                <div>
                  {sharedState.content_360_roadmap ? (
                    <MasterContentCalendar
                      roadmap={sharedState.content_360_roadmap}
                      generatedContent={sharedState.generated_content || {}}
                      onGenerateChannel={generateChannelContent}
                      strategyId={currentStrategyId}
                      brandName={sharedState.user_input?.brand_name || sharedState.user_input?.product?.name}
                      brandLogo={sharedState.user_input?.brand_logo}
                      cinematicBriefs={sharedState.execution_layer?.cinematic_briefs}
                      brandContext={{
                        industry: sharedState.user_input?.business?.industry,
                        productDescription: sharedState.user_input?.product?.one_line_description,
                        toneKeywords: sharedState.user_input?.brand_identity?.tone_keywords,
                        visualStylePreference: sharedState.user_input?.brand_identity?.visual_style_preference,
                        idealCustomer: sharedState.user_input?.target_market?.ideal_customer,
                        brandValues: sharedState.user_input?.brand_identity?.brand_values,
                        brandPromise: sharedState.user_input?.brand_identity?.brand_promise,
                      }}
                    />
                  ) : (
                    <div style={{ padding: '60px', textAlign: 'center', color: '#9CA3AF' }}>
                      <div style={{ fontSize: '48px', marginBottom: '12px' }}>&#128197;</div>
                      <p style={{ fontSize: '16px' }}>Content calendar will appear once your strategy is generated</p>
                    </div>
                  )}
                </div>
              )}

              {/* Content Editor */}
              {commandCenterTab === 'content_editor' && (
                <ContentEditor
                  strategyId={currentStrategyId}
                  brandName={selectedBrandName || sharedState.user_input?.brand_name || 'Brand'}
                  onBack={() => setCommandCenterTab('dashboard')}
                />
              )}

              {/* Analytics Dashboard */}
              {commandCenterTab === 'analytics' && (
                <AnalyticsDashboard
                  strategyId={currentStrategyId}
                  brandName={selectedBrandName || sharedState.user_input?.brand_name || 'Brand'}
                  onBack={() => setCommandCenterTab('dashboard')}
                />
              )}

              {/* SEO Tools */}
              {commandCenterTab === 'seo' && (
                <SEOTools
                  strategyId={currentStrategyId}
                  brandName={selectedBrandName || sharedState.user_input?.brand_name || 'Brand'}
                  industry={sharedState.user_input?.business?.industry}
                  onBack={() => setCommandCenterTab('dashboard')}
                />
              )}

              {/* Budget Manager */}
              {commandCenterTab === 'budget' && (
                <BudgetManager
                  strategyId={currentStrategyId}
                  brandName={selectedBrandName || sharedState.user_input?.brand_name || 'Brand'}
                  onBack={() => setCommandCenterTab('dashboard')}
                />
              )}

              {/* Leads CRM */}
              {commandCenterTab === 'leads' && (
                <LeadsCRM
                  strategyId={currentStrategyId}
                  brandName={selectedBrandName || sharedState.user_input?.brand_name || 'Brand'}
                  onBack={() => setCommandCenterTab('dashboard')}
                />
              )}

              {/* Competitor Monitor */}
              {commandCenterTab === 'competitors' && (
                <CompetitorMonitor
                  strategyId={currentStrategyId}
                  brandName={selectedBrandName || sharedState.user_input?.brand_name || 'Brand'}
                  competitors={sharedState.user_input?.competitive?.known_competitors}
                  onBack={() => setCommandCenterTab('dashboard')}
                />
              )}

              {/* Scheduling Queue */}
              {commandCenterTab === 'scheduling' && (
                <SchedulingQueue
                  strategyId={currentStrategyId}
                  brandName={selectedBrandName || sharedState.user_input?.brand_name || 'Brand'}
                  onBack={() => setCommandCenterTab('dashboard')}
                />
              )}

              {/* Community Hub */}
              {commandCenterTab === 'community' && (
                <CommunityHub
                  strategyId={currentStrategyId}
                  brandName={selectedBrandName || sharedState.user_input?.brand_name || 'Brand'}
                  onBack={() => setCommandCenterTab('dashboard')}
                />
              )}

              {/* Weekly Review */}
              {commandCenterTab === 'weekly_review' && (
                <WeeklyReview
                  strategyId={currentStrategyId}
                  brandName={selectedBrandName || sharedState.user_input?.brand_name || 'Brand'}
                  onBack={() => setCommandCenterTab('dashboard')}
                />
              )}
            </div>
          </div>
        )}

        {view === 'error' && (
          <div className="max-w-2xl mx-auto bg-white p-12 rounded-3xl shadow-2xl border border-rose-100 text-center space-y-6">
            <div className="w-20 h-20 bg-rose-100 rounded-full flex items-center justify-center text-rose-600 mx-auto">
              <i className="fas fa-exclamation-triangle text-3xl"></i>
            </div>
            <h2 className="text-3xl font-black text-slate-900 uppercase">System Interruption</h2>
            <p className="text-slate-500">{errorMessage || "The agent network encountered a persistent error. This is often due to API rate limits or transient service unavailability."}</p>
            <div className="pt-4 flex flex-col sm:flex-row gap-4 justify-center">
              <button onClick={() => window.location.reload()} className="px-8 py-4 bg-indigo-600 text-white font-bold rounded-2xl shadow-xl hover:bg-indigo-700 transition">
                Restart From Beginning
              </button>
            </div>
          </div>
        )}
        </div>{/* End Main Content Area */}
      </main>

      {/* Website Scraping Results Modal */}
      {/* Intake Form Viewing Modal */}
      {showIntakeFormModal && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '20px'
          }}
          onClick={() => setShowIntakeFormModal(false)}
        >
          <div
            style={{
              backgroundColor: 'white',
              borderRadius: '16px',
              maxWidth: '1200px',
              width: '100%',
              maxHeight: '90vh',
              overflowY: 'auto',
              position: 'relative',
              boxShadow: '0 20px 60px rgba(0, 0, 0, 0.3)'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                position: 'sticky',
                top: 0,
                backgroundColor: 'white',
                borderBottom: '1px solid #E5E7EB',
                padding: '20px 30px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                borderRadius: '16px 16px 0 0',
                zIndex: 10
              }}
            >
              <h2 style={{ fontSize: '24px', fontWeight: '700', color: '#1F2937', margin: 0 }}>
                📋 Campaign Intake Form
              </h2>
              <button
                onClick={() => setShowIntakeFormModal(false)}
                style={{
                  backgroundColor: '#F3F4F6',
                  border: 'none',
                  borderRadius: '8px',
                  padding: '8px 16px',
                  fontSize: '16px',
                  fontWeight: '600',
                  color: '#6B7280',
                  cursor: 'pointer',
                  transition: 'background-color 0.2s'
                }}
                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#E5E7EB')}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#F3F4F6')}
              >
                Close
              </button>
            </div>
            <div style={{ padding: '20px' }}>
              <InputForm
                onSubmit={() => {}}
                isLoading={false}
                initialData={sharedState.user_input || lastInputData}
                viewMode={true}
              />
            </div>
          </div>
        </div>
      )}

      {/* Website Scraping Modal */}
      {showScrapingModal && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '20px'
          }}
          onClick={() => setShowScrapingModal(false)}
        >
          <div
            style={{
              backgroundColor: 'white',
              borderRadius: '16px',
              maxWidth: '1200px',
              width: '100%',
              maxHeight: '90vh',
              overflowY: 'auto',
              position: 'relative',
              boxShadow: '0 20px 60px rgba(0, 0, 0, 0.3)'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                position: 'sticky',
                top: 0,
                backgroundColor: 'white',
                borderBottom: '1px solid #E5E7EB',
                padding: '20px 30px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                borderRadius: '16px 16px 0 0',
                zIndex: 10
              }}
            >
              <h2 style={{ fontSize: '24px', fontWeight: '700', color: '#1F2937', margin: 0 }}>
                🌐 Website Scraping Results
              </h2>
              <button
                onClick={() => setShowScrapingModal(false)}
                style={{
                  backgroundColor: '#F3F4F6',
                  border: 'none',
                  borderRadius: '8px',
                  padding: '8px 16px',
                  fontSize: '16px',
                  fontWeight: '600',
                  color: '#6B7280',
                  cursor: 'pointer',
                  transition: 'background-color 0.2s'
                }}
                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#E5E7EB')}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#F3F4F6')}
              >
                Close
              </button>
            </div>
            <div style={{ padding: '0' }}>
              <WebsiteScrapingResults
                scrapedData={sharedState.product_snapshot?.website_scraped_data || sharedState.scraped_website_data || null}
                onManualPaste={(pastedText) => {
                  setSharedState(prev => {
                    const updatedScrape = prev.scraped_website_data
                      ? { ...prev.scraped_website_data, manual_paste: pastedText, requires_manual_input: false }
                      : null;
                    const updatedSnapshot = prev.product_snapshot?.website_scraped_data
                      ? {
                          ...prev.product_snapshot,
                          website_scraped_data: { ...prev.product_snapshot.website_scraped_data, manual_paste: pastedText }
                        }
                      : prev.product_snapshot;
                    return { ...prev, scraped_website_data: updatedScrape, product_snapshot: updatedSnapshot };
                  });
                }}
              />
            </div>
          </div>
        </div>
      )}

      <footer className="text-center text-slate-400 text-sm py-8 border-t border-slate-200">
        <p>© 2026 MarketMind AI Multi-Agent Intelligence System. All data proprietary.</p>
      </footer>
    </div>
  );
}

export default App;
