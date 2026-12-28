import React, { useEffect, useState } from 'react';
import { Download, Sparkles, Star, Users, TrendingDown, DollarSign } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts';
import api, { API_BASE, getErrMsg } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatMoney } from '../utils/localization';
import { PageHeader, StatCard, LoadingSpinner } from '../components/UI';

const COLORS = ['#10b981', '#f59e0b', '#ef4444', '#2563eb', '#7c3aed'];

export default function AnalyticsPage() {
  const { currency, showToast } = useAuth();
  const [data, setData] = useState(null);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.get('/analytics/overview'), api.get('/reports/saved')])
      .then(([aRes, rRes]) => {
        setData(aRes.data);
        setReports(rRes.data);
      })
      .catch((err) => showToast(getErrMsg(err), 'error'))
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Analytics, Guest Intelligence & Reports"
        subtitle="Customer segmentation, LTV, churn analysis, satisfaction drivers, proactive AI insights & CSV exports"
      />

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <StatCard title="Avg Guest Rating" value={`${data.metrics.avg_guest_rating} / 5`} icon={Star} accent="amber" subtitle={`${data.metrics.total_reviews} reviews`} />
        <StatCard title="Portfolio LTV" value={formatMoney(data.metrics.total_ltv, currency)} icon={DollarSign} accent="emerald" subtitle={`Avg ${formatMoney(data.metrics.avg_ltv, currency)}/guest`} />
        <StatCard title="Cancellation Rate" value={`${data.metrics.cancellation_rate}%`} icon={TrendingDown} accent="rose" subtitle="Reservation churn" />
        <StatCard title="Recoverable VAT" value={formatMoney(data.metrics.recoverable_vat, currency)} icon={Users} accent="purple" subtitle="Corporate claims" />
      </div>

      {/* Proactive AI Insights */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {data.insights.map((ins, idx) => (
          <div key={idx} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex gap-3">
            <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900">{ins.title}</p>
              <p className="text-xs text-slate-600 mt-1">{ins.detail}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <h3 className="text-sm font-bold text-slate-900 mb-3">Guest Segmentation & Lifetime Value</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.segments}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="segment" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="ltv" name="Lifetime Value ($)" fill="#2563eb" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <h3 className="text-sm font-bold text-slate-900 mb-3">Sentiment Drivers</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={data.sentiment} dataKey="value" nameKey="name" innerRadius={45} outerRadius={75}>
                  {data.sentiment.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <h3 className="text-sm font-bold text-slate-900 mb-3">Churn Risk Profile</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.churn_distribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="risk" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" name="Guests" fill="#7c3aed" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Export Center */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
        <h3 className="text-sm font-bold text-slate-900 mb-3">Self-Service CSV Export Center & Saved Reports</h3>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-4">
          {['reservations', 'guests', 'payments', 'expenses', 'channels'].map((rt) => (
            <a key={rt} href={`${API_BASE}/api/reports/export/${rt}`} className="px-4 py-3 rounded-xl border border-slate-200 hover:border-blue-500 hover:bg-blue-50/40 text-xs font-bold capitalize flex items-center justify-between transition">
              <span>{rt}.csv</span>
              <Download className="w-4 h-4 text-blue-600" />
            </a>
          ))}
        </div>
        <div className="divide-y divide-slate-100 text-xs">
          {reports.map((sr) => (
            <div key={sr.id} className="py-2 flex items-center justify-between">
              <span className="font-semibold text-slate-900">{sr.name} <span className="text-slate-400 font-normal">({sr.report_type})</span></span>
              <span className="text-slate-500">{sr.schedule} • By {sr.created_by}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
