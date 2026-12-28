import React, { useEffect, useState } from 'react';
import { Sparkles, TrendingUp, DollarSign, Percent, BarChart2 } from 'lucide-react';
import { ResponsiveContainer, ComposedChart, Line, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';
import api, { getErrMsg } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatMoney } from '../utils/localization';
import { PageHeader, StatCard, LoadingSpinner } from '../components/UI';

export default function RevenuePage() {
  const { currency, showToast } = useAuth();
  const [rates, setRates] = useState([]);
  const [forecast, setForecast] = useState([]);
  const [kpis, setKpis] = useState({});
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      setLoading(true);
      const [rRes, fRes, dRes] = await Promise.all([
        api.get('/revenue/rates'),
        api.get('/revenue/forecast'),
        api.get('/dashboard/summary'),
      ]);
      setRates(rRes.data);
      setForecast(fRes.data);
      setKpis(dRes.data.kpis);
    } catch (err) {
      showToast(getErrMsg(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const applyAI = async (id) => {
    try {
      await api.post(`/revenue/rates/${id}/apply-ai`);
      showToast('AI recommended dynamic rate applied with guardrail verification');
      load();
    } catch (err) {
      showToast(getErrMsg(err), 'error');
    }
  };

  const overrideRate = async (id, current) => {
    const val = window.prompt('Enter new active nightly rate (USD):', String(current));
    if (!val) return;
    try {
      await api.put(`/revenue/rates/${id}`, { active_rate: Number(val), override_by: 'Revenue Manager' });
      showToast('Dynamic rate updated & logged to audit trail');
      load();
    } catch (err) {
      showToast(getErrMsg(err), 'error');
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Revenue Management & Dynamic Pricing"
        subtitle="Occupancy, ADR, RevPAR, 14-day AI demand forecast & competitor rate monitoring"
      />

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <StatCard title="Occupancy Rate" value={`${kpis.occupancy_pct || 0}%`} icon={Percent} accent="purple" subtitle="Portfolio live" />
        <StatCard title="ADR" value={formatMoney(kpis.adr || 0, currency)} icon={DollarSign} accent="blue" subtitle="Average Daily Rate" />
        <StatCard title="RevPAR" value={formatMoney(kpis.revpar || 0, currency)} icon={TrendingUp} accent="emerald" subtitle="Rev Per Avail Room" />
        <StatCard title="Booked Revenue" value={formatMoney(kpis.booked_revenue || 0, currency)} icon={BarChart2} accent="cyan" subtitle="Active reservations" />
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
        <h3 className="text-sm font-bold text-slate-900">14-Day AI Demand & RevPAR Forecast</h3>
        <p className="text-xs text-slate-500 mb-4">Python heuristic forecast factoring weekend compression & baseline ADR</p>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={forecast}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
              <YAxis yAxisId="left" tick={{ fontSize: 11 }} />
              <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend />
              <Bar yAxisId="left" dataKey="projected_revenue" name="Projected Rev ($)" fill="#2563eb" radius={[6, 6, 0, 0]} />
              <Line yAxisId="right" type="monotone" dataKey="forecast_occupancy" name="Occupancy (%)" stroke="#7c3aed" strokeWidth={2.5} dot={{ r: 3 }} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
        <div className="px-5 py-4 border-b border-slate-100">
          <h3 className="text-sm font-bold text-slate-900">Dynamic Room Pricing & Competitor Comparison</h3>
          <p className="text-xs text-slate-500">Min/max guardrails enforced automatically on override</p>
        </div>
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3 text-left">Property / Room Type</th>
              <th className="px-4 py-3 text-right">Base</th>
              <th className="px-4 py-3 text-right">Competitor Avg</th>
              <th className="px-4 py-3 text-right">AI Suggested</th>
              <th className="px-4 py-3 text-right">Active Rate</th>
              <th className="px-4 py-3 text-left">AI Rationale</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rates.map((r) => (
              <tr key={r.id} className="hover:bg-slate-50">
                <td className="px-4 py-3">
                  <p className="font-semibold text-slate-900">{r.room_type}</p>
                  <p className="text-[11px] text-slate-500">{r.property_name} • Demand {r.demand_index}x</p>
                </td>
                <td className="px-4 py-3 text-right text-xs">{formatMoney(r.base_rate, currency)}</td>
                <td className="px-4 py-3 text-right text-xs font-medium text-slate-600">{formatMoney(r.competitor_avg_rate, currency)}</td>
                <td className="px-4 py-3 text-right text-xs font-bold text-purple-700">{formatMoney(r.recommended_rate, currency)}</td>
                <td className="px-4 py-3 text-right font-bold text-blue-700">{formatMoney(r.active_rate, currency)}</td>
                <td className="px-4 py-3 text-[11px] text-slate-500 max-w-xs">{r.ai_rationale}</td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-1.5">
                    <button onClick={() => applyAI(r.id)} className="px-2.5 py-1 rounded-lg bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold flex items-center gap-1">
                      <Sparkles className="w-3 h-3" /> Apply AI
                    </button>
                    <button onClick={() => overrideRate(r.id, r.active_rate)} className="px-2.5 py-1 rounded-lg border text-xs font-semibold hover:bg-slate-100">
                      Override
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
