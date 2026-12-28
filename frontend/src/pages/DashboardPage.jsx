import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Building2, BedDouble, CheckCircle, Users, CalendarCheck, DollarSign,
  Percent, Clock, LogIn, LogOut, Wrench, RefreshCw, ArrowUpRight, Sparkles, Bot, TrendingUp, Plane
} from 'lucide-react';
import {
  ResponsiveContainer, AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, Legend
} from 'recharts';
import api, { getErrMsg } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatMoney } from '../utils/localization';
import { Badge, StatCard, PageHeader, LoadingSpinner } from '../components/UI';

const COLORS = ['#2563eb', '#7c3aed', '#06b6d4', '#10b981', '#f59e0b', '#ec4899', '#64748b', '#0ea5e9'];

export default function DashboardPage() {
  const { user, currency, showToast } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      setLoading(true);
      const res = await api.get('/dashboard/summary');
      setData(res.data);
    } catch (err) {
      showToast(getErrMsg(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleAction = async (type, id) => {
    try {
      await api.post(`/reservations/${id}/${type}`);
      showToast(type === 'check-in' ? 'Guest checked in & Digital Key issued' : 'Guest checked out; room queued for cleaning');
      load();
    } catch (err) {
      showToast(getErrMsg(err), 'error');
    }
  };

  if (loading || !data) return <LoadingSpinner />;
  const { kpis } = data;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome back, ${user?.full_name?.split(' ')[0] || 'Leader'}`}
        subtitle={`${user?.role_name || 'Administrator'} Dashboard • Live operational metrics calculated from SQLite`}
        actions={
          <>
            <button onClick={load} className="px-3.5 py-2 text-xs font-semibold rounded-xl border border-slate-300 bg-white hover:bg-slate-50 flex items-center gap-1.5">
              <RefreshCw className="w-3.5 h-3.5" /> Refresh Live Data
            </button>
            <button onClick={() => navigate('/reservations')} className="px-4 py-2 text-xs font-semibold rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 text-white hover:opacity-95 shadow-sm flex items-center gap-1.5">
              New Reservation <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </>
        }
      />

      {/* Executive AI Daily Briefing */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-navy-900 via-blue-900 to-purple-900 text-white p-5 lg:p-6 shadow-lg">
        <div className="absolute -right-12 -top-12 w-56 h-56 rounded-full bg-blue-500/20 blur-2xl" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-3xl">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 text-[11px] font-semibold tracking-wide text-blue-200">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" /> AI Executive Daily Briefing • Real-Time SQLite Telemetry
            </div>
            <h2 className="text-lg lg:text-xl font-bold leading-snug">
              Portfolio is at <span className="text-emerald-300">{kpis.occupancy_pct}% occupancy</span> with{' '}
              <span className="text-blue-200">{formatMoney(kpis.revpar, currency)} RevPAR</span> and{' '}
              <span className="text-purple-200">{kpis.available_rooms} rooms ready</span> for check-in.
            </h2>
            <p className="text-xs text-slate-200/90">
              {data.pending_checkins.length} arriving guest(s) in queue, {kpis.pending_bookings} pending booking(s), and{' '}
              {kpis.open_maintenance_count} open maintenance ticket(s). Switch roles in the top bar anytime to preview every department's workspace.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <button onClick={() => navigate('/revenue')} className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-semibold flex items-center gap-1.5 border border-white/15 transition">
              <TrendingUp className="w-3.5 h-3.5 text-emerald-300" /> Dynamic Pricing
            </button>
            <button onClick={() => navigate('/concierge')} className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-semibold flex items-center gap-1.5 border border-white/15 transition">
              <Bot className="w-3.5 h-3.5 text-blue-300" /> AI Concierge
            </button>
            <button onClick={() => navigate('/marketplace')} className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-xs font-bold flex items-center gap-1.5 shadow-sm transition">
              <Plane className="w-3.5 h-3.5" /> Marketplace
            </button>
          </div>
        </div>
      </div>

      {/* 8 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Properties" value={kpis.total_properties} subtitle="Active across global hubs" icon={Building2} accent="blue" />
        <StatCard title="Total Rooms" value={kpis.total_rooms} subtitle={`${kpis.cleaning_rooms} cleaning • ${kpis.maintenance_rooms} maint.`} icon={BedDouble} accent="purple" />
        <StatCard title="Available Rooms" value={kpis.available_rooms} subtitle="Ready for instant check-in" icon={CheckCircle} accent="emerald" />
        <StatCard title="Occupied Rooms" value={kpis.occupied_rooms} subtitle={`ADR: ${formatMoney(kpis.adr, currency)}`} icon={Users} accent="cyan" />
        <StatCard title="Total Reservations" value={kpis.total_reservations} subtitle={`${kpis.marketplace_bookings} marketplace PNRs`} icon={CalendarCheck} accent="blue" />
        <StatCard title="Collected Revenue" value={formatMoney(kpis.total_revenue, currency)} trend="+14.2%" subtitle="from live payments" icon={DollarSign} accent="emerald" />
        <StatCard title="Occupancy Rate" value={`${kpis.occupancy_pct}%`} subtitle={`RevPAR: ${formatMoney(kpis.revpar, currency)}`} icon={Percent} accent="purple" />
        <StatCard title="Pending Bookings" value={kpis.pending_bookings} subtitle={`${kpis.open_maintenance_count} open maint. tickets`} icon={Clock} accent="amber" />
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Monthly Revenue & AI Forecast</h3>
              <p className="text-xs text-slate-500">Actual revenue trajectory vs predicted demand curve</p>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-blue-50 text-blue-700">Live SQLite</span>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.monthly_revenue}>
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} stroke="#64748b" />
                <YAxis tick={{ fontSize: 12 }} stroke="#64748b" />
                <Tooltip />
                <Legend />
                <Area type="monotone" dataKey="revenue" name="Revenue ($)" stroke="#2563eb" strokeWidth={2.5} fill="url(#revGrad)" />
                <Area type="monotone" dataKey="forecast" name="AI Forecast ($)" stroke="#7c3aed" strokeDasharray="5 5" strokeWidth={2} fill="none" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <h3 className="text-sm font-bold text-slate-900">Booking Channel Distribution</h3>
          <p className="text-xs text-slate-500 mb-3">Gross revenue contribution by source</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={data.channel_distribution} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={52} outerRadius={82} paddingAngle={2}>
                  {data.channel_distribution.map((_, idx) => (
                    <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(v) => formatMoney(v, currency)} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <h3 className="text-sm font-bold text-slate-900">Occupancy & Booking Trends</h3>
          <p className="text-xs text-slate-500 mb-3">6-month occupancy percentage and reservation volume</p>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.monthly_revenue}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} stroke="#64748b" />
                <YAxis tick={{ fontSize: 12 }} stroke="#64748b" />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="occupancy" name="Occupancy (%)" stroke="#7c3aed" strokeWidth={2.5} dot={{ r: 4 }} />
                <Line type="monotone" dataKey="bookings" name="Bookings" stroke="#06b6d4" strokeWidth={2.5} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <h3 className="text-sm font-bold text-slate-900">Live Room Status</h3>
          <p className="text-xs text-slate-500 mb-3">Real-time housekeeping board</p>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.room_status}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="status" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                  {data.room_status.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <h3 className="text-sm font-bold text-slate-900">Payment Summary</h3>
          <p className="text-xs text-slate-500 mb-3">Collected totals by method</p>
          <div className="space-y-3 mt-4">
            {data.payment_summary.map((pm, idx) => (
              <div key={pm.method} className="space-y-1">
                <div className="flex justify-between text-xs font-medium">
                  <span className="text-slate-600">{pm.method}</span>
                  <span className="text-slate-900 font-semibold">{formatMoney(pm.amount, currency)}</span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${Math.min(100, (pm.amount / Math.max(1, kpis.total_revenue)) * 100)}%`,
                      backgroundColor: COLORS[idx % COLORS.length],
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Activity Grids */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Pending Check-ins / Check-outs */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <h3 className="text-sm font-bold text-slate-900 mb-3">Front Desk Queue — Check-Ins & Check-Outs</h3>
          <div className="space-y-2.5">
            {data.pending_checkins.slice(0, 3).map((r) => (
              <div key={`in-${r.id}`} className="flex items-center justify-between p-3 rounded-xl bg-blue-50/50 border border-blue-100">
                <div>
                  <p className="text-xs font-bold text-slate-900">{r.guest_name} <span className="text-slate-500 font-normal">• {r.confirmation_code}</span></p>
                  <p className="text-[11px] text-slate-500">Room {r.room_number} • Arriving {r.check_in_date}</p>
                </div>
                <button
                  onClick={() => handleAction('check-in', r.id)}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1"
                >
                  <LogIn className="w-3.5 h-3.5" /> Check In
                </button>
              </div>
            ))}
            {data.pending_checkouts.slice(0, 3).map((r) => (
              <div key={`out-${r.id}`} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div>
                  <p className="text-xs font-bold text-slate-900">{r.guest_name} <span className="text-slate-500 font-normal">• Room {r.room_number}</span></p>
                  <p className="text-[11px] text-slate-500">Checked-In • Departing {r.check_out_date}</p>
                </div>
                <button
                  onClick={() => handleAction('check-out', r.id)}
                  className="px-3 py-1.5 rounded-lg bg-navy-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1"
                >
                  <LogOut className="w-3.5 h-3.5" /> Check Out
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Payments & Maintenance */}
        <div className="space-y-5">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <h3 className="text-sm font-bold text-slate-900 mb-3">Recent Payments</h3>
            <div className="divide-y divide-slate-100">
              {data.recent_payments.slice(0, 4).map((p) => (
                <div key={p.id} className="py-2.5 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-semibold text-slate-900">{p.guest_name}</p>
                    <p className="text-slate-500">{p.transaction_ref} • {p.payment_method}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-emerald-700">{formatMoney(p.amount, currency)}</p>
                    <Badge status={p.status} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <Wrench className="w-4 h-4 text-rose-500" /> Open Maintenance Alerts
              </h3>
              <button onClick={() => navigate('/maintenance')} className="text-xs font-semibold text-blue-600 hover:underline">View all</button>
            </div>
            <div className="space-y-2">
              {data.open_maintenance.slice(0, 3).map((m) => (
                <div key={m.id} className="flex items-center justify-between text-xs p-2.5 rounded-xl bg-rose-50/40 border border-rose-100">
                  <div>
                    <p className="font-semibold text-slate-900">{m.title}</p>
                    <p className="text-slate-500">Room {m.room_number} • {m.assigned_to}</p>
                  </div>
                  <Badge status={m.status} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Recent Reservations Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">Recent Reservations</h3>
          <button onClick={() => navigate('/reservations')} className="text-xs font-semibold text-blue-600 hover:underline">Manage all →</button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3 text-left">Code</th>
                <th className="px-4 py-3 text-left">Guest</th>
                <th className="px-4 py-3 text-left">Property / Room</th>
                <th className="px-4 py-3 text-left">Dates</th>
                <th className="px-4 py-3 text-left">Source</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3 text-left">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.recent_reservations.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-mono text-xs font-semibold text-blue-700">{r.confirmation_code}</td>
                  <td className="px-4 py-3 font-medium text-slate-900">{r.guest_name}</td>
                  <td className="px-4 py-3 text-slate-600 text-xs">{r.property_name} • Rm {r.room_number}</td>
                  <td className="px-4 py-3 text-slate-600 text-xs">{r.check_in_date} → {r.check_out_date}</td>
                  <td className="px-4 py-3 text-slate-600 text-xs">{r.source}</td>
                  <td className="px-4 py-3 text-right font-semibold text-slate-900">{formatMoney(r.total_amount, currency)}</td>
                  <td className="px-4 py-3"><Badge status={r.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
