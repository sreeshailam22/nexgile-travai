import React, { useEffect, useState } from 'react';
import { Plus, CheckCircle2, Sparkles } from 'lucide-react';
import api, { getErrMsg } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Badge, PageHeader, Modal, LoadingSpinner } from '../components/UI';

export default function HousekeepingPage() {
  const { showToast } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    property_id: '', room_id: '', task_type: 'Turnover Cleaning',
    assigned_to: 'Maria Santos', priority: 'Medium', notes: '',
  });

  const load = async () => {
    try {
      setLoading(true);
      const [tRes, rRes, invRes] = await Promise.all([
        api.get('/housekeeping'),
        api.get('/rooms'),
        api.get('/inventory'),
      ]);
      setTasks(tRes.data);
      setRooms(rRes.data);
      setInventory(invRes.data);
      if (!form.room_id && rRes.data[0]) setForm((f) => ({ ...f, room_id: rRes.data[0].id, property_id: rRes.data[0].property_id }));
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
      const room = rooms.find((r) => String(r.id) === String(form.room_id));
      await api.post('/housekeeping', { ...form, room_id: Number(form.room_id), property_id: room ? room.property_id : 1 });
      showToast('Housekeeping task assigned & room marked Cleaning');
      setOpen(false);
      load();
    } catch (err) {
      showToast(getErrMsg(err), 'error');
    }
  };

  const updateStatus = async (id, status) => {
    try {
      await api.put(`/housekeeping/${id}`, { status });
      showToast(status === 'Completed' ? 'Task completed — room marked Available!' : `Task updated to ${status}`);
      load();
    } catch (err) {
      showToast(getErrMsg(err), 'error');
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Housekeeping & Turnaround"
        subtitle="Room readiness tasks, staff assignments, inspections & supply inventory"
        actions={
          <button onClick={() => setOpen(true)} className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 text-white text-sm font-semibold flex items-center gap-1.5">
            <Plus className="w-4 h-4" /> Assign Task
          </button>
        }
      />

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3 text-left">Room</th>
              <th className="px-4 py-3 text-left">Task Type</th>
              <th className="px-4 py-3 text-left">Assigned Staff</th>
              <th className="px-4 py-3 text-left">Priority</th>
              <th className="px-4 py-3 text-left">Notes</th>
              <th className="px-4 py-3 text-left">Status</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {tasks.map((t) => (
              <tr key={t.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-bold text-slate-900">
                  Rm {t.room_number}
                  <p className="text-[11px] font-normal text-slate-500">{t.property_name}</p>
                </td>
                <td className="px-4 py-3 text-xs font-medium"><Sparkles className="w-3.5 h-3.5 inline text-amber-500 mr-1" />{t.task_type}</td>
                <td className="px-4 py-3 text-xs">{t.assigned_to}</td>
                <td className="px-4 py-3"><Badge status={t.priority === 'Urgent' || t.priority === 'High' ? 'Maintenance' : t.priority === 'Medium' ? 'Warning' : 'Available'}>{t.priority}</Badge></td>
                <td className="px-4 py-3 text-xs text-slate-500 max-w-xs truncate">{t.notes || '—'}</td>
                <td className="px-4 py-3"><Badge status={t.status} /></td>
                <td className="px-4 py-3 text-right">
                  {t.status !== 'Completed' && (
                    <button onClick={() => updateStatus(t.id, 'Completed')} className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold inline-flex items-center gap-1 hover:bg-emerald-700">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Complete
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Supplies Inventory */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
        <h3 className="text-sm font-bold text-slate-900 mb-3">Housekeeping & Property Supply Inventory</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {inventory.map((it) => (
            <div key={it.id} className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div className="flex justify-between items-start">
                <span className="font-mono text-[11px] text-slate-500">{it.sku}</span>
                <Badge status={it.status === 'In Stock' ? 'Available' : 'Warning'}>{it.status}</Badge>
              </div>
              <p className="font-semibold text-sm text-slate-900 mt-1">{it.item_name}</p>
              <p className="text-xs text-slate-500 mt-1">Qty: <b className="text-slate-900">{it.quantity}</b> {it.unit} (Reorder @ {it.reorder_level})</p>
            </div>
          ))}
        </div>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Assign Housekeeping Task">
        <form onSubmit={handleSave} className="space-y-3">
          <div>
            <label className="text-xs font-semibold text-slate-600">Room *</label>
            <select required value={form.room_id} onChange={(e) => setForm({ ...form, room_id: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm border rounded-xl">
              {rooms.map((r) => <option key={r.id} value={r.id}>Room {r.room_number} — {r.property_name} [{r.status}]</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-600">Task Type</label>
              <select value={form.task_type} onChange={(e) => setForm({ ...form, task_type: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm border rounded-xl">
                <option>Turnover Cleaning</option><option>Deep Clean</option><option>Turndown</option><option>Inspection</option><option>Linen Change</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">Priority</label>
              <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm border rounded-xl">
                <option>Low</option><option>Medium</option><option>High</option><option>Urgent</option>
              </select>
            </div>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600">Assign To</label>
            <input value={form.assigned_to} onChange={(e) => setForm({ ...form, assigned_to: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm border rounded-xl" />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600">Notes</label>
            <textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm border rounded-xl" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="px-4 py-2 text-sm rounded-xl border">Cancel</button>
            <button type="submit" className="px-4 py-2 text-sm rounded-xl bg-blue-600 text-white font-semibold">Assign Task</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
