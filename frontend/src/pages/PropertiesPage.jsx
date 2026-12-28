import React, { useEffect, useState } from 'react';
import { Building2, Plus, MapPin, Star, Trash2 } from 'lucide-react';
import api, { getErrMsg } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Badge, PageHeader, Modal, LoadingSpinner } from '../components/UI';

const EMPTY = {
  code: '', name: '', brand: 'Nexgile Luxury', property_type: 'Hotel',
  city: '', country: '', address: '', star_rating: 4.5, total_floors: 8,
  currency: 'USD', tax_rate: 12.0, timezone: 'UTC', manager_name: '', contact_email: '',
};

export default function PropertiesPage() {
  const { showToast } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);

  const load = async () => {
    try {
      setLoading(true);
      const res = await api.get('/properties');
      setItems(res.data);
    } catch (err) {
      showToast(getErrMsg(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      await api.post('/properties', { ...form, star_rating: Number(form.star_rating), total_floors: Number(form.total_floors), tax_rate: Number(form.tax_rate) });
      showToast(`Property "${form.name}" created in SQLite`);
      setOpen(false);
      setForm(EMPTY);
      load();
    } catch (err) {
      showToast(getErrMsg(err), 'error');
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Delete property "${name}" and its rooms?`)) return;
    try {
      await api.delete(`/properties/${id}`);
      showToast('Property deleted');
      load();
    } catch (err) {
      showToast(getErrMsg(err), 'error');
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div>
      <PageHeader
        title="Properties Portfolio"
        subtitle="Manage multi-brand hotels, resorts, tax configs, timezones & tenant segregation"
        actions={
          <button onClick={() => setOpen(true)} className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 text-white text-sm font-semibold flex items-center gap-1.5 shadow-sm">
            <Plus className="w-4 h-4" /> Add Property
          </button>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {items.map((p) => (
          <div key={p.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
            <div className="h-24 bg-gradient-to-r from-navy-900 via-blue-900 to-purple-900 p-5 flex items-start justify-between text-white">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-white/15">{p.code}</span>
                <h3 className="text-lg font-bold mt-1">{p.name}</h3>
              </div>
              <Badge status={p.status} />
            </div>
            <div className="p-5 flex-1 space-y-3 text-sm">
              <div className="flex items-center justify-between text-slate-600 text-xs">
                <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5 text-blue-600" /> {p.city}, {p.country}</span>
                <span className="flex items-center gap-1 font-semibold text-amber-600"><Star className="w-3.5 h-3.5 fill-amber-400" /> {p.star_rating}</span>
              </div>
              <p className="text-xs text-slate-500">{p.address || p.property_type} • Brand: {p.brand}</p>
              <div className="grid grid-cols-3 gap-2 pt-2">
                <div className="rounded-xl bg-slate-50 p-2.5 text-center">
                  <p className="text-lg font-bold text-slate-900">{p.room_count}</p>
                  <p className="text-[10px] uppercase text-slate-500 font-semibold">Rooms</p>
                </div>
                <div className="rounded-xl bg-emerald-50 p-2.5 text-center">
                  <p className="text-lg font-bold text-emerald-700">{p.available_rooms}</p>
                  <p className="text-[10px] uppercase text-emerald-600 font-semibold">Available</p>
                </div>
                <div className="rounded-xl bg-blue-50 p-2.5 text-center">
                  <p className="text-lg font-bold text-blue-700">{p.occupied_rooms}</p>
                  <p className="text-[10px] uppercase text-blue-600 font-semibold">Occupied</p>
                </div>
              </div>
              <div className="text-xs text-slate-500 flex justify-between pt-2 border-t border-slate-100">
                <span>Tax: <b>{p.tax_rate}%</b> • {p.currency}</span>
                <span>{p.timezone}</span>
              </div>
              <div className="flex items-center justify-between pt-2">
                <span className="text-xs text-slate-500 flex items-center gap-1"><Building2 className="w-3.5 h-3.5" /> GM: {p.manager_name || 'Assigned'}</span>
                <button onClick={() => handleDelete(p.id, p.name)} className="text-rose-500 hover:bg-rose-50 p-1.5 rounded-lg" title="Delete Property">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Add New Property">
        <form onSubmit={handleSave} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-600">Property Code *</label>
              <input required placeholder="NGH-TYO" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm border rounded-xl" />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">Brand</label>
              <input value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm border rounded-xl" />
            </div>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600">Property Name *</label>
            <input required placeholder="Nexgile Ginza Sky Hotel" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm border rounded-xl" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-600">City *</label>
              <input required value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm border rounded-xl" />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">Country *</label>
              <input required value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm border rounded-xl" />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-600">Currency</label>
              <select value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm border rounded-xl">
                <option>USD</option><option>EUR</option><option>GBP</option><option>INR</option><option>AED</option><option>JPY</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">Tax %</label>
              <input type="number" step="0.25" value={form.tax_rate} onChange={(e) => setForm({ ...form, tax_rate: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm border rounded-xl" />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">Rating</label>
              <input type="number" step="0.5" min="1" max="5" value={form.star_rating} onChange={(e) => setForm({ ...form, star_rating: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm border rounded-xl" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-600">Manager Name</label>
              <input value={form.manager_name} onChange={(e) => setForm({ ...form, manager_name: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm border rounded-xl" />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">Timezone</label>
              <input value={form.timezone} onChange={(e) => setForm({ ...form, timezone: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm border rounded-xl" />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-3">
            <button type="button" onClick={() => setOpen(false)} className="px-4 py-2 text-sm rounded-xl border">Cancel</button>
            <button type="submit" className="px-4 py-2 text-sm rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700">Save Property</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
