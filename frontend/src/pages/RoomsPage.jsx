import React, { useEffect, useState } from 'react';
import { Plus, BedDouble, KeyRound, Search, Trash2 } from 'lucide-react';
import api, { getErrMsg } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatMoney } from '../utils/localization';
import { Badge, PageHeader, Modal, LoadingSpinner } from '../components/UI';

const STATUSES = ['All', 'Available', 'Occupied', 'Cleaning', 'Maintenance'];

export default function RoomsPage() {
  const { currency, showToast } = useAuth();
  const [rooms, setRooms] = useState([]);
  const [properties, setProperties] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    property_id: '', room_number: '', room_type: 'Deluxe', floor: 2,
    capacity: 2, bed_type: 'King', base_rate: 260, status: 'Available',
  });

  const load = async () => {
    try {
      setLoading(true);
      const [rRes, pRes] = await Promise.all([
        api.get('/rooms', { params: { status: statusFilter, search } }),
        api.get('/properties'),
      ]);
      setRooms(rRes.data);
      setProperties(pRes.data);
      if (!form.property_id && pRes.data[0]) setForm((f) => ({ ...f, property_id: pRes.data[0].id }));
    } catch (err) {
      showToast(getErrMsg(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [statusFilter]);

  const changeStatus = async (id, newStatus) => {
    try {
      await api.put(`/rooms/${id}`, { status: newStatus });
      showToast(`Room status updated to ${newStatus}`);
      load();
    } catch (err) {
      showToast(getErrMsg(err), 'error');
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      await api.post('/rooms', {
        ...form,
        property_id: Number(form.property_id),
        floor: Number(form.floor),
        capacity: Number(form.capacity),
        base_rate: Number(form.base_rate),
      });
      showToast(`Room ${form.room_number} added to SQLite`);
      setOpen(false);
      setForm((f) => ({ ...f, room_number: '' }));
      load();
    } catch (err) {
      showToast(getErrMsg(err), 'error');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this room?')) return;
    try {
      await api.delete(`/rooms/${id}`);
      showToast('Room deleted');
      load();
    } catch (err) {
      showToast(getErrMsg(err), 'error');
    }
  };

  const filtered = rooms.filter(
    (r) => !search || r.room_number.toLowerCase().includes(search.toLowerCase()) || r.room_type.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <PageHeader
        title="Rooms & Live Status Board"
        subtitle="Manage inventory, rates, digital keys and instant Available/Occupied/Cleaning/Maintenance status"
        actions={
          <button onClick={() => setOpen(true)} className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 text-white text-sm font-semibold flex items-center gap-1.5">
            <Plus className="w-4 h-4" /> Add Room
          </button>
        }
      />

      <div className="bg-white rounded-2xl border border-slate-200 p-4 mb-5 flex flex-col sm:flex-row gap-3 justify-between">
        <div className="flex flex-wrap gap-1.5">
          {STATUSES.map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                statusFilter === s ? 'bg-navy-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search room # or type..." className="w-full pl-9 pr-3 py-1.5 text-sm border border-slate-200 rounded-xl outline-none focus:border-blue-500" />
        </div>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map((r) => (
            <div key={r.id} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm hover:shadow-md transition">
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-lg font-extrabold text-slate-900">Room {r.room_number}</span>
                    {r.digital_key_enabled && <KeyRound className="w-3.5 h-3.5 text-purple-600" title="Digital Key Ready" />}
                  </div>
                  <p className="text-xs text-slate-500">{r.property_name}</p>
                </div>
                <Badge status={r.status} />
              </div>

              <div className="mt-3 flex items-center justify-between text-xs text-slate-600 bg-slate-50 rounded-xl p-2.5">
                <span className="flex items-center gap-1 font-medium"><BedDouble className="w-3.5 h-3.5 text-blue-600" /> {r.room_type}</span>
                <span className="font-bold text-slate-900">{formatMoney(r.base_rate, currency)}/nt</span>
              </div>

              <p className="text-[11px] text-slate-500 mt-2">Floor {r.floor} • {r.bed_type} • Max {r.capacity} guests</p>

              <div className="mt-3 pt-3 border-t border-slate-100 flex items-center gap-1.5">
                <select
                  value={r.status}
                  onChange={(e) => changeStatus(r.id, e.target.value)}
                  className="flex-1 text-xs font-semibold border border-slate-200 rounded-lg px-2 py-1.5 outline-none focus:border-blue-500"
                >
                  <option>Available</option>
                  <option>Occupied</option>
                  <option>Cleaning</option>
                  <option>Maintenance</option>
                </select>
                <button onClick={() => handleDelete(r.id)} className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Add New Room">
        <form onSubmit={handleSave} className="space-y-3">
          <div>
            <label className="text-xs font-semibold text-slate-600">Property *</label>
            <select required value={form.property_id} onChange={(e) => setForm({ ...form, property_id: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm border rounded-xl">
              {properties.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-600">Room Number *</label>
              <input required placeholder="505" value={form.room_number} onChange={(e) => setForm({ ...form, room_number: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm border rounded-xl" />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">Room Type</label>
              <select value={form.room_type} onChange={(e) => setForm({ ...form, room_type: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm border rounded-xl">
                <option>Standard</option><option>Deluxe</option><option>Executive Suite</option><option>Presidential Suite</option><option>Villa</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-600">Base Rate ($)</label>
              <input required type="number" value={form.base_rate} onChange={(e) => setForm({ ...form, base_rate: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm border rounded-xl" />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">Floor</label>
              <input type="number" value={form.floor} onChange={(e) => setForm({ ...form, floor: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm border rounded-xl" />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">Capacity</label>
              <input type="number" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm border rounded-xl" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-600">Bed Type</label>
              <input value={form.bed_type} onChange={(e) => setForm({ ...form, bed_type: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm border rounded-xl" />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">Initial Status</label>
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm border rounded-xl">
                <option>Available</option><option>Cleaning</option><option>Maintenance</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-3">
            <button type="button" onClick={() => setOpen(false)} className="px-4 py-2 text-sm rounded-xl border">Cancel</button>
            <button type="submit" className="px-4 py-2 text-sm rounded-xl bg-blue-600 text-white font-semibold">Create Room</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
