import React, { useEffect, useState } from 'react';
import { Plus, CreditCard, Download, FileText } from 'lucide-react';
import api, { API_BASE, getErrMsg } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatMoney } from '../utils/localization';
import { Badge, PageHeader, StatCard, Modal, LoadingSpinner } from '../components/UI';

export default function PaymentsPage() {
  const { currency, showToast } = useAuth();
  const [payments, setPayments] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [tab, setTab] = useState('payments');
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    reservation_id: '', amount: 250, payment_method: 'Credit Card',
    payment_type: 'Charge', notes: '',
  });

  const load = async () => {
    try {
      setLoading(true);
      const [pRes, iRes, rRes] = await Promise.all([
        api.get('/payments'),
        api.get('/invoices'),
        api.get('/reservations'),
      ]);
      setPayments(pRes.data);
      setInvoices(iRes.data);
      setReservations(rRes.data);
      if (!form.reservation_id && rRes.data[0]) setForm((f) => ({ ...f, reservation_id: rRes.data[0].id }));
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
      await api.post('/payments', {
        ...form,
        reservation_id: form.reservation_id ? Number(form.reservation_id) : null,
        amount: Number(form.amount),
      });
      showToast(`${form.payment_type} of $${form.amount} recorded & invoice updated`);
      setOpen(false);
      load();
    } catch (err) {
      showToast(getErrMsg(err), 'error');
    }
  };

  const totalCollected = payments.filter((p) => p.payment_type !== 'Refund').reduce((s, p) => s + p.amount, 0);
  const totalOutstanding = invoices.reduce((s, i) => s + (i.balance_due || 0), 0);
  const totalTax = invoices.reduce((s, i) => s + (i.tax_amount || 0), 0);

  if (loading) return <LoadingSpinner />;

  return (
    <div>
      <PageHeader
        title="Folios, Invoices & Payments"
        subtitle="Multi-currency payment ledger, taxes/VAT, reconciliation, deposits & refunds"
        actions={
          <>
            <a href={`${API_BASE}/api/reports/export/payments`} className="px-3.5 py-2 rounded-xl border bg-white text-xs font-semibold flex items-center gap-1.5 hover:bg-slate-50">
              <Download className="w-3.5 h-3.5" /> Export CSV
            </a>
            <button onClick={() => setOpen(true)} className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 text-white text-sm font-semibold flex items-center gap-1.5">
              <Plus className="w-4 h-4" /> Record Payment
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
        <StatCard title="Total Collected" value={formatMoney(totalCollected, currency)} icon={CreditCard} accent="emerald" subtitle={`${payments.length} transactions`} />
        <StatCard title="Outstanding Balance" value={formatMoney(totalOutstanding, currency)} icon={FileText} accent="amber" subtitle="Open invoice receivables" />
        <StatCard title="Total Taxes / VAT" value={formatMoney(totalTax, currency)} icon={FileText} accent="purple" subtitle="Auto-calculated per property" />
      </div>

      <div className="flex gap-2 mb-4">
        {['payments', 'invoices'].map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`px-4 py-2 rounded-xl text-xs font-semibold capitalize ${tab === t ? 'bg-navy-900 text-white' : 'bg-white border text-slate-600'}`}>
            {t} ({t === 'payments' ? payments.length : invoices.length})
          </button>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
        {tab === 'payments' ? (
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3 text-left">Ref</th>
                <th className="px-4 py-3 text-left">Guest</th>
                <th className="px-4 py-3 text-left">Reservation</th>
                <th className="px-4 py-3 text-left">Method</th>
                <th className="px-4 py-3 text-left">Type</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3 text-left">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {payments.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-mono text-xs font-bold text-blue-700">{p.transaction_ref}</td>
                  <td className="px-4 py-3 font-medium">{p.guest_name}</td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-500">{p.confirmation_code || '—'}</td>
                  <td className="px-4 py-3 text-xs">{p.payment_method}</td>
                  <td className="px-4 py-3 text-xs">{p.payment_type}</td>
                  <td className={`px-4 py-3 text-right font-bold ${p.payment_type === 'Refund' ? 'text-rose-600' : 'text-emerald-700'}`}>
                    {p.payment_type === 'Refund' ? '-' : ''}{formatMoney(p.amount, currency)}
                  </td>
                  <td className="px-4 py-3"><Badge status={p.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3 text-left">Invoice #</th>
                <th className="px-4 py-3 text-left">Guest</th>
                <th className="px-4 py-3 text-right">Subtotal</th>
                <th className="px-4 py-3 text-right">Tax</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3 text-right">Paid</th>
                <th className="px-4 py-3 text-right">Balance</th>
                <th className="px-4 py-3 text-left">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {invoices.map((i) => (
                <tr key={i.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-mono text-xs font-bold text-purple-700">{i.invoice_number}</td>
                  <td className="px-4 py-3 font-medium">{i.guest_name}</td>
                  <td className="px-4 py-3 text-right text-xs">{formatMoney(i.subtotal, currency)}</td>
                  <td className="px-4 py-3 text-right text-xs">{formatMoney(i.tax_amount, currency)} ({i.tax_rate}%)</td>
                  <td className="px-4 py-3 text-right font-bold">{formatMoney(i.total_amount, currency)}</td>
                  <td className="px-4 py-3 text-right text-emerald-700 font-semibold">{formatMoney(i.paid_amount, currency)}</td>
                  <td className="px-4 py-3 text-right text-rose-600 font-semibold">{formatMoney(i.balance_due, currency)}</td>
                  <td className="px-4 py-3"><Badge status={i.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Record Payment / Refund">
        <form onSubmit={handleSave} className="space-y-3">
          <div>
            <label className="text-xs font-semibold text-slate-600">Linked Reservation</label>
            <select value={form.reservation_id} onChange={(e) => setForm({ ...form, reservation_id: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm border rounded-xl">
              {reservations.map((r) => <option key={r.id} value={r.id}>{r.confirmation_code} — {r.guest_name} (${r.total_amount})</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-600">Amount ($) *</label>
              <input required type="number" step="0.01" min="1" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm border rounded-xl" />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">Type</label>
              <select value={form.payment_type} onChange={(e) => setForm({ ...form, payment_type: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm border rounded-xl">
                <option>Charge</option><option>Deposit</option><option>Refund</option>
              </select>
            </div>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600">Payment Method</label>
            <select value={form.payment_method} onChange={(e) => setForm({ ...form, payment_method: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm border rounded-xl">
              <option>Credit Card</option><option>Corporate Card</option><option>Digital Wallet</option><option>Wire Transfer</option><option>Debit Card</option><option>UPI</option><option>Cash</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600">Notes</label>
            <input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Terminal ID, receipt note..." className="mt-1 w-full px-3 py-2 text-sm border rounded-xl" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="px-4 py-2 text-sm rounded-xl border">Cancel</button>
            <button type="submit" className="px-4 py-2 text-sm rounded-xl bg-emerald-600 text-white font-semibold">Save Transaction</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
