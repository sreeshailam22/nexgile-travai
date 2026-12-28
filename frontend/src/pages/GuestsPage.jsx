import React, { useEffect, useState } from 'react';
import { Plus, Search, Award, Mail, Trash2 } from 'lucide-react';
import api, { getErrMsg } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatMoney } from '../utils/localization';
import { Badge, PageHeader, Modal, LoadingSpinner } from '../components/UI';

const EMPTY = {
  first_name: '', last_name: '', email: '', phone: '',
  nationality: 'United States', vip_tier: 'Standard', segment: 'Leisure', preferences: '',
};

export default function GuestsPage() {
  const { currency, showToast } = useAuth();
  const [guests, setGuests] = useState([]);
  const [search, setSearch] = useState('');
  const [segment, setSegment] = useState('All');
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);

  const load = async () => {
    try {
      setLoading(true);
      const res = await api.get('/guests', { params: { segment, search } });
      setGuests(res.data);
    } catch (err) {
      showToast(getErrMsg(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [segment]);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      await api.post('/guests', form);
      showToast(`Guest ${form.first_name} ${form.last_name} registered with 250 bonus loyalty points`);
      setOpen(false);
      setForm(EMPTY);
      load();
    } catch (err) {
      showToast(getErrMsg(err), 'error');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete guest profile?')) return;
    try {
      await api.delete(`/guests/${id}`);
      showToast('Guest deleted');
      load();
    } catch (err) {
      showToast(getErrMsg(err), 'error');
    }
  };

  const filtered = guests.filter(
    (g) => !search || `${g.first_name} ${g.last_name} ${g.email}`.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <PageHeader
        title="Guest Profiles & CRM"
        subtitle="360° guest history, preferences, loyalty enrollment, LTV & churn-risk intelligence"
        actions={
          <button onClick={() => setOpen(true)} className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 text-white text-sm font-semibold flex items-center gap-1.5">
            <Plus className="w-4 h-4" /> Add Guest
          </button>
        }
      />

      <div className="bg-white rounded-2xl border border-slate-200 p-4 mb-5 flex flex-col sm:flex-row gap-3 justify-between">
        <div className="flex flex-wrap gap-1.5">
          {['All', 'Leisure', 'Business', 'Luxury', 'Family', 'Group'].map((s) => (
            <button key={s} onClick={() => setSegment(s)} className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${segment === s ? 'bg-navy-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
              {s}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search guest name or email..." className="w-full pl-9 pr-3 py-1.5 text-sm border border-slate-200 rounded-xl outline-none" />
        </div>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3 text-left">Guest</th>
                <th className="px-4 py-3 text-left">Contact</th>
                <th className="px-4 py-3 text-left">Segment / VIP</th>
                <th className="px-4 py-3 text-left">Loyalty</th>
                <th className="px-4 py-3 text-right">Stays</th>
                <th className="px-4 py-3 text-right">LTV</th>
                <th className="px-4 py-3 text-left">Churn Risk</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((g) => (
                <tr key={g.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-semibold text-slate-900">
                    {g.first_name} {g.last_name}
                    <p className="text-[11px] font-normal text-slate-500">{g.nationality}</p>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    <div className="flex items-center gap-1"><Mail className="w-3 h-3" /> {g.email}</div>
                    <div>{g.phone || '—'}</div>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <span className="font-semibold text-slate-800">{g.segment}</span>
                    <p className="text-purple-600 font-medium">{g.vip_tier}</p>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <span className="inline-flex items-center gap-1 font-semibold text-amber-700"><Award className="w-3.5 h-3.5" /> {g.loyalty_tier}</span>
                    <p className="text-slate-500">{(g.loyalty_points || 0).toLocaleString()} pts</p>
                  </td>
                  <td className="px-4 py-3 text-right font-medium">{g.total_stays}</td>
                  <td className="px-4 py-3 text-right font-bold text-slate-900">{formatMoney(g.lifetime_value, currency)}</td>
                  <td className="px-4 py-3">
                    <Badge status={g.churn_risk === 'Low' ? 'Available' : g.churn_risk === 'Medium' ? 'Warning' : 'Maintenance'}>
                      {g.churn_risk}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => handleDelete(g.id)} className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg" title="Delete">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Add New Guest">
        <form onSubmit={handleSave} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-600">First Name *</label>
              <input required value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm border rounded-xl" />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">Last Name *</label>
              <input required value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm border rounded-xl" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-600">Email *</label>
              <input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm border rounded-xl" />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">Phone</label>
              <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm border rounded-xl" />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-600">Nationality</label>
              <input value={form.nationality} onChange={(e) => setForm({ ...form, nationality: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm border rounded-xl" />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">Segment</label>
              <select value={form.segment} onChange={(e) => setForm({ ...form, segment: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm border rounded-xl">
                <option>Leisure</option><option>Business</option><option>Luxury</option><option>Family</option><option>Group</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">VIP Tier</label>
              <select value={form.vip_tier} onChange={(e) => setForm({ ...form, vip_tier: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm border rounded-xl">
                <option>Standard</option><option>Silver</option><option>Gold</option><option>Platinum</option><option>VIP</option>
              </select>
            </div>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600">Preferences</label>
            <textarea rows={2} value={form.preferences} onChange={(e) => setForm({ ...form, preferences: e.target.value })} placeholder="High floor, pillow preferences, allergies..." className="mt-1 w-full px-3 py-2 text-sm border rounded-xl" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="px-4 py-2 text-sm rounded-xl border">Cancel</button>
            <button type="submit" className="px-4 py-2 text-sm rounded-xl bg-blue-600 text-white font-semibold">Save Guest</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
