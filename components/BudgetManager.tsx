import React, { useState, useEffect } from 'react';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import type { BudgetAllocation, ExpenseEntry } from '../types';

interface BudgetManagerProps {
  strategyId: string | null;
  brandName: string;
  onBack: () => void;
}

const generateId = () => Math.random().toString(36).substring(2, 11);

const CHANNEL_COLORS: Record<string, string> = {
  'Instagram Ads': '#E1306C', 'Google Ads': '#4285F4', 'LinkedIn Ads': '#0077B5',
  'Facebook Ads': '#1877F2', 'YouTube Ads': '#FF0000', 'Content Production': '#10B981',
  'SEO Tools': '#6366F1', 'Email Platform': '#F59E0B', 'Influencer Marketing': '#8B5CF6',
  'Design Tools': '#EC4899', 'Other': '#6B7280'
};

const BudgetManager: React.FC<BudgetManagerProps> = ({ strategyId, brandName, onBack }) => {
  const [totalBudget, setTotalBudget] = useState(5000);
  const [currency, setCurrency] = useState('USD');
  const [allocations, setAllocations] = useState<BudgetAllocation[]>([]);
  const [expenses, setExpenses] = useState<ExpenseEntry[]>([]);
  const [showAddExpense, setShowAddExpense] = useState(false);
  const [editingBudget, setEditingBudget] = useState(false);
  const [newExpense, setNewExpense] = useState({ channel: 'Instagram Ads', category: 'Advertising', amount: 0, description: '' });

  useEffect(() => {
    const saved = localStorage.getItem(`mm_budget_${strategyId}`);
    if (saved) {
      const data = JSON.parse(saved);
      setTotalBudget(data.totalBudget || 5000);
      setAllocations(data.allocations || []);
      setExpenses(data.expenses || []);
    } else {
      setAllocations(getDefaultAllocations(5000));
    }
  }, [strategyId]);

  useEffect(() => {
    if (strategyId) {
      localStorage.setItem(`mm_budget_${strategyId}`, JSON.stringify({ totalBudget, allocations, expenses }));
    }
  }, [totalBudget, allocations, expenses, strategyId]);

  const getDefaultAllocations = (budget: number): BudgetAllocation[] => [
    { id: generateId(), channel: 'Instagram Ads', allocated_amount: budget * 0.25, spent_amount: budget * 0.12, remaining: budget * 0.13, percentage_of_total: 25, cpl: 2.40, roas: 3.2 },
    { id: generateId(), channel: 'Google Ads', allocated_amount: budget * 0.20, spent_amount: budget * 0.09, remaining: budget * 0.11, percentage_of_total: 20, cpl: 4.80, roas: 4.5 },
    { id: generateId(), channel: 'LinkedIn Ads', allocated_amount: budget * 0.15, spent_amount: budget * 0.06, remaining: budget * 0.09, percentage_of_total: 15, cpl: 8.50, roas: 2.8 },
    { id: generateId(), channel: 'Content Production', allocated_amount: budget * 0.15, spent_amount: budget * 0.10, remaining: budget * 0.05, percentage_of_total: 15 },
    { id: generateId(), channel: 'SEO Tools', allocated_amount: budget * 0.10, spent_amount: budget * 0.08, remaining: budget * 0.02, percentage_of_total: 10 },
    { id: generateId(), channel: 'Email Platform', allocated_amount: budget * 0.08, spent_amount: budget * 0.04, remaining: budget * 0.04, percentage_of_total: 8 },
    { id: generateId(), channel: 'Influencer Marketing', allocated_amount: budget * 0.07, spent_amount: budget * 0.02, remaining: budget * 0.05, percentage_of_total: 7 },
  ];

  const totalSpent = allocations.reduce((s, a) => s + a.spent_amount, 0);
  const totalRemaining = totalBudget - totalSpent;
  const spentPercentage = (totalSpent / totalBudget) * 100;

  const addExpense = () => {
    if (!newExpense.amount || !newExpense.description) return;
    const entry: ExpenseEntry = {
      id: generateId(), date: new Date().toISOString().split('T')[0],
      channel: newExpense.channel, category: newExpense.category,
      amount: newExpense.amount, description: newExpense.description, status: 'approved'
    };
    setExpenses(prev => [entry, ...prev]);
    // Update allocation spent
    setAllocations(prev => prev.map(a =>
      a.channel === newExpense.channel
        ? { ...a, spent_amount: a.spent_amount + newExpense.amount, remaining: a.allocated_amount - a.spent_amount - newExpense.amount }
        : a
    ));
    setShowAddExpense(false);
    setNewExpense({ channel: 'Instagram Ads', category: 'Advertising', amount: 0, description: '' });
  };

  const updateBudget = (newBudget: number) => {
    setTotalBudget(newBudget);
    setAllocations(prev => prev.map(a => ({
      ...a,
      allocated_amount: (a.percentage_of_total / 100) * newBudget,
      remaining: (a.percentage_of_total / 100) * newBudget - a.spent_amount
    })));
    setEditingBudget(false);
  };

  const pieData = allocations.map(a => ({ name: a.channel, value: a.allocated_amount }));

  const roiData = allocations.filter(a => a.roas).map(a => ({
    channel: a.channel.replace(' Ads', ''), roas: a.roas, spent: a.spent_amount, cpl: a.cpl
  }));

  const monthlyData = [
    { month: 'Month 1', planned: totalBudget / 3, actual: totalSpent * 0.35 },
    { month: 'Month 2', planned: totalBudget / 3, actual: totalSpent * 0.38 },
    { month: 'Month 3', planned: totalBudget / 3, actual: totalSpent * 0.27 },
  ];

  const formatCurrency = (n: number) => `$${n.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;

  return (
    <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '20px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <div>
          <button onClick={onBack} style={{ background: 'none', border: 'none', color: '#6366F1', cursor: 'pointer', fontWeight: '600', marginBottom: '8px', fontSize: '14px' }}>← Back to Command Center</button>
          <h1 style={{ fontSize: '28px', fontWeight: '800', color: '#111827', margin: 0 }}>Budget Manager</h1>
          <p style={{ color: '#6B7280', margin: '4px 0 0' }}>{brandName} - Track spend, allocate budget, measure ROI</p>
        </div>
        <button onClick={() => setShowAddExpense(true)} style={{
          background: '#6366F1', color: 'white', border: 'none', padding: '12px 24px', borderRadius: '10px', fontWeight: '700', cursor: 'pointer'
        }}>+ Log Expense</button>
      </div>

      {/* Budget Overview Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px', marginBottom: '24px' }}>
        <div style={{ background: 'linear-gradient(135deg, #6366F1, #818CF8)', borderRadius: '12px', padding: '20px', color: 'white' }}>
          <div style={{ fontSize: '13px', opacity: 0.9, fontWeight: '600' }}>Total Budget</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div style={{ fontSize: '28px', fontWeight: '800' }}>{formatCurrency(totalBudget)}</div>
            <button onClick={() => setEditingBudget(true)} style={{ background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white', padding: '4px 8px', borderRadius: '4px', cursor: 'pointer', fontSize: '11px' }}>Edit</button>
          </div>
          <div style={{ fontSize: '13px', opacity: 0.8 }}>Monthly campaign budget</div>
        </div>
        <div style={{ background: 'white', borderRadius: '12px', padding: '20px', border: '2px solid #E5E7EB' }}>
          <div style={{ fontSize: '13px', color: '#6B7280', fontWeight: '600' }}>Spent</div>
          <div style={{ fontSize: '28px', fontWeight: '800', color: '#EF4444' }}>{formatCurrency(totalSpent)}</div>
          <div style={{ fontSize: '13px', color: '#6B7280' }}>{spentPercentage.toFixed(1)}% of budget</div>
        </div>
        <div style={{ background: 'white', borderRadius: '12px', padding: '20px', border: '2px solid #E5E7EB' }}>
          <div style={{ fontSize: '13px', color: '#6B7280', fontWeight: '600' }}>Remaining</div>
          <div style={{ fontSize: '28px', fontWeight: '800', color: '#10B981' }}>{formatCurrency(totalRemaining)}</div>
          <div style={{ fontSize: '13px', color: '#6B7280' }}>{(100 - spentPercentage).toFixed(1)}% left</div>
        </div>
        <div style={{ background: 'white', borderRadius: '12px', padding: '20px', border: '2px solid #E5E7EB' }}>
          <div style={{ fontSize: '13px', color: '#6B7280', fontWeight: '600' }}>Avg ROAS</div>
          <div style={{ fontSize: '28px', fontWeight: '800', color: '#6366F1' }}>
            {roiData.length > 0 ? (roiData.reduce((s, r) => s + (r.roas || 0), 0) / roiData.length).toFixed(1) + 'x' : 'N/A'}
          </div>
          <div style={{ fontSize: '13px', color: '#6B7280' }}>Return on ad spend</div>
        </div>
      </div>

      {/* Budget Progress Bar */}
      <div style={{ background: 'white', borderRadius: '12px', border: '2px solid #E5E7EB', padding: '20px', marginBottom: '24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
          <span style={{ fontSize: '14px', fontWeight: '700', color: '#111827' }}>Budget Utilization</span>
          <span style={{ fontSize: '14px', fontWeight: '700', color: spentPercentage > 90 ? '#EF4444' : spentPercentage > 70 ? '#F59E0B' : '#10B981' }}>{spentPercentage.toFixed(1)}%</span>
        </div>
        <div style={{ width: '100%', height: '12px', background: '#E5E7EB', borderRadius: '6px', overflow: 'hidden' }}>
          <div style={{ width: `${Math.min(100, spentPercentage)}%`, height: '100%', borderRadius: '6px', background: spentPercentage > 90 ? '#EF4444' : spentPercentage > 70 ? '#F59E0B' : '#10B981', transition: 'width 0.5s' }} />
        </div>
      </div>

      {/* Charts Row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '24px' }}>
        {/* Allocation Pie Chart */}
        <div style={{ background: 'white', borderRadius: '12px', border: '2px solid #E5E7EB', padding: '20px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: '700', marginBottom: '16px', color: '#111827' }}>Budget Allocation</h3>
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie data={pieData} cx="50%" cy="50%" innerRadius={55} outerRadius={90} paddingAngle={2} dataKey="value">
                {pieData.map((entry, index) => (
                  <Cell key={index} fill={CHANNEL_COLORS[entry.name] || '#6B7280'} />
                ))}
              </Pie>
              <Tooltip formatter={(value: number | undefined) => value != null ? formatCurrency(value) : ''} contentStyle={{ borderRadius: '8px', fontSize: '13px' }} />
            </PieChart>
          </ResponsiveContainer>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', justifyContent: 'center' }}>
            {allocations.map((a, i) => (
              <span key={i} style={{ fontSize: '11px', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: CHANNEL_COLORS[a.channel] || '#6B7280', display: 'inline-block' }} />
                {a.channel} ({a.percentage_of_total}%)
              </span>
            ))}
          </div>
        </div>

        {/* ROI by Channel */}
        <div style={{ background: 'white', borderRadius: '12px', border: '2px solid #E5E7EB', padding: '20px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: '700', marginBottom: '16px', color: '#111827' }}>ROAS by Channel</h3>
          {roiData.length > 0 ? (
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={roiData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" />
                <XAxis dataKey="channel" fontSize={11} tick={{ fill: '#6B7280' }} />
                <YAxis fontSize={11} tick={{ fill: '#6B7280' }} />
                <Tooltip contentStyle={{ borderRadius: '8px', fontSize: '13px' }} />
                <Bar dataKey="roas" fill="#6366F1" radius={[4, 4, 0, 0]} name="ROAS" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div style={{ height: '250px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#9CA3AF' }}>
              No ROAS data available yet
            </div>
          )}
        </div>
      </div>

      {/* Channel Breakdown Table */}
      <div style={{ background: 'white', borderRadius: '12px', border: '2px solid #E5E7EB', overflow: 'hidden', marginBottom: '24px' }}>
        <div style={{ padding: '16px 20px', borderBottom: '2px solid #E5E7EB' }}>
          <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#111827', margin: 0 }}>Channel Breakdown</h3>
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: '#F9FAFB' }}>
              <th style={{ padding: '10px 16px', textAlign: 'left', fontSize: '12px', fontWeight: '700', color: '#6B7280' }}>Channel</th>
              <th style={{ padding: '10px 16px', textAlign: 'right', fontSize: '12px', fontWeight: '700', color: '#6B7280' }}>Allocated</th>
              <th style={{ padding: '10px 16px', textAlign: 'right', fontSize: '12px', fontWeight: '700', color: '#6B7280' }}>Spent</th>
              <th style={{ padding: '10px 16px', textAlign: 'right', fontSize: '12px', fontWeight: '700', color: '#6B7280' }}>Remaining</th>
              <th style={{ padding: '10px 16px', textAlign: 'center', fontSize: '12px', fontWeight: '700', color: '#6B7280' }}>Usage</th>
              <th style={{ padding: '10px 16px', textAlign: 'right', fontSize: '12px', fontWeight: '700', color: '#6B7280' }}>CPL</th>
              <th style={{ padding: '10px 16px', textAlign: 'right', fontSize: '12px', fontWeight: '700', color: '#6B7280' }}>ROAS</th>
            </tr>
          </thead>
          <tbody>
            {allocations.map((a, i) => {
              const usage = (a.spent_amount / a.allocated_amount) * 100;
              return (
                <tr key={i} style={{ borderTop: '1px solid #F3F4F6' }}>
                  <td style={{ padding: '12px 16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: CHANNEL_COLORS[a.channel] || '#6B7280' }} />
                    <span style={{ fontSize: '14px', fontWeight: '600', color: '#111827' }}>{a.channel}</span>
                  </td>
                  <td style={{ padding: '12px 16px', textAlign: 'right', fontSize: '14px', color: '#374151' }}>{formatCurrency(a.allocated_amount)}</td>
                  <td style={{ padding: '12px 16px', textAlign: 'right', fontSize: '14px', fontWeight: '700', color: '#111827' }}>{formatCurrency(a.spent_amount)}</td>
                  <td style={{ padding: '12px 16px', textAlign: 'right', fontSize: '14px', color: a.remaining > 0 ? '#10B981' : '#EF4444' }}>{formatCurrency(a.remaining)}</td>
                  <td style={{ padding: '12px 16px' }}>
                    <div style={{ width: '100%', height: '6px', background: '#E5E7EB', borderRadius: '3px', overflow: 'hidden' }}>
                      <div style={{ width: `${Math.min(100, usage)}%`, height: '100%', borderRadius: '3px', background: usage > 90 ? '#EF4444' : usage > 70 ? '#F59E0B' : '#10B981' }} />
                    </div>
                  </td>
                  <td style={{ padding: '12px 16px', textAlign: 'right', fontSize: '14px', color: '#374151' }}>{a.cpl ? `$${a.cpl.toFixed(2)}` : '-'}</td>
                  <td style={{ padding: '12px 16px', textAlign: 'right', fontSize: '14px', fontWeight: '700', color: a.roas ? '#10B981' : '#9CA3AF' }}>{a.roas ? `${a.roas}x` : '-'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Recent Expenses */}
      <div style={{ background: 'white', borderRadius: '12px', border: '2px solid #E5E7EB', padding: '20px' }}>
        <h3 style={{ fontSize: '16px', fontWeight: '700', marginBottom: '16px', color: '#111827' }}>Recent Expenses</h3>
        {expenses.length === 0 ? (
          <p style={{ color: '#9CA3AF', textAlign: 'center', padding: '20px' }}>No expenses logged yet. Click "Log Expense" to start tracking.</p>
        ) : (
          expenses.slice(0, 10).map((exp, i) => (
            <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: i < expenses.length - 1 ? '1px solid #F3F4F6' : 'none' }}>
              <div>
                <div style={{ fontSize: '14px', fontWeight: '600', color: '#111827' }}>{exp.description}</div>
                <div style={{ fontSize: '12px', color: '#6B7280' }}>{exp.channel} | {exp.date}</div>
              </div>
              <div style={{ fontSize: '16px', fontWeight: '700', color: '#EF4444' }}>-{formatCurrency(exp.amount)}</div>
            </div>
          ))
        )}
      </div>

      {/* Add Expense Modal */}
      {showAddExpense && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div style={{ background: 'white', borderRadius: '16px', padding: '32px', width: '450px', maxWidth: '90vw' }}>
            <h3 style={{ fontSize: '20px', fontWeight: '800', marginBottom: '20px' }}>Log Expense</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <select value={newExpense.channel} onChange={e => setNewExpense(p => ({ ...p, channel: e.target.value }))} style={{ padding: '10px', borderRadius: '8px', border: '2px solid #E5E7EB' }}>
                {Object.keys(CHANNEL_COLORS).map(c => <option key={c} value={c}>{c}</option>)}
              </select>
              <input type="number" value={newExpense.amount || ''} onChange={e => setNewExpense(p => ({ ...p, amount: parseFloat(e.target.value) || 0 }))} placeholder="Amount ($)" style={{ padding: '10px', borderRadius: '8px', border: '2px solid #E5E7EB' }} />
              <input value={newExpense.description} onChange={e => setNewExpense(p => ({ ...p, description: e.target.value }))} placeholder="Description..." style={{ padding: '10px', borderRadius: '8px', border: '2px solid #E5E7EB' }} />
              <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                <button onClick={() => setShowAddExpense(false)} style={{ padding: '10px 20px', borderRadius: '8px', border: '2px solid #E5E7EB', background: 'white', cursor: 'pointer', fontWeight: '600' }}>Cancel</button>
                <button onClick={addExpense} style={{ padding: '10px 20px', borderRadius: '8px', border: 'none', background: '#6366F1', color: 'white', cursor: 'pointer', fontWeight: '700' }}>Add Expense</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Budget Modal */}
      {editingBudget && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div style={{ background: 'white', borderRadius: '16px', padding: '32px', width: '400px' }}>
            <h3 style={{ fontSize: '20px', fontWeight: '800', marginBottom: '20px' }}>Set Monthly Budget</h3>
            <input type="number" defaultValue={totalBudget} id="budget-input" style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '2px solid #E5E7EB', fontSize: '18px', fontWeight: '700', marginBottom: '16px' }} />
            <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
              <button onClick={() => setEditingBudget(false)} style={{ padding: '10px 20px', borderRadius: '8px', border: '2px solid #E5E7EB', background: 'white', cursor: 'pointer', fontWeight: '600' }}>Cancel</button>
              <button onClick={() => { const input = document.getElementById('budget-input') as HTMLInputElement; updateBudget(parseFloat(input.value) || 5000); }} style={{ padding: '10px 20px', borderRadius: '8px', border: 'none', background: '#6366F1', color: 'white', cursor: 'pointer', fontWeight: '700' }}>Save</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BudgetManager;
