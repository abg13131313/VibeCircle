import React, { useState, useEffect, useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import type { Lead, FunnelStage } from '../types';

interface LeadsCRMProps {
  strategyId: string | null;
  brandName: string;
  onBack: () => void;
}

const generateId = () => Math.random().toString(36).substring(2, 11);
const STATUSES: Lead['status'][] = ['new', 'contacted', 'qualified', 'proposal', 'won', 'lost'];
const STAGES: Lead['stage'][] = ['awareness', 'consideration', 'decision'];
const SOURCES = ['Instagram', 'LinkedIn', 'Google Ads', 'Organic Search', 'Referral', 'Email', 'Twitter', 'Direct', 'YouTube'];

const STATUS_COLORS: Record<string, string> = {
  new: '#6366F1', contacted: '#818CF8', qualified: '#F59E0B', proposal: '#8B5CF6', won: '#10B981', lost: '#EF4444'
};

const LeadsCRM: React.FC<LeadsCRMProps> = ({ strategyId, brandName, onBack }) => {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterSource, setFilterSource] = useState<string>('all');
  const [showAddLead, setShowAddLead] = useState(false);
  const [newLead, setNewLead] = useState({ name: '', email: '', company: '', source: 'Instagram', estimated_value: 0 });
  const [newNote, setNewNote] = useState('');
  const [viewMode, setViewMode] = useState<'list' | 'kanban' | 'funnel'>('kanban');

  useEffect(() => {
    const saved = localStorage.getItem(`mm_leads_${strategyId}`);
    if (saved) {
      setLeads(JSON.parse(saved));
    } else {
      setLeads(generateSampleLeads());
    }
  }, [strategyId]);

  useEffect(() => {
    if (leads.length > 0 && strategyId) {
      localStorage.setItem(`mm_leads_${strategyId}`, JSON.stringify(leads));
    }
  }, [leads, strategyId]);

  const generateSampleLeads = (): Lead[] => {
    const names = ['Sarah Chen', 'Mike Rodriguez', 'Emma Watson', 'James Wilson', 'Priya Patel', 'David Kim', 'Lisa Thompson', 'Alex Morgan', 'Nina Kowalski', 'Tom Brown', 'Rachel Green', 'Chris Evans'];
    const companies = ['TechCorp', 'StartupXYZ', 'GrowthCo', 'DataFlow', 'MediaHub', 'ScaleUp Inc', 'CloudNine', 'InnovateLab', 'DigitalFirst', 'FutureStack', 'ByteWise', 'NexGen'];
    return names.map((name, i) => ({
      id: generateId(), name, email: `${name.toLowerCase().replace(' ', '.')}@${companies[i].toLowerCase()}.com`,
      company: companies[i], source: SOURCES[i % SOURCES.length],
      score: Math.floor(Math.random() * 60) + 30,
      status: STATUSES[Math.min(Math.floor(Math.random() * 5), 5)] as Lead['status'],
      stage: STAGES[Math.floor(Math.random() * 3)] as Lead['stage'],
      tags: ['potential', i % 2 === 0 ? 'enterprise' : 'SMB'],
      notes: ['Initial contact via social media', 'Showed interest in pricing'],
      interactions: [
        { id: generateId(), type: 'social_engage' as const, description: 'Liked product launch post', timestamp: new Date(Date.now() - Math.random() * 86400000 * 30).toISOString() },
        { id: generateId(), type: 'page_view' as const, description: 'Visited pricing page', timestamp: new Date(Date.now() - Math.random() * 86400000 * 14).toISOString() },
      ],
      estimated_value: Math.floor(Math.random() * 5000) + 500,
      created_at: new Date(Date.now() - Math.random() * 86400000 * 60).toISOString(),
      updated_at: new Date(Date.now() - Math.random() * 86400000 * 7).toISOString(),
    }));
  };

  const filteredLeads = leads.filter(l => {
    if (filterStatus !== 'all' && l.status !== filterStatus) return false;
    if (filterSource !== 'all' && l.source !== filterSource) return false;
    return true;
  });

  const funnelData: FunnelStage[] = useMemo(() => {
    const stages = [
      { stage: 'New', count: leads.filter(l => l.status === 'new').length },
      { stage: 'Contacted', count: leads.filter(l => l.status === 'contacted').length },
      { stage: 'Qualified', count: leads.filter(l => l.status === 'qualified').length },
      { stage: 'Proposal', count: leads.filter(l => l.status === 'proposal').length },
      { stage: 'Won', count: leads.filter(l => l.status === 'won').length },
    ];
    return stages.map((s, i) => ({
      ...s,
      conversion_rate: i > 0 && stages[i - 1].count > 0 ? (s.count / stages[i - 1].count) * 100 : 100,
      avg_time_in_stage: Math.floor(Math.random() * 7) + 1,
      value: leads.filter(l => l.status === s.stage.toLowerCase()).reduce((sum, l) => sum + (l.estimated_value || 0), 0)
    }));
  }, [leads]);

  const sourceData = useMemo(() => {
    const counts: Record<string, number> = {};
    leads.forEach(l => { counts[l.source] = (counts[l.source] || 0) + 1; });
    return Object.entries(counts).map(([source, count]) => ({ source, count })).sort((a, b) => b.count - a.count);
  }, [leads]);

  const totalPipelineValue = leads.filter(l => l.status !== 'lost').reduce((s, l) => s + (l.estimated_value || 0), 0);
  const wonValue = leads.filter(l => l.status === 'won').reduce((s, l) => s + (l.estimated_value || 0), 0);
  const conversionRate = leads.length > 0 ? ((leads.filter(l => l.status === 'won').length / leads.length) * 100).toFixed(1) : '0';

  const addLead = () => {
    if (!newLead.name || !newLead.email) return;
    const lead: Lead = {
      id: generateId(), ...newLead, score: 30, status: 'new', stage: 'awareness',
      tags: ['new'], notes: [], interactions: [],
      created_at: new Date().toISOString(), updated_at: new Date().toISOString()
    };
    setLeads(prev => [lead, ...prev]);
    setShowAddLead(false);
    setNewLead({ name: '', email: '', company: '', source: 'Instagram', estimated_value: 0 });
  };

  const updateLeadStatus = (leadId: string, newStatus: Lead['status']) => {
    setLeads(prev => prev.map(l => l.id === leadId ? { ...l, status: newStatus, updated_at: new Date().toISOString() } : l));
    if (selectedLead?.id === leadId) setSelectedLead(prev => prev ? { ...prev, status: newStatus } : null);
  };

  const addNote = () => {
    if (!selectedLead || !newNote) return;
    setLeads(prev => prev.map(l => l.id === selectedLead.id ? { ...l, notes: [...l.notes, newNote] } : l));
    setSelectedLead(prev => prev ? { ...prev, notes: [...prev.notes, newNote] } : null);
    setNewNote('');
  };

  const getScoreColor = (score: number) => score >= 70 ? '#10B981' : score >= 40 ? '#F59E0B' : '#EF4444';

  return (
    <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '20px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <div>
          <button onClick={onBack} style={{ background: 'none', border: 'none', color: '#6366F1', cursor: 'pointer', fontWeight: '600', marginBottom: '8px', fontSize: '14px' }}>← Back to Command Center</button>
          <h1 style={{ fontSize: '28px', fontWeight: '800', color: '#111827', margin: 0 }}>Leads & CRM</h1>
          <p style={{ color: '#6B7280', margin: '4px 0 0' }}>{brandName} - Track leads, manage pipeline, close deals</p>
        </div>
        <button onClick={() => setShowAddLead(true)} style={{ background: '#6366F1', color: 'white', border: 'none', padding: '12px 24px', borderRadius: '10px', fontWeight: '700', cursor: 'pointer' }}>+ Add Lead</button>
      </div>

      {/* Stats Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px', marginBottom: '24px' }}>
        <div style={{ background: 'white', borderRadius: '12px', padding: '20px', border: '2px solid #E5E7EB' }}>
          <div style={{ fontSize: '13px', color: '#6B7280', fontWeight: '600' }}>Total Leads</div>
          <div style={{ fontSize: '28px', fontWeight: '800', color: '#111827' }}>{leads.length}</div>
        </div>
        <div style={{ background: 'white', borderRadius: '12px', padding: '20px', border: '2px solid #E5E7EB' }}>
          <div style={{ fontSize: '13px', color: '#6B7280', fontWeight: '600' }}>Pipeline Value</div>
          <div style={{ fontSize: '28px', fontWeight: '800', color: '#6366F1' }}>${totalPipelineValue.toLocaleString()}</div>
        </div>
        <div style={{ background: 'white', borderRadius: '12px', padding: '20px', border: '2px solid #E5E7EB' }}>
          <div style={{ fontSize: '13px', color: '#6B7280', fontWeight: '600' }}>Won Revenue</div>
          <div style={{ fontSize: '28px', fontWeight: '800', color: '#10B981' }}>${wonValue.toLocaleString()}</div>
        </div>
        <div style={{ background: 'white', borderRadius: '12px', padding: '20px', border: '2px solid #E5E7EB' }}>
          <div style={{ fontSize: '13px', color: '#6B7280', fontWeight: '600' }}>Conversion Rate</div>
          <div style={{ fontSize: '28px', fontWeight: '800', color: '#F59E0B' }}>{conversionRate}%</div>
        </div>
      </div>

      {/* Source Chart + Funnel */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '24px' }}>
        <div style={{ background: 'white', borderRadius: '12px', border: '2px solid #E5E7EB', padding: '20px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: '700', marginBottom: '16px' }}>Leads by Source</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={sourceData} layout="vertical">
              <XAxis type="number" fontSize={11} tick={{ fill: '#6B7280' }} />
              <YAxis type="category" dataKey="source" fontSize={11} tick={{ fill: '#6B7280' }} width={100} />
              <Tooltip contentStyle={{ borderRadius: '8px', fontSize: '13px' }} />
              <Bar dataKey="count" fill="#6366F1" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div style={{ background: 'white', borderRadius: '12px', border: '2px solid #E5E7EB', padding: '20px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: '700', marginBottom: '16px' }}>Sales Funnel</h3>
          {funnelData.map((stage, i) => {
            const maxCount = Math.max(...funnelData.map(f => f.count));
            const width = maxCount > 0 ? (stage.count / maxCount) * 100 : 0;
            return (
              <div key={i} style={{ marginBottom: '8px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '4px' }}>
                  <span style={{ fontWeight: '600', color: '#374151' }}>{stage.stage}</span>
                  <span style={{ fontWeight: '700', color: '#6366F1' }}>{stage.count} (${stage.value.toLocaleString()})</span>
                </div>
                <div style={{ width: '100%', height: '24px', background: '#F3F4F6', borderRadius: '4px', overflow: 'hidden' }}>
                  <div style={{ width: `${Math.max(width, 5)}%`, height: '100%', background: `hsl(${240 - i * 20}, 70%, ${55 + i * 5}%)`, borderRadius: '4px', transition: 'width 0.5s' }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* View Mode Tabs + Filters */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <div style={{ display: 'flex', gap: '4px', background: '#F3F4F6', borderRadius: '8px', padding: '3px' }}>
          {(['kanban', 'list'] as const).map(mode => (
            <button key={mode} onClick={() => setViewMode(mode)} style={{
              padding: '6px 14px', borderRadius: '6px', border: 'none', fontSize: '13px', fontWeight: '700', cursor: 'pointer',
              background: viewMode === mode ? 'white' : 'transparent', color: viewMode === mode ? '#6366F1' : '#6B7280'
            }}>{mode === 'kanban' ? 'Kanban' : 'List'}</button>
          ))}
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} style={{ padding: '6px 12px', borderRadius: '6px', border: '2px solid #E5E7EB', fontSize: '13px' }}>
            <option value="all">All Statuses</option>
            {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <select value={filterSource} onChange={e => setFilterSource(e.target.value)} style={{ padding: '6px 12px', borderRadius: '6px', border: '2px solid #E5E7EB', fontSize: '13px' }}>
            <option value="all">All Sources</option>
            {SOURCES.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>

      {/* Kanban View */}
      {viewMode === 'kanban' && (
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${STATUSES.length}, minmax(200px, 1fr))`, gap: '12px', overflowX: 'auto' }}>
          {STATUSES.map(status => (
            <div key={status} style={{ background: '#F9FAFB', borderRadius: '10px', padding: '12px', minHeight: '300px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <span style={{ fontSize: '13px', fontWeight: '700', color: STATUS_COLORS[status], textTransform: 'uppercase' }}>{status}</span>
                <span style={{ fontSize: '12px', fontWeight: '700', color: '#6B7280', background: '#E5E7EB', padding: '2px 8px', borderRadius: '10px' }}>
                  {leads.filter(l => l.status === status).length}
                </span>
              </div>
              {leads.filter(l => l.status === status).map(lead => (
                <div key={lead.id} onClick={() => setSelectedLead(lead)} style={{
                  background: 'white', borderRadius: '8px', padding: '12px', marginBottom: '8px', cursor: 'pointer',
                  border: `2px solid ${selectedLead?.id === lead.id ? '#6366F1' : '#E5E7EB'}`, transition: 'all 0.2s'
                }}>
                  <div style={{ fontSize: '14px', fontWeight: '700', color: '#111827', marginBottom: '4px' }}>{lead.name}</div>
                  <div style={{ fontSize: '12px', color: '#6B7280', marginBottom: '6px' }}>{lead.company || lead.email}</div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '11px', color: '#6B7280' }}>{lead.source}</span>
                    <span style={{ fontSize: '12px', fontWeight: '700', color: getScoreColor(lead.score), background: getScoreColor(lead.score) + '20', padding: '1px 6px', borderRadius: '8px' }}>{lead.score}</span>
                  </div>
                  {lead.estimated_value ? (
                    <div style={{ fontSize: '13px', fontWeight: '700', color: '#10B981', marginTop: '4px' }}>${lead.estimated_value.toLocaleString()}</div>
                  ) : null}
                </div>
              ))}
            </div>
          ))}
        </div>
      )}

      {/* List View */}
      {viewMode === 'list' && (
        <div style={{ background: 'white', borderRadius: '12px', border: '2px solid #E5E7EB', overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: '#F9FAFB' }}>
                {['Name', 'Company', 'Source', 'Score', 'Status', 'Value', 'Created'].map(h => (
                  <th key={h} style={{ padding: '10px 14px', textAlign: 'left', fontSize: '12px', fontWeight: '700', color: '#6B7280' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredLeads.map(lead => (
                <tr key={lead.id} onClick={() => setSelectedLead(lead)} style={{ borderTop: '1px solid #F3F4F6', cursor: 'pointer' }}>
                  <td style={{ padding: '10px 14px' }}>
                    <div style={{ fontSize: '14px', fontWeight: '600', color: '#111827' }}>{lead.name}</div>
                    <div style={{ fontSize: '12px', color: '#6B7280' }}>{lead.email}</div>
                  </td>
                  <td style={{ padding: '10px 14px', fontSize: '13px', color: '#374151' }}>{lead.company || '-'}</td>
                  <td style={{ padding: '10px 14px', fontSize: '13px', color: '#374151' }}>{lead.source}</td>
                  <td style={{ padding: '10px 14px' }}>
                    <span style={{ fontSize: '12px', fontWeight: '700', color: getScoreColor(lead.score), background: getScoreColor(lead.score) + '20', padding: '2px 8px', borderRadius: '10px' }}>{lead.score}</span>
                  </td>
                  <td style={{ padding: '10px 14px' }}>
                    <span style={{ fontSize: '12px', fontWeight: '700', color: STATUS_COLORS[lead.status], textTransform: 'uppercase' }}>{lead.status}</span>
                  </td>
                  <td style={{ padding: '10px 14px', fontSize: '14px', fontWeight: '700', color: '#10B981' }}>${(lead.estimated_value || 0).toLocaleString()}</td>
                  <td style={{ padding: '10px 14px', fontSize: '12px', color: '#6B7280' }}>{new Date(lead.created_at).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Lead Detail Sidebar */}
      {selectedLead && (
        <div style={{ position: 'fixed', right: 0, top: 0, bottom: 0, width: '400px', background: 'white', boxShadow: '-4px 0 20px rgba(0,0,0,0.1)', zIndex: 1000, overflowY: 'auto', borderLeft: '2px solid #E5E7EB' }}>
          <div style={{ padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h3 style={{ fontSize: '20px', fontWeight: '800', color: '#111827' }}>{selectedLead.name}</h3>
              <button onClick={() => setSelectedLead(null)} style={{ background: '#F3F4F6', border: 'none', width: '32px', height: '32px', borderRadius: '8px', cursor: 'pointer', fontSize: '16px' }}>X</button>
            </div>
            <div style={{ fontSize: '14px', color: '#6B7280', marginBottom: '4px' }}>{selectedLead.email}</div>
            <div style={{ fontSize: '14px', color: '#6B7280', marginBottom: '16px' }}>{selectedLead.company}</div>

            {/* Score */}
            <div style={{ display: 'flex', gap: '12px', marginBottom: '20px' }}>
              <div style={{ flex: 1, background: '#F9FAFB', borderRadius: '10px', padding: '12px', textAlign: 'center' }}>
                <div style={{ fontSize: '24px', fontWeight: '800', color: getScoreColor(selectedLead.score) }}>{selectedLead.score}</div>
                <div style={{ fontSize: '11px', color: '#6B7280' }}>Lead Score</div>
              </div>
              <div style={{ flex: 1, background: '#F9FAFB', borderRadius: '10px', padding: '12px', textAlign: 'center' }}>
                <div style={{ fontSize: '24px', fontWeight: '800', color: '#10B981' }}>${(selectedLead.estimated_value || 0).toLocaleString()}</div>
                <div style={{ fontSize: '11px', color: '#6B7280' }}>Est. Value</div>
              </div>
            </div>

            {/* Status Update */}
            <div style={{ marginBottom: '20px' }}>
              <label style={{ fontSize: '12px', fontWeight: '700', color: '#374151', display: 'block', marginBottom: '6px' }}>Status</label>
              <select value={selectedLead.status} onChange={e => updateLeadStatus(selectedLead.id, e.target.value as Lead['status'])} style={{ width: '100%', padding: '8px', borderRadius: '8px', border: '2px solid #E5E7EB', fontWeight: '600' }}>
                {STATUSES.map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
              </select>
            </div>

            {/* Notes */}
            <div style={{ marginBottom: '20px' }}>
              <label style={{ fontSize: '12px', fontWeight: '700', color: '#374151', display: 'block', marginBottom: '6px' }}>Notes</label>
              {selectedLead.notes.map((note, i) => (
                <div key={i} style={{ fontSize: '13px', color: '#374151', marginBottom: '6px', padding: '8px', background: '#F9FAFB', borderRadius: '6px' }}>{note}</div>
              ))}
              <div style={{ display: 'flex', gap: '6px', marginTop: '8px' }}>
                <input value={newNote} onChange={e => setNewNote(e.target.value)} placeholder="Add a note..."
                  onKeyDown={e => e.key === 'Enter' && addNote()}
                  style={{ flex: 1, padding: '8px', borderRadius: '6px', border: '2px solid #E5E7EB', fontSize: '13px' }} />
                <button onClick={addNote} style={{ background: '#6366F1', color: 'white', border: 'none', padding: '8px 14px', borderRadius: '6px', fontWeight: '700', cursor: 'pointer', fontSize: '12px' }}>Add</button>
              </div>
            </div>

            {/* Activity Timeline */}
            <div>
              <label style={{ fontSize: '12px', fontWeight: '700', color: '#374151', display: 'block', marginBottom: '6px' }}>Activity</label>
              {selectedLead.interactions.map((interaction, i) => (
                <div key={i} style={{ display: 'flex', gap: '10px', marginBottom: '10px' }}>
                  <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#6366F1', marginTop: '5px', flexShrink: 0 }} />
                  <div>
                    <div style={{ fontSize: '13px', color: '#374151' }}>{interaction.description}</div>
                    <div style={{ fontSize: '11px', color: '#9CA3AF' }}>{new Date(interaction.timestamp).toLocaleDateString()}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Add Lead Modal */}
      {showAddLead && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1001 }}>
          <div style={{ background: 'white', borderRadius: '16px', padding: '32px', width: '450px', maxWidth: '90vw' }}>
            <h3 style={{ fontSize: '20px', fontWeight: '800', marginBottom: '20px' }}>Add New Lead</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <input value={newLead.name} onChange={e => setNewLead(p => ({ ...p, name: e.target.value }))} placeholder="Full Name *" style={{ padding: '10px', borderRadius: '8px', border: '2px solid #E5E7EB' }} />
              <input value={newLead.email} onChange={e => setNewLead(p => ({ ...p, email: e.target.value }))} placeholder="Email *" type="email" style={{ padding: '10px', borderRadius: '8px', border: '2px solid #E5E7EB' }} />
              <input value={newLead.company} onChange={e => setNewLead(p => ({ ...p, company: e.target.value }))} placeholder="Company" style={{ padding: '10px', borderRadius: '8px', border: '2px solid #E5E7EB' }} />
              <select value={newLead.source} onChange={e => setNewLead(p => ({ ...p, source: e.target.value }))} style={{ padding: '10px', borderRadius: '8px', border: '2px solid #E5E7EB' }}>
                {SOURCES.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
              <input type="number" value={newLead.estimated_value || ''} onChange={e => setNewLead(p => ({ ...p, estimated_value: parseFloat(e.target.value) || 0 }))} placeholder="Estimated Value ($)" style={{ padding: '10px', borderRadius: '8px', border: '2px solid #E5E7EB' }} />
              <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                <button onClick={() => setShowAddLead(false)} style={{ padding: '10px 20px', borderRadius: '8px', border: '2px solid #E5E7EB', background: 'white', cursor: 'pointer', fontWeight: '600' }}>Cancel</button>
                <button onClick={addLead} style={{ padding: '10px 20px', borderRadius: '8px', border: 'none', background: '#6366F1', color: 'white', cursor: 'pointer', fontWeight: '700' }}>Add Lead</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LeadsCRM;
