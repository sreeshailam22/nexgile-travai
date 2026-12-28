import React, { useEffect, useState } from 'react';
import { Briefcase, Plus, CheckCircle2, XCircle, Download, Receipt } from 'lucide-react';
import api, { API_BASE, getErrMsg } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatMoney } from '../utils/localization';
import { Badge, PageHeader, StatCard, Modal, LoadingSpinner } from '../components/UI';

export default function EnterprisePage() {
  const { currency, showToast } = useAuth();
  const [accounts, setAccounts] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    corporate_account_id: '', employee_name: '', category: 'Lodging',
    vendor: '', description: '', amount: 450, receipt_ref: 'RCPT-NEW',
  });

  const load = async () => {
    try {
      setLoading(true);
      const [aRes, eRes] = await Promise.all([api.get('/corporate/accounts'), api.get('/expenses')]);
      setAccounts(aRes.data);
      setExpenses(eRes.data);
      if (!form.corporate_account_id && aRes.data[0]) setForm((f) => ({ ...f, corporate_account_id: aRes.data[0].id }));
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
      await api.post('/expenses', { ...form, corporate_account_id: Number(form.corporate_account_id), amount: Number(form.amount) });
      showToast('Expense submitted with automated policy & VAT check');
      setOpen(false);
      setForm((f) => ({ ...f, employee_name: '', vendor: '', description: '' }));
      load();
    } catch (err) {
      showToast(getErrMsg(err), 'error');
    }
  };

  const setStatus = async (id, status, reconciled = false) => {
    try {
      await api.put(`/expenses/${id}`, { status, reconciled });
      showToast(`Expense marked ${status}`);
      load();
    } catch (err) {
      showToast(getErrMsg(err), 'error');
    }
  };

  const totalSpend = expenses.reduce((s, e) => s + e.amount, 0);
  const totalVat = expenses.reduce((s, e) => s + e.vat_amount, 0);

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Corporate Travel & Expense Management"
        subtitle="Travel policies, approval workflows, receipt tracking, corporate-card reconciliation & VAT recovery"
        actions={
          <>
            <a href={`${API_BASE}/api/reports/export/expenses`} className="px-3.5 py-2 rounded-xl border bg-white text-xs font-semibold flex items-center gap-1.5 hover:bg-slate-50">
              <Download className="w-3.5 h-3.5" /> Export Expenses CSV
            </a>
            <button onClick={() => setOpen(true)} className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 text-white text-sm font-semibold flex items-center gap-1.5">
              <Plus className="w-4 h-4" /> Submit Expense
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard title="Corporate Accounts" value={accounts.length} icon={Briefcase} accent="blue" subtitle="Active enterprise contracts" />
        <StatCard title="Total Tracked Spend" value={formatMoney(totalSpend, currency)} icon={Receipt} accent="purple" subtitle={`${expenses.length} expense claims`} />
        <StatCard title="Recoverable VAT" value={formatMoney(totalVat, currency)} icon={Receipt} accent="emerald" subtitle="Auto-calculated VAT recovery" />
      </div>

      {/* Corporate Accounts Policy Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {accounts.map((ca) => {
          const pct = Math.min(100, Math.round((ca.spent_amount / Math.max(1, ca.annual_budget)) * 100));
          return (
            <div key={ca.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="font-bold text-slate-900">{ca.company_name}</h3>
                  <p className="text-xs text-slate-500">{ca.industry} • {ca.negotiated_discount}% off BAR</p>
                </div>
                <Badge status={ca.status} />
              </div>
              <div className="mt-3 text-xs space-y-1 text-slate-600">
                <p>Hotel Cap: <b>{formatMoney(ca.policy_max_nightly, currency)}/night</b> • Flight Cap: <b>{formatMoney(ca.policy_max_flight, currency)}</b></p>
                <p>Approval Required Above: <b>{formatMoney(ca.approval_required_above, currency)}</b></p>
              </div>
              <div className="mt-4">
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-500">Budget Used</span>
                  <span className="font-semibold">{pct}% ({formatMoney(ca.spent_amount, currency)})</span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-blue-600 to-purple-600 rounded-full" style={{ width: `${pct}%` }} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Expense Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3 text-left">Employee / Company</th>
              <th className="px-4 py-3 text-left">Category / Vendor</th>
              <th className="px-4 py-3 text-left">Receipt</th>
              <th className="px-4 py-3 text-right">Amount</th>
              <th className="px-4 py-3 text-right">VAT</th>
              <th className="px-4 py-3 text-left">Policy</th>
              <th className="px-4 py-3 text-left">Status</th>
              <th className="px-4 py-3 text-right">Workflow</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {expenses.map((e) => (
              <tr key={e.id} className="hover:bg-slate-50">
                <td className="px-4 py-3">
                  <p className="font-semibold text-slate-900">{e.employee_name}</p>
                  <p className="text-[11px] text-slate-500">{e.company_name}</p>
                </td>
                <td className="px-4 py-3 text-xs">
                  <p className="font-medium text-slate-800">{e.category} • {e.vendor}</p>
                  <p className="text-slate-500">{e.description}</p>
                </td>
                <td className="px-4 py-3 font-mono text-xs text-blue-700">{e.receipt_ref}</td>
                <td className="px-4 py-3 text-right font-bold">{formatMoney(e.amount, currency)}</td>
                <td className="px-4 py-3 text-right text-xs text-emerald-700 font-semibold">{formatMoney(e.vat_amount, currency)}</td>
                <td className="px-4 py-3"><Badge status={e.policy_check} /></td>
                <td className="px-4 py-3"><Badge status={e.status} /></td>
                <td className="px-4 py-3">
                  {e.status === 'Pending' && (
                    <div className="flex justify-end gap-1.5">
                      <button onClick={() => setStatus(e.id, 'Approved', true)} className="px-2 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" /> Approve
                      </button>
                      <button onClick={() => setStatus(e.id, 'Rejected', false)} className="p-1 text-rose-500 hover:bg-rose-50 rounded-lg">
                        <XCircle className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Submit Corporate Expense">
        <form onSubmit={handleSave} className="space-y-3">
          <select value={form.corporate_account_id} onChange={(e) => setForm({ ...form, corporate_account_id: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-xl">
            {accounts.map((a) => <option key={a.id} value={a.id}>{a.company_name}</option>)}
          </select>
          <div className="grid grid-cols-2 gap-3">
            <input required placeholder="Employee Name *" value={form.employee_name} onChange={(e) => setForm({ ...form, employee_name: e.target.value })} className="px-3 py-2 text-sm border rounded-xl" />
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="px-3 py-2 text-sm border rounded-xl">
              <option>Lodging</option><option>Flight</option><option>Meals</option><option>Ground Transport</option><option>Conference</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input required placeholder="Vendor" value={form.vendor} onChange={(e) => setForm({ ...form, vendor: e.target.value })} className="px-3 py-2 text-sm border rounded-xl" />
            <input required type="number" step="0.01" placeholder="Amount ($)" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className="px-3 py-2 text-sm border rounded-xl" />
          </div>
          <input placeholder="Receipt Ref (e.g., RCPT-490)" value={form.receipt_ref} onChange={(e) => setForm({ ...form, receipt_ref: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-xl" />
          <textarea rows={2} placeholder="Business purpose..." value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-xl" />
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="px-4 py-2 text-sm rounded-xl border">Cancel</button>
            <button type="submit" className="px-4 py-2 text-sm rounded-xl bg-blue-600 text-white font-semibold">Submit Claim</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
