import React, { useEffect, useState } from 'react';
import { ShoppingCart, Search, Star, XCircle, Trash2, CheckCircle2, Plane } from 'lucide-react';
import api, { getErrMsg } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatMoney } from '../utils/localization';
import { Badge, PageHeader, LoadingSpinner } from '../components/UI';

const CATS = ['All', 'Package', 'Flight', 'Car Rental', 'Restaurant', 'Tour', 'Activity', 'Transfer'];

export default function MarketplacePage() {
  const { currency, showToast, cart, addToCart, removeFromCart, clearCart } = useAuth();
  const [packages, setPackages] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [guests, setGuests] = useState([]);
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [selectedGuest, setSelectedGuest] = useState('');
  const [tab, setTab] = useState('browse');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      setLoading(true);
      const [pRes, bRes, gRes] = await Promise.all([
        api.get('/marketplace/packages', { params: { category, search } }),
        api.get('/marketplace/bookings'),
        api.get('/guests'),
      ]);
      setPackages(pRes.data);
      setBookings(bRes.data);
      setGuests(gRes.data);
      if (!selectedGuest && gRes.data[0]) setSelectedGuest(gRes.data[0].id);
    } catch (err) {
      showToast(getErrMsg(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [category]);

  const checkoutCart = async () => {
    if (cart.length === 0) return;
    try {
      for (const item of cart) {
        await api.post('/marketplace/bookings', {
          guest_id: selectedGuest ? Number(selectedGuest) : null,
          package_id: item.id,
          booking_type: item.category,
          item_title: item.title,
          provider: item.provider,
          destination: item.destination,
          travelers: 1,
          amount: item.price,
          currency: 'USD',
        });
      }
      clearCart();
      showToast('All cart items booked! PNRs generated & loyalty cashback credited.');
      setTab('history');
      load();
    } catch (err) {
      showToast(getErrMsg(err), 'error');
    }
  };

  const quickBook = async (pkg) => {
    try {
      const res = await api.post('/marketplace/bookings', {
        guest_id: selectedGuest ? Number(selectedGuest) : null,
        package_id: pkg.id,
        booking_type: pkg.category,
        item_title: pkg.title,
        provider: pkg.provider,
        destination: pkg.destination,
        travelers: 1,
        amount: pkg.price,
      });
      showToast(`Confirmed ${pkg.title}! PNR: ${res.data.pnr_code}`);
      load();
    } catch (err) {
      showToast(getErrMsg(err), 'error');
    }
  };

  const cancelBooking = async (id) => {
    try {
      await api.post(`/marketplace/bookings/${id}/cancel`);
      showToast('Booking cancelled & 90% refund queued');
      load();
    } catch (err) {
      showToast(getErrMsg(err), 'error');
    }
  };

  const filtered = packages.filter(
    (p) => !search || `${p.title} ${p.destination} ${p.provider}`.toLowerCase().includes(search.toLowerCase())
  );

  const cartTotal = cart.reduce((s, i) => s + i.price, 0);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Booking & Travel Marketplace"
        subtitle="Hotels, flights, car rentals, restaurants, tours, transfers & dynamic packages with unified cart"
        actions={
          <div className="flex items-center gap-2">
            <select value={selectedGuest} onChange={(e) => setSelectedGuest(e.target.value)} className="px-3 py-2 text-xs font-semibold border border-slate-300 bg-white rounded-xl">
              {guests.map((g) => <option key={g.id} value={g.id}>Traveler: {g.first_name} {g.last_name}</option>)}
            </select>
            <button onClick={() => setTab(tab === 'browse' ? 'history' : 'browse')} className="px-4 py-2 text-xs font-semibold rounded-xl bg-navy-900 text-white">
              {tab === 'browse' ? `Booking History (${bookings.length})` : '← Back to Marketplace'}
            </button>
          </div>
        }
      />

      {cart.length > 0 && tab === 'browse' && (
        <div className="bg-gradient-to-r from-navy-900 to-purple-900 text-white rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-lg">
          <div className="flex items-center gap-3 flex-wrap">
            <ShoppingCart className="w-5 h-5 text-blue-300" />
            <span className="font-bold text-sm">{cart.length} item(s) in Cart:</span>
            {cart.map((c) => (
              <span key={c.id} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/10 text-xs">
                {c.title} ({formatMoney(c.price, currency)})
                <button onClick={() => removeFromCart(c.id)} className="text-rose-300 hover:text-white"><Trash2 className="w-3 h-3" /></button>
              </span>
            ))}
          </div>
          <button onClick={checkoutCart} className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-bold shrink-0 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" /> Checkout {formatMoney(cartTotal * 1.1, currency)} (incl. tax)
          </button>
        </div>
      )}

      {tab === 'browse' ? (
        <>
          <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row gap-3 justify-between">
            <div className="flex flex-wrap gap-1.5">
              {CATS.map((c) => (
                <button key={c} onClick={() => setCategory(c)} className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${category === c ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
                  {c}
                </button>
              ))}
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search destination or provider..." className="w-full pl-9 pr-3 py-1.5 text-sm border border-slate-200 rounded-xl outline-none" />
            </div>
          </div>

          {loading ? (
            <LoadingSpinner />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {filtered.map((pkg) => (
                <div key={pkg.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col hover:shadow-md transition">
                  <div className="h-24 bg-gradient-to-br from-blue-600 via-indigo-700 to-purple-700 p-4 flex flex-col justify-between text-white">
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-white/20">{pkg.category}</span>
                      <span className="text-xs font-semibold flex items-center gap-1"><Star className="w-3.5 h-3.5 fill-amber-300 text-amber-300" /> {pkg.rating}</span>
                    </div>
                    <p className="text-xs text-blue-100 flex items-center gap-1"><Plane className="w-3.5 h-3.5" /> {pkg.destination} • {pkg.duration}</p>
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div>
                      <h3 className="font-bold text-slate-900">{pkg.title}</h3>
                      <p className="text-xs text-purple-600 font-medium mt-0.5">{pkg.provider}</p>
                      <p className="text-xs text-slate-500 mt-2">{pkg.description}</p>
                      <p className="text-[11px] text-emerald-700 mt-2 font-medium">{pkg.available_slots} slots left • 2% wallet cashback</p>
                    </div>
                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                      <div>
                        <p className="text-lg font-extrabold text-slate-900">{formatMoney(pkg.price, currency)}</p>
                        {pkg.original_price && <p className="text-[11px] text-slate-400 line-through">{formatMoney(pkg.original_price, currency)}</p>}
                      </div>
                      <div className="flex gap-1.5">
                        <button onClick={() => addToCart(pkg)} className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-semibold hover:bg-slate-50">+ Cart</button>
                        <button onClick={() => quickBook(pkg)} className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold">Book Now</button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3 text-left">PNR</th>
                <th className="px-4 py-3 text-left">Traveler</th>
                <th className="px-4 py-3 text-left">Item</th>
                <th className="px-4 py-3 text-left">Voucher</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3 text-left">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {bookings.map((b) => (
                <tr key={b.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-mono text-xs font-bold text-blue-700">{b.pnr_code}</td>
                  <td className="px-4 py-3 font-medium">{b.guest_name}</td>
                  <td className="px-4 py-3 text-xs">
                    <p className="font-semibold text-slate-900">{b.item_title}</p>
                    <p className="text-slate-500">{b.booking_type} • {b.destination}</p>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-purple-700">{b.voucher_code}</td>
                  <td className="px-4 py-3 text-right font-bold">{formatMoney(b.total_amount, currency)}</td>
                  <td className="px-4 py-3"><Badge status={b.status} /></td>
                  <td className="px-4 py-3 text-right">
                    {b.status === 'Confirmed' && (
                      <button onClick={() => cancelBooking(b.id)} className="px-2.5 py-1 rounded-lg text-rose-600 hover:bg-rose-50 text-xs font-semibold inline-flex items-center gap-1">
                        <XCircle className="w-3.5 h-3.5" /> Cancel / Refund
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
