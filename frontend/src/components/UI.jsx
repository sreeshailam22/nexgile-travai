import React from 'react';
import { X, CheckCircle2, AlertCircle, Info } from 'lucide-react';
import { STATUS_COLORS } from '../utils/localization';

export function Badge({ status, children, className = '' }) {
  const label = children || status;
  const style = STATUS_COLORS[status] || 'bg-slate-100 text-slate-700 ring-slate-200';
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ring-1 ring-inset ${style} ${className}`}>
      {label}
    </span>
  );
}

export function StatCard({ title, value, subtitle, icon: Icon, trend, accent = 'blue' }) {
  const accents = {
    blue: 'from-blue-600 to-blue-500 text-blue-600 bg-blue-50',
    purple: 'from-purple-600 to-indigo-500 text-purple-600 bg-purple-50',
    emerald: 'from-emerald-600 to-teal-500 text-emerald-600 bg-emerald-50',
    amber: 'from-amber-500 to-orange-500 text-amber-600 bg-amber-50',
    rose: 'from-rose-600 to-pink-500 text-rose-600 bg-rose-50',
    cyan: 'from-cyan-600 to-blue-500 text-cyan-600 bg-cyan-50',
  };
  const cls = accents[accent] || accents.blue;
  const [, , textCls, bgCls] = cls.split(' ');
  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{title}</p>
          <p className="mt-2 text-2xl font-bold text-slate-900 tracking-tight">{value}</p>
          {(subtitle || trend) && (
            <p className="mt-1 text-xs text-slate-500 flex items-center gap-1.5">
              {trend && <span className="font-semibold text-emerald-600">{trend}</span>}
              <span>{subtitle}</span>
            </p>
          )}
        </div>
        {Icon && (
          <div className={`p-2.5 rounded-xl ${bgCls} ${textCls}`}>
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>
    </div>
  );
}

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">{title}</h1>
        {subtitle && <p className="text-sm text-slate-500 mt-0.5">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Modal({ open, onClose, title, children, maxWidth = 'max-w-lg' }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <div className={`bg-white rounded-2xl shadow-2xl w-full ${maxWidth} max-h-[90vh] flex flex-col overflow-hidden border border-slate-200`}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <h3 className="text-lg font-semibold text-slate-900">{title}</h3>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto scrollbar-thin">{children}</div>
      </div>
    </div>
  );
}

export function Toast({ toast, onClose }) {
  if (!toast) return null;
  const styles = {
    success: 'bg-slate-900 text-white border-emerald-500',
    error: 'bg-rose-950 text-white border-rose-500',
    info: 'bg-navy-900 text-white border-blue-500',
  };
  const Icon = toast.type === 'error' ? AlertCircle : toast.type === 'info' ? Info : CheckCircle2;
  return (
    <div className="fixed bottom-5 right-5 z-[60]">
      <div className={`flex items-center gap-3 px-4 py-3 rounded-xl shadow-xl border-l-4 ${styles[toast.type] || styles.success}`}>
        <Icon className="w-5 h-5 shrink-0 text-emerald-400" />
        <p className="text-sm font-medium">{toast.message}</p>
        <button onClick={onClose} className="text-slate-400 hover:text-white ml-2">
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

export function LoadingSpinner({ label = 'Loading live SQLite data...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-slate-500 gap-3">
      <div className="w-8 h-8 rounded-full border-4 border-blue-100 border-t-blue-600 animate-spin" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  );
}
