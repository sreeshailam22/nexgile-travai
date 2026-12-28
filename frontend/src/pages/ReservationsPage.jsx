import React, { useEffect, useState } from 'react';
import { Plus, LogIn, LogOut, XCircle, Search, Download } from 'lucide-react';
import api, { API_BASE, getErrMsg } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatMoney } from '../utils/localization';
import { Badge, PageHeader, Modal, LoadingSpinner } from '../components/UI';

const todayStr = () => new Date().toISOString().split('T')[0];
const plusDays = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().split('T')[0];
};

export default function ReservationsPage() {
  const { currency, showToast } = useAuth();
  const [items, setItems] = useState([]);
  const [properties, setProperties] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [guests, setGuests] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    property_id: '', room_id: '', guest_id: '', check_in_date: todayStr(),
    check_out_date: plusDays(3), adults: 2, source: 'Direct Website', special_requests: '',
  });

  const load = async () => {
    try {
      setLoading(true);
      const [resList, pRes, rRes, gRes] = await Promise.all([
        api.get('/reservations', { params: { status: statusFilter } }),
        api.get('/properties'),
        api.get('/rooms'),
        api.get('/guests'),
      ]);
      setItems(resList.data);
      setProperties(pRes.data);
      setRooms(rRes.data);
      setGuests(gRes.data);
      if (!form.property_id && pRes.data[0]) setForm((f) => ({ ...f, property_id: pRes.data[0].id }));
      if (!form.guest_id && gRes.data[0]) setForm((f) => ({ ...f, guest_id: gRes.data[0].id }));
    } catch (err) {
      showToast(getErrMsg(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [statusFilter]);

  const availRoomsForProp = rooms.filter((r) => String(r.property_id) === String(form.property_id));

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      await api.post('/reservations', {
        ...form,
        property_id: Number(form.property_id),
        room_id: form.room_id ? Number(form.room_id) : null,
        guest_id: Number(form.guest_id),
        adults: Number(form.adults),
      });
      showToast('Reservation created & invoice auto-generated in SQLite');
      setOpen(false);
      load();
    } catch (err) {
      showToast(getErrMsg(err), 'error');
    }
  };

  const action = async (id, act, msg) => {
    try {
      await api.post(`/reservations/${id}/${act}`);
      showToast(msg);
      load();
    } catch (err) {
      showToast(getErrMsg(err), 'error');
    }
  };

  const filtered = items.filter(
    (r) =>
      !search ||
      `${r.confirmation_code} ${r.guest_name} ${r.room_number} ${r.property_name}`.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <PageHeader
        title="Reservations & Front Desk"
        subtitle="Central booking management, contactless check-in/out, digital keys & folio creation"
        actions={
          <>
            <a href={`${API_BASE}/api/reports/export/reservations`} className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold flex items-center gap-1.5 hover:bg-slate-50">
              <Download className="w-3.5 h-3.5" /> Export CSV
            </a>
            <button onClick={() => setOpen(true)} className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 text-white text-sm font-semibold flex items-center gap-1.5">
              <Plus className="w-4 h-4" /> New Reservation
            </button>
          </>
        }
      />

      <div className="bg-white rounded-2xl border border-slate-200 p-4 mb-5 flex flex-col sm:flex-row gap-3 justify-between">
        <div className="flex flex-wrap gap-1.5">
          {['All', 'Pending', 'Confirmed', 'Checked-In', 'Checked-Out', 'Cancelled'].map((s) => (
            <button key={s} onClick={() => setStatusFilter(s)} className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${statusFilter === s ? 'bg-navy-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
              {s}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search code, guest, room..." className="w-full pl-9 pr-3 py-1.5 text-sm border border-slate-200 rounded-xl outline-none" />
        </div>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3 text-left">Conf. Code</th>
                <th className="px-4 py-3 text-left">Guest</th>
                <th className="px-4 py-3 text-left">Property / Room</th>
                <th className="px-4 py-3 text-left">Stay Dates</th>
                <th className="px-4 py-3 text-left">Digital Key</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3 text-left">Status</th>
                <th className="px-4 py-3 text-right">Front Desk Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-mono text-xs font-bold text-blue-700">{r.confirmation_code}</td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-900">{r.guest_name}</p>
                    <p className="text-[11px] text-slate-500">{r.source}</p>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    <p className="font-medium text-slate-800">{r.property_name}</p>
                    <p>Room {r.room_number} ({r.room_type})</p>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    {r.check_in_date} → {r.check_out_date}
                    <p className="text-slate-400">{r.nights} night(s) • {r.adults} adults</p>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-purple-700 font-semibold">{r.digital_key_code || '—'}</td>
                  <td className="px-4 py-3 text-right font-bold text-slate-900">{formatMoney(r.total_amount, currency)}</td>
                  <td className="px-4 py-3"><Badge status={r.status} /></td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1.5">
                      {(r.status === 'Confirmed' || r.status === 'Pending') && (
                        <button onClick={() => action(r.id, 'check-in', `Checked in ${r.guest_name}`)} className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1">
                          <LogIn className="w-3 h-3" /> Check In
                        </button>
                      )}
                      {r.status === 'Checked-In' && (
                        <button onClick={() => action(r.id, 'check-out', `Checked out ${r.guest_name}; room queued for cleaning`)} className="px-2.5 py-1 rounded-lg bg-navy-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1">
                          <LogOut className="w-3 h-3" /> Check Out
                        </button>
                      )}
                      {r.status !== 'Cancelled' && r.status !== 'Checked-Out' && (
                        <button onClick={() => action(r.id, 'cancel', 'Reservation cancelled')} className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg" title="Cancel">
                          <XCircle className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Create New Reservation">
        <form onSubmit={handleSave} className="space-y-3">
          <div>
            <label className="text-xs font-semibold text-slate-600">Guest *</label>
            <select required value={form.guest_id} onChange={(e) => setForm({ ...form, guest_id: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm border rounded-xl">
              {guests.map((g) => <option key={g.id} value={g.id}>{g.first_name} {g.last_name} ({g.email})</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-600">Property *</label>
              <select required value={form.property_id} onChange={(e) => setForm({ ...form, property_id: e.target.value, room_id: '' })} className="mt-1 w-full px-3 py-2 text-sm border rounded-xl">
                {properties.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">Room</label>
              <select value={form.room_id} onChange={(e) => setForm({ ...form, room_id: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm border rounded-xl">
                <option value="">Auto-assign later</option>
                {availRoomsForProp.map((r) => (
                  <option key={r.id} value={r.id}>Rm {r.room_number} — {r.room_type} (${r.base_rate}) [{r.status}]</option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-600">Check-In Date *</label>
              <input required type="date" value={form.check_in_date} onChange={(e) => setForm({ ...form, check_in_date: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm border rounded-xl" />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">Check-Out Date *</label>
              <input required type="date" value={form.check_out_date} onChange={(e) => setForm({ ...form, check_out_date: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm border rounded-xl" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-600">Source / Channel</label>
              <select value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm border rounded-xl">
                <option>Direct Website</option><option>Booking.com</option><option>Expedia Group</option><option>Amadeus GDS</option><option>Corporate Portal</option><option>Walk-In</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">Adults</label>
              <input type="number" min="1" max="8" value={form.adults} onChange={(e) => setForm({ ...form, adults: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm border rounded-xl" />
            </div>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600">Special Requests</label>
            <textarea rows={2} value={form.special_requests} onChange={(e) => setForm({ ...form, special_requests: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm border rounded-xl" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="px-4 py-2 text-sm rounded-xl border">Cancel</button>
            <button type="submit" className="px-4 py-2 text-sm rounded-xl bg-blue-600 text-white font-semibold">Confirm Booking</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
