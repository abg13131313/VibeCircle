
import React from 'react';
import { AgentProgress, AgentStatus } from '../types';

interface Props {
  agents: AgentProgress[];
  onRetry?: () => void; // Add retry callback
}

const ProgressTracker: React.FC<Props> = ({ agents, onRetry }) => {
  const getStatusIcon = (status: AgentStatus) => {
    switch (status) {
      case 'running': return <i className="fas fa-circle-notch fa-spin text-indigo-500"></i>;
      case 'completed': return <i className="fas fa-check-circle text-emerald-500"></i>;
      case 'error': return <i className="fas fa-exclamation-circle text-rose-500"></i>;
      default: return <i className="far fa-circle text-slate-300"></i>;
    }
  };

  const phases = [
    { title: "Intake & Preparation", items: agents.filter(a => a.phase === 0) },
    { title: "Research (Parallel)", items: agents.filter(a => a.phase === 1) },
    { title: "Strategy Synthesis", items: agents.filter(a => a.phase === 2) },
    { title: "Tactical Planning", items: agents.filter(a => a.phase === 3) },
    { title: "Final Compilation", items: agents.filter(a => a.phase === 4) },
  ];

  const total = agents.length;
  const completed = agents.filter(a => a.status === 'completed').length;
  const hasErrors = agents.some(a => a.status === 'error');
  const progressPercent = Math.round((completed / total) * 100);
  const isStuck = progressPercent === 0 && agents.some(a => a.status === 'pending');

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <div className="bg-white rounded-2xl shadow-xl p-6 border border-indigo-50">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-xl font-bold text-slate-900">Agent Network Status</h3>
          <span className="text-indigo-600 font-bold">{progressPercent}% Complete</span>
        </div>
        <div className="w-full bg-slate-100 rounded-full h-3">
          <div 
            className="bg-indigo-600 h-3 rounded-full transition-all duration-500 shadow-sm shadow-indigo-200"
            style={{ width: `${progressPercent}%` }}
          ></div>
        </div>
        
        {/* Retry Button - Show if stuck at 0% or has errors */}
        {(isStuck || hasErrors) && onRetry && (
          <div className="mt-4 p-4 bg-amber-50 border-2 border-amber-200 rounded-xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <i className="fas fa-exclamation-triangle text-amber-500 text-xl"></i>
                <div>
                  <p className="font-semibold text-slate-900">Process {hasErrors ? 'Encountered Errors' : 'Not Started'}</p>
                  <p className="text-sm text-slate-600">
                    {hasErrors 
                      ? 'Some agents failed. Click to restart the analysis.' 
                      : 'The analysis process hasn\'t started. Click to begin.'}
                  </p>
                </div>
              </div>
              <button
                onClick={onRetry}
                className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl shadow-md transition-all duration-200 flex items-center space-x-2"
              >
                <i className="fas fa-redo"></i>
                <span>Restart Analysis</span>
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {phases.map((phase, idx) => (
          <div key={idx} className={`bg-white rounded-2xl shadow-md p-5 border-t-4 ${phase.items.some(i => i.status === 'running') ? 'border-indigo-400' : 'border-slate-100'}`}>
            <h4 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-4">{phase.title}</h4>
            <div className="space-y-4">
              {phase.items.map(agent => (
                <div key={agent.id} className="flex items-center space-x-3">
                  <div className="flex-shrink-0 w-6 h-6 flex items-center justify-center">
                    {getStatusIcon(agent.status)}
                  </div>
                  <div className="flex-grow">
                    <div className="text-sm font-medium text-slate-700">{agent.name}</div>
                    {agent.status === 'running' && (
                      <div className="text-[10px] text-indigo-400 font-semibold animate-pulse uppercase">Active...</div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="bg-indigo-900 text-white rounded-2xl p-6 shadow-2xl overflow-hidden relative">
        <div className="relative z-10 flex items-center space-x-4">
          <div className="w-12 h-12 bg-indigo-500 rounded-full flex items-center justify-center">
            <i className="fas fa-brain fa-lg animate-bounce"></i>
          </div>
          <div>
            <p className="text-indigo-200 text-sm">System message:</p>
            <p className="font-medium">The Multi-Agent network is processing deep research and crafting your strategy. This typically takes 10-15 minutes.</p>
          </div>
        </div>
        <div className="absolute top-0 right-0 p-4 opacity-10">
          <i className="fas fa-network-wired text-9xl"></i>
        </div>
      </div>
    </div>
  );
};

export default ProgressTracker;
