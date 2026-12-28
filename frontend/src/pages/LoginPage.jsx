import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles, ShieldCheck, ArrowRight, Globe, Layers, Bot, TrendingUp } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api, { getErrMsg } from '../services/api';

export default function LoginPage() {
  const { login, roleLogin } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('admin@nexgile.com');
  const [password, setPassword] = useState('demo123');
  const [demoAccounts, setDemoAccounts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [health, setHealth] = useState(null);

  useEffect(() => {
    api.get('/auth/demo-accounts')
      .then((res) => setDemoAccounts(res.data || []))
      .catch(() => {});
    api.get('/health')
      .then((res) => setHealth(res.data))
      .catch(() => setHealth({ status: 'offline' }));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await login(email, password);
      navigate('/');
    } catch (err) {
      setError(getErrMsg(err));
    } finally {
      setLoading(false);
    }
  };

  const handleQuickRole = async (slug) => {
    setLoading(true);
    setError('');
    try {
      await roleLogin(slug);
      navigate('/');
    } catch (err) {
      setError(getErrMsg(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col lg:flex-row">
      {/* Left Hero Panel */}
      <div className="lg:w-5/12 bg-navy-900 text-white p-8 lg:p-12 flex flex-col justify-between relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-blue-600/20 blur-3xl" />
        <div className="absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-purple-600/25 blur-3xl" />

        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-10">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center shadow-lg">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold tracking-tight">Nexgile-TravAI</h1>
              <p className="text-xs uppercase tracking-widest text-blue-300 font-semibold">AI Travel & Hospitality Portal</p>
            </div>
          </div>

          <h2 className="text-3xl lg:text-4xl font-bold leading-tight">
            One Intelligent Platform for Modern Hospitality & Global Travel.
          </h2>
          <p className="mt-4 text-slate-300 text-sm leading-relaxed">
            Cloud PMS, AI dynamic pricing, OTA/GDS distribution, unified travel marketplace,
            multilingual AI concierge, mobile super app loyalty, and corporate expense analytics —
            running locally on FastAPI + SQLite.
          </p>

          <div className="mt-8 grid grid-cols-2 gap-3 text-xs">
            {[
              { icon: Layers, label: '34 Relational SQLite Tables' },
              { icon: Bot, label: 'Rule-Based AI Concierge' },
              { icon: TrendingUp, label: 'Live ADR / RevPAR Engine' },
              { icon: Globe, label: '60+ Languages & Multi-FX' },
            ].map(({ icon: Icon, label }) => (
              <div key={label} className="bg-white/5 border border-white/10 rounded-xl p-3 flex items-center gap-2.5">
                <Icon className="w-4 h-4 text-blue-400 shrink-0" />
                <span className="font-medium text-slate-100">{label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 mt-10 pt-6 border-t border-white/10 text-xs text-slate-400 flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-400" /> Local Demo Environment (No API keys)
          </span>
          <span>Password: <code className="text-white font-semibold">demo123</code></span>
        </div>
      </div>

      {/* Right Sign-In & Role Selector */}
      <div className="flex-1 p-6 lg:p-12 flex items-center justify-center">
        <div className="w-full max-w-2xl space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 lg:p-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xl font-bold text-slate-900">Sign in to Nexgile-TravAI</h3>
              {health?.status === 'healthy' ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-semibold ring-1 ring-emerald-200">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  Live API • {health.tables?.length || 34} SQLite Tables
                </span>
              ) : health?.status === 'offline' ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 text-[11px] font-semibold ring-1 ring-amber-200">
                  Connecting to backend :8000...
                </span>
              ) : null}
            </div>
            <p className="text-sm text-slate-500 mt-1">Use credentials below or click any role card for instant demo access.</p>

            {error && (
              <div className="mt-4 px-4 py-2.5 rounded-xl bg-rose-50 text-rose-700 text-sm border border-rose-200">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 grid sm:grid-cols-12 gap-3">
              <div className="sm:col-span-5">
                <label className="text-xs font-semibold text-slate-600">Email Address</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none"
                />
              </div>
              <div className="sm:col-span-4">
                <label className="text-xs font-semibold text-slate-600">Password</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1 w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none"
                />
              </div>
              <div className="sm:col-span-3 flex items-end">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white text-sm font-semibold flex items-center justify-center gap-1.5 shadow-md transition disabled:opacity-60"
                >
                  Sign In <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </form>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <h4 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Quick Role Demo Access (9 Roles)</h4>
              <span className="text-xs text-slate-500">Click to launch role-tailored dashboard</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {demoAccounts.map((acc) => (
                <button
                  key={acc.role_slug}
                  disabled={loading}
                  onClick={() => handleQuickRole(acc.role_slug)}
                  className="text-left p-3 rounded-xl border border-slate-200 hover:border-blue-500 hover:bg-blue-50/50 transition group"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-navy-900 group-hover:bg-blue-600 text-white text-xs font-bold flex items-center justify-center transition">
                      {acc.avatar_initials}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">{acc.role_name}</p>
                      <p className="text-[11px] text-slate-500 truncate">{acc.email}</p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
