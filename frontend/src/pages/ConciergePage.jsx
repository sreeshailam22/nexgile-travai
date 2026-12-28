import React, { useEffect, useState, useRef } from 'react';
import { Bot, Send, Star, MessageSquare, BellRing, CheckCircle2 } from 'lucide-react';
import api, { getErrMsg } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { LANGUAGES } from '../utils/localization';
import { Badge, PageHeader, LoadingSpinner } from '../components/UI';

const QUICK_PROMPTS = [
  'What room service & dining options are available?',
  'Plan a 1-day itinerary with weather tips',
  'How do check-in and mobile digital keys work?',
  'Tell me about spa, pool and airport shuttle',
  'How do I earn and redeem loyalty points?',
  'Urgent: AC is not working in my room',
];

export default function ConciergePage() {
  const { language, showToast } = useAuth();
  const [messages, setMessages] = useState([]);
  const [requests, setRequests] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [properties, setProperties] = useState([]);
  const [input, setInput] = useState('');
  const [channel, setChannel] = useState('Web Chat');
  const [chatLang, setChatLang] = useState(language || 'en');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [tab, setTab] = useState('chat');
  const [srvForm, setSrvForm] = useState({ room_number: '301', request_type: 'Room Service', details: '', priority: 'Medium' });
  const [revForm, setRevForm] = useState({ property_id: '', guest_name: 'Maya Patel', rating: 5, category: 'Service', comment: '' });
  const bottomRef = useRef(null);

  const load = async () => {
    try {
      setLoading(true);
      const [mRes, srRes, revRes, pRes] = await Promise.all([
        api.get('/concierge/messages', { params: { session_id: 'demo' } }),
        api.get('/service-requests'),
        api.get('/reviews'),
        api.get('/properties'),
      ]);
      setMessages(mRes.data);
      setRequests(srRes.data);
      setReviews(revRes.data);
      setProperties(pRes.data);
      if (!revForm.property_id && pRes.data[0]) setRevForm((f) => ({ ...f, property_id: pRes.data[0].id }));
    } catch (err) {
      showToast(getErrMsg(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  const sendChat = async (textOverride) => {
    const text = (textOverride ?? input).trim();
    if (!text) return;
    setSending(true);
    try {
      const res = await api.post('/concierge/chat', {
        session_id: 'demo', channel, language: chatLang, message: text,
      });
      setMessages((prev) => [...prev, res.data.user_message, res.data.assistant_message]);
      setInput('');
      if (res.data.assistant_message.escalated_to_staff) {
        showToast('Urgent issue escalated to Front Desk Service Requests!', 'info');
        api.get('/service-requests').then((r) => setRequests(r.data));
      }
    } catch (err) {
      showToast(getErrMsg(err), 'error');
    } finally {
      setSending(false);
    }
  };

  const submitService = async (e) => {
    e.preventDefault();
    try {
      await api.post('/service-requests', srvForm);
      showToast('Room service / guest request created in SQLite');
      setSrvForm((f) => ({ ...f, details: '' }));
      load();
    } catch (err) {
      showToast(getErrMsg(err), 'error');
    }
  };

  const fulfillService = async (id) => {
    await api.put(`/service-requests/${id}`, { status: 'Fulfilled' });
    showToast('Service request marked Fulfilled');
    load();
  };

  const submitReview = async (e) => {
    e.preventDefault();
    try {
      await api.post('/reviews', { ...revForm, property_id: Number(revForm.property_id), rating: Number(revForm.rating) });
      showToast('Guest review submitted & sentiment analyzed');
      setRevForm((f) => ({ ...f, comment: '' }));
      load();
    } catch (err) {
      showToast(getErrMsg(err), 'error');
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-5">
      <PageHeader
        title="AI Guest Experience & Concierge"
        subtitle="Multilingual rule-based AI chatbot (zero API keys needed), omnichannel simulation, room service & reviews"
      />

      <div className="flex flex-wrap gap-2">
        {[
          { k: 'chat', label: 'AI Concierge Chat', icon: Bot },
          { k: 'requests', label: `Room Service & Requests (${requests.length})`, icon: BellRing },
          { k: 'reviews', label: `Feedback & Reviews (${reviews.length})`, icon: Star },
        ].map(({ k, label, icon: Icon }) => (
          <button key={k} onClick={() => setTab(k)} className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 ${tab === k ? 'bg-navy-900 text-white' : 'bg-white border text-slate-600'}`}>
            <Icon className="w-3.5 h-3.5" /> {label}
          </button>
        ))}
      </div>

      {tab === 'chat' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col h-[540px] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 bg-navy-900 text-white flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center"><Bot className="w-4 h-4" /></div>
                <div>
                  <p className="text-sm font-bold">Nexgile-TravAI Concierge</p>
                  <p className="text-[11px] text-emerald-300">● Online 24/7 • Explainable Rule-Based NLU</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <select value={channel} onChange={(e) => setChannel(e.target.value)} className="bg-white/10 text-white text-xs px-2 py-1 rounded-lg border border-white/20 outline-none">
                  <option className="text-slate-900">Web Chat</option>
                  <option className="text-slate-900">WhatsApp</option>
                  <option className="text-slate-900">SMS</option>
                  <option className="text-slate-900">Email</option>
                </select>
                <select value={chatLang} onChange={(e) => setChatLang(e.target.value)} className="bg-white/10 text-white text-xs px-2 py-1 rounded-lg border border-white/20 outline-none max-w-[110px]">
                  {LANGUAGES.slice(0, 20).map((l) => <option key={l.code} value={l.code} className="text-slate-900">{l.name}</option>)}
                </select>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/60">
              {messages.map((m) => (
                <div key={m.id} className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm shadow-sm whitespace-pre-line ${
                    m.sender === 'user'
                      ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white'
                      : 'bg-white border border-slate-200 text-slate-800'
                  }`}>
                    {m.message}
                    <div className={`text-[10px] mt-1.5 flex items-center gap-2 ${m.sender === 'user' ? 'text-blue-100' : 'text-slate-400'}`}>
                      <span>{m.channel}</span>
                      {m.sender === 'assistant' && m.intent && <span>• intent: {m.intent} ({Math.round((m.confidence || 0.9) * 100)}%)</span>}
                      {m.escalated_to_staff && <span className="text-rose-600 font-bold">• ESCALATED</span>}
                    </div>
                  </div>
                </div>
              ))}
              <div ref={bottomRef} />
            </div>

            <form onSubmit={(e) => { e.preventDefault(); sendChat(); }} className="p-3 border-t bg-white flex gap-2">
              <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask about room service, itineraries, spa, digital key..." className="flex-1 px-4 py-2.5 text-sm border border-slate-200 rounded-xl outline-none focus:border-blue-500" />
              <button disabled={sending} type="submit" className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold flex items-center gap-1.5 disabled:opacity-60">
                <Send className="w-4 h-4" /> Send
              </button>
            </form>
          </div>

          <div className="lg:col-span-4 space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3 flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5" /> Quick Prompts
              </h4>
              <div className="space-y-2">
                {QUICK_PROMPTS.map((q) => (
                  <button key={q} onClick={() => sendChat(q)} className="w-full text-left text-xs px-3 py-2.5 rounded-xl bg-slate-50 hover:bg-blue-50 hover:text-blue-700 border border-slate-200 transition font-medium">
                    {q}
                  </button>
                ))}
              </div>
            </div>
            <div className="bg-gradient-to-br from-purple-600 to-indigo-700 text-white rounded-2xl p-4 text-xs space-y-1.5">
              <p className="font-bold text-sm">AI Governance Built-In</p>
              <p className="text-purple-100">Every AI reply logs intent, confidence score, channel and automatic staff escalation triggers to SQLite. Zero paid API dependencies.</p>
            </div>
          </div>
        </div>
      )}

      {tab === 'requests' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm h-fit">
            <h3 className="text-sm font-bold text-slate-900 mb-3">Create Guest / Room Service Request</h3>
            <form onSubmit={submitService} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <input required placeholder="Room #" value={srvForm.room_number} onChange={(e) => setSrvForm({ ...srvForm, room_number: e.target.value })} className="px-3 py-2 text-sm border rounded-xl" />
                <select value={srvForm.request_type} onChange={(e) => setSrvForm({ ...srvForm, request_type: e.target.value })} className="px-3 py-2 text-sm border rounded-xl">
                  <option>Room Service</option><option>Extra Towels</option><option>Airport Pickup</option><option>Wake-up Call</option><option>Late Checkout</option>
                </select>
              </div>
              <textarea required rows={3} placeholder="Details (e.g., 2x Cappuccino, vegan breakfast)..." value={srvForm.details} onChange={(e) => setSrvForm({ ...srvForm, details: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-xl" />
              <button type="submit" className="w-full py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold">Submit Request</button>
            </form>
          </div>
          <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3 text-left">Room</th>
                  <th className="px-4 py-3 text-left">Type</th>
                  <th className="px-4 py-3 text-left">Details</th>
                  <th className="px-4 py-3 text-left">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {requests.map((sr) => (
                  <tr key={sr.id}>
                    <td className="px-4 py-3 font-bold">Rm {sr.room_number || 'N/A'}</td>
                    <td className="px-4 py-3 text-xs font-medium">{sr.request_type}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">{sr.details}</td>
                    <td className="px-4 py-3"><Badge status={sr.status === 'Fulfilled' ? 'Resolved' : sr.status}>{sr.status}</Badge></td>
                    <td className="px-4 py-3 text-right">
                      {sr.status !== 'Fulfilled' && (
                        <button onClick={() => fulfillService(sr.id)} className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> Fulfill
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'reviews' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm h-fit">
            <h3 className="text-sm font-bold text-slate-900 mb-3">Submit Guest Feedback</h3>
            <form onSubmit={submitReview} className="space-y-3">
              <select value={revForm.property_id} onChange={(e) => setRevForm({ ...revForm, property_id: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-xl">
                {properties.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
              <input required placeholder="Guest Name" value={revForm.guest_name} onChange={(e) => setRevForm({ ...revForm, guest_name: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-xl" />
              <div className="grid grid-cols-2 gap-3">
                <input type="number" min="1" max="5" step="0.5" value={revForm.rating} onChange={(e) => setRevForm({ ...revForm, rating: e.target.value })} className="px-3 py-2 text-sm border rounded-xl" />
                <select value={revForm.category} onChange={(e) => setRevForm({ ...revForm, category: e.target.value })} className="px-3 py-2 text-sm border rounded-xl">
                  <option>Service</option><option>Cleanliness</option><option>Amenities</option><option>Location</option><option>Value</option>
                </select>
              </div>
              <textarea required rows={3} placeholder="Share your experience..." value={revForm.comment} onChange={(e) => setRevForm({ ...revForm, comment: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-xl" />
              <button type="submit" className="w-full py-2 rounded-xl bg-purple-600 text-white text-sm font-semibold">Post Review</button>
            </form>
          </div>
          <div className="lg:col-span-8 space-y-3">
            {reviews.map((r) => (
              <div key={r.id} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-bold text-slate-900 text-sm">{r.guest_name} <span className="text-xs font-normal text-slate-500">• {r.property_name} ({r.source})</span></p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-amber-600 flex items-center gap-1"><Star className="w-3.5 h-3.5 fill-amber-400" /> {r.rating}</span>
                    <Badge status={r.sentiment === 'Positive' ? 'Available' : r.sentiment === 'Negative' ? 'Maintenance' : 'Warning'}>{r.sentiment}</Badge>
                  </div>
                </div>
                <p className="text-sm text-slate-700 mt-2">{r.comment}</p>
                {r.response_text && (
                  <p className="text-xs text-blue-700 bg-blue-50 rounded-lg px-3 py-2 mt-2"><b>Management Reply:</b> {r.response_text}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
