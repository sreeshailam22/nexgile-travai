import React, { useState, useEffect, useRef } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Building2, BedDouble, Users, CalendarCheck, CreditCard,
  Sparkles, Wrench, TrendingUp, Network, Plane, Bot, Award, Briefcase,
  BarChart3, Settings, Search, Bell, LogOut, Menu, X, Globe, ShoppingCart,
  Clock, ChevronDown, ShieldCheck
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { CURRENCIES, LANGUAGES, TIMEZONES, ROLE_NAV_MAP } from '../utils/localization';
import { Toast } from '../components/UI';

const ALL_NAV = [
  { key: 'dashboard', label: 'Dashboard', to: '/', icon: LayoutDashboard, group: 'Core' },
  { key: 'properties', label: 'Properties', to: '/properties', icon: Building2, group: 'Cloud PMS' },
  { key: 'rooms', label: 'Rooms & Status', to: '/rooms', icon: BedDouble, group: 'Cloud PMS' },
  { key: 'guests', label: 'Guests CRM', to: '/guests', icon: Users, group: 'Cloud PMS' },
  { key: 'reservations', label: 'Reservations', to: '/reservations', icon: CalendarCheck, group: 'Cloud PMS' },
  { key: 'payments', label: 'Invoices & Payments', to: '/payments', icon: CreditCard, group: 'Cloud PMS' },
  { key: 'housekeeping', label: 'Housekeeping', to: '/housekeeping', icon: Sparkles, group: 'Operations' },
  { key: 'maintenance', label: 'Maintenance', to: '/maintenance', icon: Wrench, group: 'Operations' },
  { key: 'revenue', label: 'Revenue & Pricing', to: '/revenue', icon: TrendingUp, group: 'Commercial' },
  { key: 'channels', label: 'Channels & OTA', to: '/channels', icon: Network, group: 'Commercial' },
  { key: 'marketplace', label: 'Travel Marketplace', to: '/marketplace', icon: Plane, group: 'Marketplace' },
  { key: 'concierge', label: 'AI Concierge', to: '/concierge', icon: Bot, group: 'Guest Experience' },
  { key: 'loyalty', label: 'Super App & Loyalty', to: '/loyalty', icon: Award, group: 'Guest Experience' },
  { key: 'enterprise', label: 'Corporate & Expenses', to: '/enterprise', icon: Briefcase, group: 'Enterprise' },
  { key: 'analytics', label: 'Analytics & Reports', to: '/analytics', icon: BarChart3, group: 'Enterprise' },
  { key: 'settings', label: 'Admin & Audit', to: '/settings', icon: Settings, group: 'System' },
];

export default function AppLayout() {
  const { user, logout, roleLogin, language, currency, timezone, updatePrefs, toast, setToast, cart } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState(null);
  const [showNotifs, setShowNotifs] = useState(false);
  const [notifs, setNotifs] = useState([]);
  const [showProfile, setShowProfile] = useState(false);
  const [roles, setRoles] = useState([]);
  const searchRef = useRef(null);

  const allowedKeys = ROLE_NAV_MAP[user?.role_slug] || ROLE_NAV_MAP.admin;
  const visibleNav = ALL_NAV.filter((n) => allowedKeys.includes(n.key));
  const groups = [...new Set(visibleNav.map((n) => n.group))];

  const fetchNotifs = async () => {
    try {
      const res = await api.get('/notifications');
      setNotifs(res.data || []);
    } catch {
      // ignore silently
    }
  };

  useEffect(() => {
    fetchNotifs();
    api.get('/roles').then((r) => setRoles(r.data || [])).catch(() => {});
    const id = setInterval(fetchNotifs, 25000);
    return () => clearInterval(id);
  }, []);

  const quickSwitchRole = async (slug) => {
    if (!slug || slug === user?.role_slug) return;
    try {
      await roleLogin(slug);
      setShowProfile(false);
      navigate('/');
    } catch {
      // handled gracefully
    }
  };

  useEffect(() => {
    if (query.trim().length < 2) {
      setResults(null);
      return;
    }
    const t = setTimeout(async () => {
      try {
        const res = await api.get('/search', { params: { q: query } });
        setResults(res.data);
      } catch {
        setResults(null);
      }
    }, 220);
    return () => clearTimeout(t);
  }, [query]);

  useEffect(() => {
    const handler = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) setResults(null);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const unreadCount = notifs.filter((n) => !n.is_read).length;

  const markAllRead = async () => {
    await api.post('/notifications/read-all');
    fetchNotifs();
  };

  const flatResults = results
    ? [
        ...results.reservations.map((i) => ({ ...i, tag: 'Reservation' })),
        ...results.guests.map((i) => ({ ...i, tag: 'Guest' })),
        ...results.rooms.map((i) => ({ ...i, tag: 'Room' })),
        ...results.properties.map((i) => ({ ...i, tag: 'Property' })),
        ...results.packages.map((i) => ({ ...i, tag: 'Travel' })),
      ]
    : [];

  return (
    <div className="min-h-screen flex bg-slate-100">
      {/* Mobile Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Dark Navy Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen w-64 shrink-0 bg-navy-900 text-slate-200 flex flex-col border-r border-slate-800/80 transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center shadow-lg shadow-blue-900/40">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div className="leading-tight">
              <p className="font-bold text-white tracking-tight text-base">Nexgile-TravAI</p>
              <p className="text-[10px] uppercase tracking-widest text-blue-300 font-semibold">AI Hospitality Portal</p>
            </div>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto scrollbar-thin px-3 py-4 space-y-5">
          {groups.map((grp) => (
            <div key={grp}>
              <p className="px-3 mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">{grp}</p>
              <div className="space-y-0.5">
                {visibleNav
                  .filter((item) => item.group === grp)
                  .map((item) => {
                    const Icon = item.icon;
                    return (
                      <NavLink
                        key={item.key}
                        to={item.to}
                        end={item.to === '/'}
                        onClick={() => setSidebarOpen(false)}
                        className={({ isActive }) =>
                          `flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition-all ${
                            isActive
                              ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-md shadow-blue-900/40'
                              : 'text-slate-300 hover:bg-white/10 hover:text-white'
                          }`
                        }
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </NavLink>
                    );
                  })}
              </div>
            </div>
          ))}
        </nav>

        <div className="p-3 border-t border-white/10">
          <div className="bg-navy-800 rounded-xl p-3 flex items-center gap-2.5">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-white truncate">{user?.role_name || 'Administrator'}</p>
              <p className="text-[11px] text-slate-400 truncate">SQLite Local • 34 Tables</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 h-16 bg-white/95 backdrop-blur border-b border-slate-200 px-4 lg:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg hover:bg-slate-100 text-slate-600"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="relative flex-1 max-w-md" ref={searchRef}>
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search guests, rooms, PNR, reservations..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-slate-100 border border-transparent focus:border-blue-500 focus:bg-white rounded-xl outline-none transition"
              />
              {results && (
                <div className="absolute left-0 right-0 mt-2 bg-white rounded-xl shadow-xl border border-slate-200 py-2 max-h-80 overflow-y-auto z-50">
                  {flatResults.length === 0 ? (
                    <p className="px-4 py-3 text-xs text-slate-500">No matches found for "{query}"</p>
                  ) : (
                    flatResults.map((item, idx) => (
                      <button
                        key={idx}
                        onClick={() => {
                          navigate(item.route);
                          setQuery('');
                          setResults(null);
                        }}
                        className="w-full text-left px-4 py-2 hover:bg-blue-50 flex items-center justify-between gap-2"
                      >
                        <div>
                          <p className="text-sm font-medium text-slate-900">{item.label}</p>
                          <p className="text-xs text-slate-500">{item.sub}</p>
                        </div>
                        <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                          {item.tag}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Instant Demo Role Switcher */}
            {roles.length > 0 && (
              <div className="hidden lg:flex items-center gap-1.5 bg-gradient-to-r from-blue-50 to-purple-50 border border-blue-200/80 rounded-lg px-2 py-1" title="Instant 1-Click Role Switcher">
                <ShieldCheck className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                <select
                  value={user?.role_slug || 'admin'}
                  onChange={(e) => quickSwitchRole(e.target.value)}
                  className="bg-transparent text-xs font-semibold text-slate-800 outline-none max-w-[130px] cursor-pointer"
                >
                  {roles.map((r) => (
                    <option key={r.slug} value={r.slug}>{r.name}</option>
                  ))}
                </select>
              </div>
            )}

            {/* Language (60+ ready) */}
            <div className="hidden md:flex items-center gap-1 bg-slate-100 rounded-lg px-2 py-1">
              <Globe className="w-3.5 h-3.5 text-slate-500" />
              <select
                value={language}
                onChange={(e) => updatePrefs('language', e.target.value)}
                className="bg-transparent text-xs font-medium text-slate-700 outline-none max-w-[90px]"
                title="60+ Languages"
              >
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>{l.name}</option>
                ))}
              </select>
            </div>

            {/* Currency */}
            <select
              value={currency}
              onChange={(e) => updatePrefs('currency', e.target.value)}
              className="hidden sm:block bg-slate-100 rounded-lg px-2 py-1.5 text-xs font-semibold text-slate-700 outline-none"
              title="Display Currency"
            >
              {Object.entries(CURRENCIES).map(([k, v]) => (
                <option key={k} value={k}>{v.label}</option>
              ))}
            </select>

            {/* Timezone */}
            <div className="hidden xl:flex items-center gap-1 bg-slate-100 rounded-lg px-2 py-1">
              <Clock className="w-3.5 h-3.5 text-slate-500" />
              <select
                value={timezone}
                onChange={(e) => updatePrefs('timezone', e.target.value)}
                className="bg-transparent text-xs font-medium text-slate-700 outline-none max-w-[115px]"
              >
                {TIMEZONES.map((tz) => (
                  <option key={tz} value={tz}>{tz}</option>
                ))}
              </select>
            </div>

            {/* Cart */}
            {cart.length > 0 && (
              <button
                onClick={() => navigate('/marketplace')}
                className="relative p-2 rounded-xl bg-purple-50 text-purple-700 hover:bg-purple-100"
                title="Booking Cart"
              >
                <ShoppingCart className="w-4 h-4" />
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-purple-600 text-white text-[10px] font-bold flex items-center justify-center">
                  {cart.length}
                </span>
              </button>
            )}

            {/* Notifications */}
            <div className="relative">
              <button
                onClick={() => {
                  setShowNotifs(!showNotifs);
                  setShowProfile(false);
                }}
                className="relative p-2 rounded-xl hover:bg-slate-100 text-slate-600"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>
              {showNotifs && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden z-50">
                  <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                    <p className="text-sm font-semibold text-slate-900">Notifications ({unreadCount})</p>
                    <button onClick={markAllRead} className="text-xs font-medium text-blue-600 hover:underline">
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                    {notifs.slice(0, 8).map((n) => (
                      <div key={n.id} className={`px-4 py-3 ${n.is_read ? 'opacity-60' : 'bg-blue-50/40'}`}>
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-semibold text-slate-900">{n.title}</p>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">{n.channel}</span>
                        </div>
                        <p className="text-xs text-slate-600 mt-0.5">{n.message}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Profile */}
            <div className="relative">
              <button
                onClick={() => {
                  setShowProfile(!showProfile);
                  setShowNotifs(false);
                }}
                className="flex items-center gap-2 pl-2 pr-2.5 py-1.5 rounded-xl hover:bg-slate-100"
              >
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-600 to-purple-600 text-white text-xs font-bold flex items-center justify-center">
                  {user?.avatar_initials || 'NT'}
                </div>
                <div className="hidden md:block text-left leading-tight">
                  <p className="text-xs font-semibold text-slate-900">{user?.full_name || 'Demo User'}</p>
                  <p className="text-[10px] text-slate-500">{user?.role_name || 'Administrator'}</p>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden md:block" />
              </button>
              {showProfile && (
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-2xl border border-slate-200 py-2 z-50">
                  <div className="px-4 py-2 border-b border-slate-100">
                    <p className="text-xs font-semibold text-slate-900">{user?.full_name}</p>
                    <p className="text-[11px] text-slate-500 truncate">{user?.email}</p>
                    <span className="inline-block mt-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700">
                      {user?.role_name}
                    </span>
                  </div>
                  <button
                    onClick={() => {
                      setShowProfile(false);
                      navigate('/settings');
                    }}
                    className="w-full text-left px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Profile & System Settings
                  </button>
                  <button
                    onClick={() => {
                      logout();
                      navigate('/login');
                    }}
                    className="w-full text-left px-4 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 flex items-center gap-2"
                  >
                    <LogOut className="w-3.5 h-3.5" /> Switch Role / Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 lg:p-6 max-w-[1600px] w-full mx-auto">
          <Outlet />
        </main>
      </div>

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
