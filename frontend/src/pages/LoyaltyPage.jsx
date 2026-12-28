import React, { useEffect, useState } from 'react';
import { Award, Wallet, Gift, MapPin, FileText, Plus, Minus, Calendar } from 'lucide-react';
import api, { getErrMsg } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatMoney } from '../utils/localization';
import { Badge, PageHeader, LoadingSpinner } from '../components/UI';

export default function LoyaltyPage() {
  const { currency, showToast } = useAuth();
  const [accounts, setAccounts] = useState([]);
  const [offers, setOffers] = useState([]);
  const [itineraries, setItineraries] = useState([]);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      setLoading(true);
      const [aRes, oRes, iRes] = await Promise.all([
        api.get('/loyalty/accounts'),
        api.get('/offers'),
        api.get('/itineraries'),
      ]);
      setAccounts(aRes.data);
      setOffers(oRes.data);
      setItineraries(iRes.data);
    } catch (err) {
      showToast(getErrMsg(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const transact = async (accountId, txType, points, desc) => {
    try {
      await api.post(`/loyalty/accounts/${accountId}/transaction`, {
        tx_type: txType, points, description: desc, amount_value: txType === 'Redeem' ? points * 0.02 : 0,
      });
      showToast(`${txType} of ${points} points saved to SQLite!`);
      load();
    } catch (err) {
      showToast(getErrMsg(err), 'error');
    }
  };

  if (loading) return <LoadingSpinner />;
  const acc = accounts[selectedIdx];
  const trip = itineraries[0];
  let tripItems = [];
  try { tripItems = JSON.parse(trip?.items_json || '[]'); } catch { tripItems = []; }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Mobile Super App & Loyalty"
        subtitle="Travel itinerary, digital wallet, points accrual/redemption, rewards, travel documents & saved places"
        actions={
          <select value={selectedIdx} onChange={(e) => setSelectedIdx(Number(e.target.value))} className="px-3 py-2 text-xs font-semibold bg-white border border-slate-300 rounded-xl">
            {accounts.map((a, idx) => <option key={a.id} value={idx}>{a.guest_name} ({a.tier})</option>)}
          </select>
        }
      />

      {acc && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Digital Membership Card */}
          <div className="lg:col-span-5 bg-gradient-to-br from-navy-900 via-blue-900 to-purple-800 rounded-2xl p-6 text-white shadow-xl flex flex-col justify-between min-h-[220px]">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-[11px] uppercase tracking-widest text-blue-200 font-semibold">Nexgile Rewards Pass</p>
                <h3 className="text-2xl font-extrabold mt-1">{acc.guest_name}</h3>
                <p className="font-mono text-xs text-blue-200 mt-0.5">{acc.member_number}</p>
              </div>
              <span className="px-3 py-1 rounded-full bg-white/20 text-xs font-bold flex items-center gap-1">
                <Award className="w-3.5 h-3.5 text-amber-300" /> {acc.tier}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-3 mt-6 pt-4 border-t border-white/15">
              <div>
                <p className="text-[10px] uppercase text-blue-200">Points Balance</p>
                <p className="text-xl font-bold">{acc.points_balance.toLocaleString()}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase text-blue-200">Digital Wallet</p>
                <p className="text-xl font-bold">{formatMoney(acc.wallet_balance, currency)}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase text-blue-200">Cashback</p>
                <p className="text-xl font-bold">{formatMoney(acc.cashback_earned, currency)}</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 mt-4">
              <button onClick={() => transact(acc.id, 'Earn', 500, 'Bonus stay engagement reward')} className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold flex items-center gap-1">
                <Plus className="w-3.5 h-3.5" /> Earn +500 Pts
              </button>
              <button onClick={() => transact(acc.id, 'Redeem', 1000, 'Redeemed into Digital Wallet')} className="px-3 py-1.5 rounded-lg bg-white/20 hover:bg-white/30 text-white text-xs font-bold flex items-center gap-1">
                <Minus className="w-3.5 h-3.5" /> Redeem 1,000 Pts → $20 Wallet
              </button>
            </div>
          </div>

          {/* Wallet, Docs, Saved Places */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
              <h4 className="text-xs font-bold uppercase text-slate-500 flex items-center gap-1.5 mb-2"><FileText className="w-4 h-4 text-blue-600" /> Travel Document Vault</h4>
              <p className="text-xs text-slate-700 leading-relaxed">{acc.travel_documents}</p>
              <p className="text-[11px] text-emerald-600 font-semibold mt-2">Verified • Encrypted Local Demo Vault</p>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
              <h4 className="text-xs font-bold uppercase text-slate-500 flex items-center gap-1.5 mb-2"><MapPin className="w-4 h-4 text-rose-500" /> Saved Places & Discovery</h4>
              <div className="flex flex-wrap gap-1.5">
                {acc.saved_places.split(',').map((p) => (
                  <span key={p} className="px-2.5 py-1 rounded-full bg-slate-100 text-xs font-medium text-slate-700">{p.trim()}</span>
                ))}
              </div>
              <p className="text-[11px] text-slate-500 mt-3">Referral Code: <code className="font-bold text-purple-700">{acc.referral_code}</code> ({acc.referrals_count} friends joined)</p>
            </div>

            <div className="sm:col-span-2 bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
              <h4 className="text-xs font-bold uppercase text-slate-500 flex items-center gap-1.5 mb-3"><Calendar className="w-4 h-4 text-purple-600" /> Active Trip Itinerary — {trip?.trip_name || 'Upcoming Stay'}</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {tripItems.map((it, idx) => (
                  <div key={idx} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                    <span className="font-bold text-blue-700">{it.day} • {it.time}</span>
                    <p className="font-semibold text-slate-900 mt-0.5">{it.title}</p>
                    <p className="text-slate-500">{it.location}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Rewards Catalog */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <h3 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-1.5"><Gift className="w-4 h-4 text-purple-600" /> Exclusive Rewards & Offers</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {offers.map((o) => (
              <div key={o.id} className="p-4 rounded-xl border border-slate-200 hover:border-purple-400 transition">
                <div className="flex justify-between items-center">
                  <span className="font-mono text-xs font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded">{o.code}</span>
                  <span className="text-[11px] font-semibold text-slate-500">{o.offer_type}</span>
                </div>
                <p className="font-bold text-sm text-slate-900 mt-2">{o.title}</p>
                <p className="text-xs text-slate-500 mt-1">{o.description}</p>
                {o.points_cost > 0 && acc && (
                  <button onClick={() => transact(acc.id, 'Redeem', o.points_cost, `Redeemed reward: ${o.title}`)} className="mt-3 w-full py-1.5 rounded-lg bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold">
                    Redeem for {o.points_cost.toLocaleString()} pts
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <h3 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-1.5"><Wallet className="w-4 h-4 text-emerald-600" /> Recent Points Ledger</h3>
          <div className="divide-y divide-slate-100">
            {(acc?.recent_transactions || []).map((tx) => (
              <div key={tx.id} className="py-2.5 flex items-center justify-between text-xs">
                <div>
                  <p className="font-semibold text-slate-900">{tx.description}</p>
                  <p className="text-slate-400">{tx.tx_type} • {tx.reference_code}</p>
                </div>
                <Badge status={tx.points >= 0 ? 'Available' : 'Refunded'}>
                  {tx.points >= 0 ? '+' : ''}{tx.points} pts
                </Badge>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
