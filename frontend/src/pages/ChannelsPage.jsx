import React, { useEffect, useState } from 'react';
import { RefreshCw, Network, AlertCircle, CheckCircle2 } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts';
import api, { getErrMsg } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatMoney } from '../utils/localization';
import { Badge, PageHeader, LoadingSpinner } from '../components/UI';

export default function ChannelsPage() {
  const { currency, showToast } = useAuth();
  const [channels, setChannels] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      setLoading(true);
      const res = await api.get('/channels');
      setChannels(res.data);
    } catch (err) {
      showToast(getErrMsg(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const syncOne = async (id, name) => {
    try {
      await api.post(`/channels/${id}/sync`);
      showToast(`${name} synchronized — parity restored & errors cleared`);
      load();
    } catch (err) {
      showToast(getErrMsg(err), 'error');
    }
  };

  const syncAll = async () => {
    try {
      await api.post('/channels/sync-all');
      showToast('All distribution channels synchronized!');
      load();
    } catch (err) {
      showToast(getErrMsg(err), 'error');
    }
  };

  const toggleStopSell = async (ch) => {
    try {
      await api.put(`/channels/${ch.id}`, { stop_sell: !ch.stop_sell });
      showToast(`${ch.name} Stop-Sell ${!ch.stop_sell ? 'ENABLED' : 'DISABLED'}`);
      load();
    } catch (err) {
      showToast(getErrMsg(err), 'error');
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Distribution & Channel Management"
        subtitle="Central inventory, OTA/GDS/Metasearch sync, allotments, stop-sell & rate parity checks (simulated)"
        actions={
          <button onClick={syncAll} className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 text-white text-sm font-semibold flex items-center gap-1.5">
            <RefreshCw className="w-4 h-4" /> Sync All Channels
          </button>
        }
      />

      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
        <h3 className="text-sm font-bold text-slate-900 mb-3">Channel Revenue & Booking Performance</h3>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={channels}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="gross_revenue" name="Gross Revenue ($)" fill="#2563eb" radius={[6, 6, 0, 0]} />
              <Bar dataKey="bookings_count" name="Bookings" fill="#7c3aed" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3 text-left">Channel</th>
              <th className="px-4 py-3 text-left">Type</th>
              <th className="px-4 py-3 text-right">Allotment</th>
              <th className="px-4 py-3 text-right">Comm %</th>
              <th className="px-4 py-3 text-right">Gross Rev</th>
              <th className="px-4 py-3 text-left">Parity</th>
              <th className="px-4 py-3 text-left">Errors</th>
              <th className="px-4 py-3 text-left">Stop-Sell</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {channels.map((ch) => (
              <tr key={ch.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-semibold text-slate-900 flex items-center gap-2">
                  <Network className="w-4 h-4 text-blue-600" /> {ch.name}
                </td>
                <td className="px-4 py-3 text-xs">{ch.channel_type}</td>
                <td className="px-4 py-3 text-right text-xs font-semibold">{ch.active_allotment}</td>
                <td className="px-4 py-3 text-right text-xs">{ch.commission_rate}%</td>
                <td className="px-4 py-3 text-right font-bold">{formatMoney(ch.gross_revenue, currency)}</td>
                <td className="px-4 py-3"><Badge status={ch.rate_parity_status === 'In Parity' ? 'Connected' : 'Warning'}>{ch.rate_parity_status}</Badge></td>
                <td className="px-4 py-3 text-xs">
                  {ch.error_queue_count > 0 ? (
                    <span className="text-rose-600 font-semibold flex items-center gap-1"><AlertCircle className="w-3.5 h-3.5" /> {ch.error_queue_count}</span>
                  ) : (
                    <span className="text-emerald-600 flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5" /> 0</span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <button
                    onClick={() => toggleStopSell(ch)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${ch.stop_sell ? 'bg-rose-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                  >
                    {ch.stop_sell ? 'STOPPED' : 'Open'}
                  </button>
                </td>
                <td className="px-4 py-3 text-right">
                  <button onClick={() => syncOne(ch.id, ch.name)} className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 text-xs font-semibold inline-flex items-center gap-1">
                    <RefreshCw className="w-3 h-3" /> Sync
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
