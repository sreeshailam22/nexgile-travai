import React, { useEffect, useState } from 'react';
import { Plus, CheckCircle2, AlertTriangle } from 'lucide-react';
import api, { getErrMsg } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatMoney } from '../utils/localization';
import { Badge, PageHeader, Modal, LoadingSpinner } from '../components/UI';

export default function MaintenancePage() {
  const { currency, showToast } = useAuth();
  const [items, setItems] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    property_id: '', room_id: '', title: '', category: 'HVAC',
    priority: 'Medium', assigned_to: 'David Chen', estimated_cost: 0, out_of_order: false, description: '',
  });

  const load = async () => {
    try {
      setLoading(true);
      const [mRes, rRes, pRes] = await Promise.all([api.get('/maintenance'), api.get('/rooms'), api.get('/properties')]);
      setItems(mRes.data);
      setRooms(rRes.data);
      setProperties(pRes.data);
      if (!form.property_id && pRes.data[0]) setForm((f) => ({ ...f, property_id: pRes.data[0].id }));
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
      await api.post('/maintenance', {
        ...form,
        property_id: Number(form.property_id),
        room_id: form.room_id ? Number(form.room_id) : null,
        estimated_cost: Number(form.estimated_cost),
      });
      showToast('Maintenance ticket created in SQLite');
      setOpen(false);
      setForm((f) => ({ ...f, title: '', description: '' }));
      load();
    } catch (err) {
      showToast(getErrMsg(err), 'error');
    }
  };

  const resolveTicket = async (id) => {
    try {
      await api.put(`/maintenance/${id}`, { status: 'Resolved' });
      showToast('Ticket resolved — affected room returned to Available');
      load();
    } catch (err) {
      showToast(getErrMsg(err), 'error');
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div>
      <PageHeader
        title="Maintenance & Engineering"
        subtitle="Work orders, HVAC/IoT smart-lock tickets, Out-of-Order control & repair costs"
        actions={
          <button onClick={() => setOpen(true)} className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 text-white text-sm font-semibold flex items-center gap-1.5">
            <Plus className="w-4 h-4" /> Submit Request
          </button>
        }
      />

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3 text-left">Issue</th>
              <th className="px-4 py-3 text-left">Room</th>
              <th className="px-4 py-3 text-left">Category</th>
              <th className="px-4 py-3 text-left">Assigned</th>
              <th className="px-4 py-3 text-right">Est. Cost</th>
              <th className="px-4 py-3 text-left">Status</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.map((m) => (
              <tr key={m.id} className="hover:bg-slate-50">
                <td className="px-4 py-3">
                  <p className="font-semibold text-slate-900 flex items-center gap-1.5">
                    {m.out_of_order && <AlertTriangle className="w-3.5 h-3.5 text-rose-500" title="Out of Order" />}
                    {m.title}
                  </p>
                  <p className="text-xs text-slate-500">{m.description || m.property_name}</p>
                </td>
                <td className="px-4 py-3 text-xs font-medium">Rm {m.room_number}</td>
                <td className="px-4 py-3 text-xs">{m.category}</td>
                <td className="px-4 py-3 text-xs">{m.assigned_to}</td>
                <td className="px-4 py-3 text-right text-xs font-semibold">{formatMoney(m.estimated_cost, currency)}</td>
                <td className="px-4 py-3"><Badge status={m.status} /></td>
                <td className="px-4 py-3 text-right">
                  {m.status !== 'Resolved' && (
                    <button onClick={() => resolveTicket(m.id)} className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold inline-flex items-center gap-1 hover:bg-emerald-700">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Resolve
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Submit Maintenance Request">
        <form onSubmit={handleSave} className="space-y-3">
          <div>
            <label className="text-xs font-semibold text-slate-600">Title *</label>
            <input required placeholder="e.g., HVAC Cooling Issue" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm border rounded-xl" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-600">Property</label>
              <select value={form.property_id} onChange={(e) => setForm({ ...form, property_id: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm border rounded-xl">
                {properties.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">Room</label>
              <select value={form.room_id} onChange={(e) => setForm({ ...form, room_id: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm border rounded-xl">
                <option value="">Common Area</option>
                {rooms.map((r) => <option key={r.id} value={r.id}>Rm {r.room_number} ({r.property_name})</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-600">Category</label>
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm border rounded-xl">
                <option>HVAC</option><option>Plumbing</option><option>Electrical</option><option>IoT/Key</option><option>Furniture</option><option>General</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">Priority</label>
              <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm border rounded-xl">
                <option>Low</option><option>Medium</option><option>High</option><option>Urgent</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">Est. Cost ($)</label>
              <input type="number" value={form.estimated_cost} onChange={(e) => setForm({ ...form, estimated_cost: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm border rounded-xl" />
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
            <input type="checkbox" checked={form.out_of_order} onChange={(e) => setForm({ ...form, out_of_order: e.target.checked })} className="rounded" />
            Mark room as Out of Order / Maintenance immediately
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="px-4 py-2 text-sm rounded-xl border">Cancel</button>
            <button type="submit" className="px-4 py-2 text-sm rounded-xl bg-blue-600 text-white font-semibold">Submit Ticket</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
