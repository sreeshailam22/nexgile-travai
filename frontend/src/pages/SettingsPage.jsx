import React, { useEffect, useState } from 'react';
import { Shield, History, Globe, Users } from 'lucide-react';
import api, { getErrMsg } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { LANGUAGES, CURRENCIES, TIMEZONES } from '../utils/localization';
import { Badge, PageHeader, LoadingSpinner } from '../components/UI';

export default function SettingsPage() {
  const { user, language, currency, timezone, updatePrefs, showToast } = useAuth();
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.get('/users'), api.get('/roles'), api.get('/audit-logs')])
      .then(([uRes, rRes, lRes]) => {
        setUsers(uRes.data);
        setRoles(rRes.data);
        setLogs(lRes.data);
      })
      .catch((err) => showToast(getErrMsg(err), 'error'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Administration, RBAC & Audit History"
        subtitle="Global localization (60+ languages), multi-currency, roles, user directory & timestamped audit logs"
      />

      {/* Global Localization */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
        <h3 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-2"><Globe className="w-4 h-4 text-blue-600" /> Global Readiness Preferences</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="text-xs font-semibold text-slate-600">Interface Language ({LANGUAGES.length} supported)</label>
            <select value={language} onChange={(e) => { updatePrefs('language', e.target.value); showToast('Language updated'); }} className="mt-1 w-full px-3 py-2 text-sm border rounded-xl">
              {LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.name}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600">Display Currency</label>
            <select value={currency} onChange={(e) => { updatePrefs('currency', e.target.value); showToast('Currency formatting updated'); }} className="mt-1 w-full px-3 py-2 text-sm border rounded-xl">
              {Object.entries(CURRENCIES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600">Timezone</label>
            <select value={timezone} onChange={(e) => { updatePrefs('timezone', e.target.value); showToast('Timezone updated'); }} className="mt-1 w-full px-3 py-2 text-sm border rounded-xl">
              {TIMEZONES.map((tz) => <option key={tz} value={tz}>{tz}</option>)}
            </select>
          </div>
        </div>
        <p className="text-xs text-slate-500 mt-3">Active Session: <b>{user?.full_name}</b> ({user?.email}) — Role: <b>{user?.role_name}</b></p>
      </div>

      {/* Users & Roles */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-3.5 border-b flex items-center gap-2">
            <Users className="w-4 h-4 text-purple-600" />
            <h3 className="text-sm font-bold text-slate-900">Portal Users ({users.length})</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-2.5 text-left">Name</th>
                  <th className="px-4 py-2.5 text-left">Email</th>
                  <th className="px-4 py-2.5 text-left">Role</th>
                  <th className="px-4 py-2.5 text-left">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="px-4 py-2.5 font-semibold text-slate-900">{u.full_name}</td>
                    <td className="px-4 py-2.5 text-slate-600">{u.email}</td>
                    <td className="px-4 py-2.5 font-medium text-blue-700">{u.role_name}</td>
                    <td className="px-4 py-2.5"><Badge status={u.is_active ? 'Active' : 'Cancelled'}>{u.is_active ? 'Active' : 'Disabled'}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <h3 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-2"><Shield className="w-4 h-4 text-emerald-600" /> Role Definitions ({roles.length})</h3>
          <div className="space-y-2 max-h-72 overflow-y-auto scrollbar-thin pr-1">
            {roles.map((r) => (
              <div key={r.id} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                <p className="text-xs font-bold text-slate-900">{r.name}</p>
                <p className="text-[11px] text-slate-500 mt-0.5">{r.description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Audit Log */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-3.5 border-b flex items-center gap-2">
          <History className="w-4 h-4 text-blue-600" />
          <h3 className="text-sm font-bold text-slate-900">Timestamped Audit History</h3>
        </div>
        <div className="overflow-x-auto max-h-80">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 uppercase text-slate-500">
              <tr>
                <th className="px-4 py-2.5 text-left">Actor</th>
                <th className="px-4 py-2.5 text-left">Action</th>
                <th className="px-4 py-2.5 text-left">Entity</th>
                <th className="px-4 py-2.5 text-left">Details</th>
                <th className="px-4 py-2.5 text-left">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.map((l) => (
                <tr key={l.id}>
                  <td className="px-4 py-2 font-semibold">{l.actor} <span className="text-slate-400 font-normal">({l.role})</span></td>
                  <td className="px-4 py-2 font-mono text-purple-700 font-semibold">{l.action}</td>
                  <td className="px-4 py-2">{l.entity} #{l.entity_id}</td>
                  <td className="px-4 py-2 text-slate-600">{l.details}</td>
                  <td className="px-4 py-2 text-slate-400">{String(l.created_at).slice(0, 19).replace('T', ' ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
