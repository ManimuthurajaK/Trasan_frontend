import React, { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Activity, ArrowDownToLine, ArrowRight, BookOpen, CalendarDays, CalendarPlus, Check, ChevronDown, ChevronLeft, ChevronRight, CircleHelp, Clock3, CreditCard, FileText, LayoutDashboard, LogOut, Menu, PlayCircle, Plus, Search, ShieldCheck, Trash2, Users, Video, X } from 'lucide-react';
import axios from 'axios';

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || '/api', timeout: 10000 });
const auth = () => ({ headers: { Authorization: `Bearer ${localStorage.getItem('trasan-token') || ''}` } });
const initials = (name = '') => name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || 'T';
const dateLabel = (value) => value ? new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(value)) : '—';
const timeLabel = (value) => value ? new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit' }).format(new Date(value)) : 'Not scheduled';
const localDateTime = (date) => { const d = new Date(date.getTime() - date.getTimezoneOffset() * 60000); return d.toISOString().slice(0, 16); };

function Logout({ compact = false }) {
  const navigate = useNavigate();
  return <button className={compact ? 'ref-signout top-signout' : 'ref-signout'} onClick={() => { localStorage.removeItem('trasan-token'); localStorage.removeItem('trasan-name'); localStorage.removeItem('trasan-role'); window.dispatchEvent(new Event('trasan:auth-change')); navigate('/', { replace: true }); }}><LogOut size={16}/>{compact ? 'Sign out' : 'Log out'}</button>;
}
function Notice({ error, onRetry }) { return error ? <div className="ref-notice" role="alert">{error}{onRetry && <button onClick={onRetry}>Retry</button>}</div> : null; }

const adminLinks = [
  ['Dashboard', '/admin/dashboard', LayoutDashboard], ['Courses', '#', BookOpen], ['TIT Classes', '#', Video], ['Attendance', '#', CalendarDays], ['Students', '#', Users], ['Tridin Candidates', '#', Users], ['Trainers', '/admin/trainers', Activity], ['Payments & Ledger', '#', CreditCard], ['Trainer Payouts', '#', CreditCard], ['Pending Reviews', '#', ShieldCheck], ['Delete Requests', '#', Trash2], ['Offers & Emails', '#', FileText], ['Offers & Promotions', '#', ArrowRight], ['Settings', '#', CircleHelp],
];
const adminSectionDescriptions = {
  Courses: 'Review course records and the active course catalogue.',
  'TIT Classes': 'Review scheduled online classes and class records.',
  Attendance: 'Open the attendance workspace for student and class records.',
  Students: 'Review student accounts and enrollment records.',
  'Tridin Candidates': 'Review candidate records and placement activity.',
  'Payments & Ledger': 'Review payment and ledger records.',
  'Trainer Payouts': 'Review trainer payout records.',
  'Pending Reviews': 'Review items awaiting an administrator decision.',
  'Delete Requests': 'Review requests to remove records.',
  'Offers & Emails': 'Review offer communication records.',
  'Offers & Promotions': 'Review current offers and promotions.',
  Settings: 'Review workspace settings.',
};

export function AdminDashboardPage() {
  const token = localStorage.getItem('trasan-token');
  const navigate = useNavigate();
  const location = useLocation();
  const name = localStorage.getItem('trasan-name') || 'Admin User';
  const requestedSection = new URLSearchParams(location.search).get('section');
  const selectedSection = adminLinks.some(([label]) => label === requestedSection) ? requestedSection : 'Dashboard';
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [mobile, setMobile] = useState(false);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/admin/dashboard', auth());
      setStats(data.data);
    } catch (e) {
      if ([401, 403].includes(e.response?.status)) {
        localStorage.removeItem('trasan-token');
        localStorage.removeItem('trasan-name');
        navigate('/admin/login', { replace: true });
        return;
      }
      setError(e.response?.data?.error?.message || 'Could not load the admin dashboard. Please retry.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!token) {
      navigate('/admin/login', { replace: true });
      return;
    }
    void load();
  }, [token]);

  if (!token) return <Navigate to="/admin/login" replace/>;

  const cards = [
    { label: 'Students', value: stats?.students, Icon: Users },
    { label: 'Active courses', value: stats?.courses, Icon: BookOpen },
    { label: 'Batches', value: stats?.batches, Icon: CalendarDays },
    { label: 'Enquiries', value: stats?.leads, Icon: FileText },
  ];

  return <main className="ref-admin-shell">
    <aside className={mobile ? 'ref-admin-sidebar shown' : 'ref-admin-sidebar'}>
      <Link className="ref-admin-brand" to="/"><img src="/trasan-logo-light.svg" alt="Trasan"/><span>ADMIN PANEL</span></Link>
      <button className="ref-sidebar-collapse" aria-label="Close navigation" onClick={() => setMobile(false)}><ChevronDown size={17}/></button>
      <nav aria-label="Admin navigation">{adminLinks.map(([label, href, Icon]) => {
        const target = href === '#' ? `/admin/dashboard?section=${encodeURIComponent(label)}` : href;
        const selected = href === '#' ? selectedSection === label : selectedSection === label && location.pathname === href;
        return <Link className={selected ? 'ref-admin-link selected' : 'ref-admin-link'} to={target} key={label} onClick={() => setMobile(false)}><Icon size={17}/><span>{label}</span></Link>;
      })}</nav>
      <Logout/>
    </aside>
    <section className="ref-admin-main">
      <header className="ref-admin-header"><button className="ref-admin-mobile-toggle" onClick={() => setMobile((value) => !value)} aria-label="Toggle navigation"><Menu size={20}/></button><Link className="ref-mobile-logo" to="/"><img src="/trasan-logo.svg" alt="Trasan"/></Link><div className="ref-admin-user"><i>{initials(name)}</i><span><b>{name}</b><small>Admin</small></span></div></header>
      <div className="ref-admin-content">
        <div className="ref-page-title"><h1>{selectedSection === 'Dashboard' ? 'Admin overview' : selectedSection}</h1><p>{selectedSection === 'Dashboard' ? 'Live totals from your Trasan workspace.' : adminSectionDescriptions[selectedSection]}</p></div>
        <Notice error={error} onRetry={() => void load()}/>
        {loading ? <div className="ref-loading" role="status">Loading dashboard…</div> : <>
          <div className="ref-metric-grid" aria-label="Workspace totals">{cards.map(({ label, value, Icon }) => <article key={label}><Icon/><b>{Number(value || 0).toLocaleString('en-IN')}</b><span>{label}</span></article>)}</div>
          <section className="ref-trainer-card ref-admin-shortcuts"><div><h2>Quick access</h2><p>Manage trainer access or return to the public Trasan website.</p></div><div><Link to="/admin/trainers"><Users size={17}/>Trainer management<ArrowRight size={16}/></Link><Link to="/"><ArrowRight size={17}/>Open public website<ArrowRight size={16}/></Link></div></section>
        </>}
      </div>
    </section>
  </main>;
}

export function AdminTrainersPage() {
  const token = localStorage.getItem('trasan-token');
  const navigate = useNavigate();
  const location = useLocation();
  const name = localStorage.getItem('trasan-name') || 'Admin User';
  const [rows, setRows] = useState([]); const [page, setPage] = useState(1); const [pages, setPages] = useState(1); const [total, setTotal] = useState(0); const [search, setSearch] = useState(''); const [loading, setLoading] = useState(true); const [error, setError] = useState(''); const [busy, setBusy] = useState(''); const [mobile, setMobile] = useState(false);
  const load = async (targetPage = page, query = search) => { setLoading(true); setError(''); try { const { data } = await api.get('/admin/trainers', { ...auth(), params: { page: targetPage, pageSize: 20, search: query } }); setRows(data.data.items); setTotal(data.data.total); setPages(data.data.pages); } catch (e) { if ([401, 403].includes(e.response?.status)) { localStorage.removeItem('trasan-token'); localStorage.removeItem('trasan-name'); localStorage.removeItem('trasan-role'); window.dispatchEvent(new Event('trasan:auth-change')); navigate('/admin/login', { replace: true }); return; } setError(e.response?.data?.error?.message || 'Could not load trainers. Please retry.'); } finally { setLoading(false); } };
  useEffect(() => { if (!token) { navigate('/admin/login', { replace: true }); return; } const timer = setTimeout(() => void load(page, search), 200); return () => clearTimeout(timer); }, [page, search]);
  async function toggle(row) { setBusy(row.id); setError(''); try { const isActive = !row.isActive; await api.patch(`/admin/trainers/${row.id}/status`, { isActive }, auth()); setRows((items) => items.map((item) => item.id === row.id ? { ...item, isActive } : item)); } catch (e) { setError(e.response?.data?.error?.message || 'Could not update trainer access.'); } finally { setBusy(''); } }
  async function remove(row) { if (!window.confirm(`Remove sign-in access for ${row.fullName}? Existing records will be kept.`)) return; setBusy(row.id); setError(''); try { await api.delete(`/admin/trainers/${row.id}`, auth()); setRows((items) => items.map((item) => item.id === row.id ? { ...item, isActive: false } : item)); } catch (e) { setError(e.response?.data?.error?.message || 'Could not remove trainer access.'); } finally { setBusy(''); } }
  if (!token) return <Navigate to="/admin/login" replace/>;
  return <main className="ref-admin-shell">
    <aside className={mobile ? 'ref-admin-sidebar shown' : 'ref-admin-sidebar'}><Link className="ref-admin-brand" to="/"><img src="/trasan-logo-light.svg" alt="Trasan"/><span>ADMIN PANEL</span></Link><button className="ref-sidebar-collapse" aria-label="Close navigation" onClick={() => setMobile(false)}><ChevronDown size={16}/></button><nav aria-label="Admin navigation">{adminLinks.map(([label, href, Icon]) => <Link className={location.pathname === href ? 'ref-admin-link selected' : 'ref-admin-link'} to={href === '#' ? `/admin/dashboard?section=${encodeURIComponent(label)}` : href} key={label} onClick={() => setMobile(false)}><Icon size={18}/><span>{label}</span></Link>)}</nav><Logout/></aside>
    <section className="ref-admin-main"><header className="ref-admin-header"><button className="ref-admin-mobile-toggle" onClick={() => setMobile((value) => !value)} aria-label="Toggle sidebar"><Menu size={19}/></button><Link className="ref-mobile-logo" to="/"><img src="/trasan-logo.svg" alt="Trasan"/></Link><div className="ref-admin-user"><i>{initials(name)}</i><span><b>{name}</b><small>Super Admin</small></span></div></header>
      <div className="ref-admin-content"><div className="ref-page-title"><h1>Trainers Management</h1><p>View and manage all registered trainer accounts.</p></div>
        <section className="ref-trainer-card"><div className="ref-trainer-toolbar"><div><h2>All Trainers</h2><p>Complete list of registered trainer accounts with contact information and join dates.</p></div><div className="ref-toolbar-actions"><span className="ref-page-select">Current page <ChevronDown size={15}/></span><button className="ref-pdf-button" onClick={() => window.print()}><ArrowDownToLine size={16}/>Download PDF</button><label className="ref-search"><Search size={16}/><input aria-label="Search trainers" placeholder="Search trainers..." value={search} onChange={(e) => { setPage(1); setSearch(e.target.value); }}/></label></div></div>
          <Notice error={error} onRetry={() => void load(page, search)}/>{loading ? <div className="ref-loading">Loading trainers…</div> : <div className="ref-table-scroll"><table className="ref-trainers-table"><thead><tr><th>No.</th><th>Full Name</th><th>Email</th><th>Phone</th><th>Joined</th><th>Actions</th></tr></thead><tbody>{rows.length ? rows.map((row, i) => <tr key={row.id}><td>{(page - 1) * 20 + i + 1}</td><td><span className="ref-person"><i>{initials(row.fullName)}</i><b>{row.fullName}</b></span></td><td>{row.email || '—'}</td><td>{row.phone || '—'}</td><td>{dateLabel(row.joinedAt)}</td><td><span className="ref-actions"><button className={row.isActive ? 'ref-switch on' : 'ref-switch'} disabled={busy === row.id} aria-pressed={row.isActive} aria-label={row.isActive ? 'Deactivate trainer' : 'Activate trainer'} onClick={() => void toggle(row)}><i/></button><button className="ref-trash" disabled={busy === row.id || !row.isActive} aria-label={`Remove ${row.fullName} access`} onClick={() => void remove(row)}><Trash2 size={16}/></button></span></td></tr>) : <tr><td colSpan="6" className="ref-no-rows">{search ? 'No trainers match your search.' : 'No trainers have been registered yet.'}</td></tr>}</tbody></table></div>}
          <div className="ref-table-footer"><span>{total ? `Showing ${(page - 1) * 20 + 1}–${Math.min(page * 20, total)} of ${total} trainers` : 'No trainers to show'}</span><div><button disabled={page <= 1 || loading} aria-label="Previous page" onClick={() => setPage((p) => Math.max(1, p - 1))}><ChevronLeft size={17}/></button><span>Page {page} of {pages}</span><button disabled={page >= pages || loading} aria-label="Next page" onClick={() => setPage((p) => Math.min(pages, p + 1))}><ChevronRight size={17}/></button></div></div>
        </section>
      </div>
    </section>
  </main>;
}

const trainerLinks = [['Overview', 'overview', BookOpen], ['Create daily session', 'create-session', CalendarPlus], ['Recurring sessions', 'recurring-sessions', CalendarDays], ['Tridin Videos & Tests', 'videos-tests', Video], ['Attendance', 'attendance', Users], ['Payments', 'payments', CreditCard]];
export function TrainerPortal() {
  const token = localStorage.getItem('trasan-token'); const name = localStorage.getItem('trasan-name') || 'Trainer'; const location = useLocation(); const navigate = useNavigate();
  const [dashboard, setDashboard] = useState(null); const [sessions, setSessions] = useState([]); const [resources, setResources] = useState({ materials: [], assignments: [], attendance: [] }); const [loading, setLoading] = useState(true); const [error, setError] = useState(''); const [mobile, setMobile] = useState(false); const [busy, setBusy] = useState(false); const [formError, setFormError] = useState('');
  const [form, setForm] = useState({ batchId: '', title: '', startsAt: localDateTime(new Date(Date.now() + 3600000)), durationMinutes: 60, recurrence: 'DAILY', meetingUrl: '' });
  const requestedSection = location.pathname.replace(/\/$/, '').split('/').pop() || 'overview'; const section = ['dashboard', 'trainer-dashboard'].includes(requestedSection) ? 'overview' : requestedSection; const title = trainerLinks.find((item) => item[1] === section)?.[0] || 'Overview';
  const load = async () => { setLoading(true); setError(''); try { const config = auth(); const [d, s, r] = await Promise.all([api.get('/dashboard', config), api.get('/trainer/sessions', config), api.get('/trainer/resources', config)]); if (d.data.data.role !== 'Trainer') { setError('This portal is for trainer accounts.'); return; } setDashboard(d.data.data); setSessions(s.data.data); setResources(r.data.data); setForm((prev) => ({ ...prev, batchId: prev.batchId || d.data.data.batches[0]?.id || '' })); } catch (e) { if ([401, 403].includes(e.response?.status)) { localStorage.removeItem('trasan-token'); localStorage.removeItem('trasan-name'); localStorage.removeItem('trasan-role'); window.dispatchEvent(new Event('trasan:auth-change')); navigate('/trainer/login', { replace: true }); return; } setError(e.response?.data?.error?.message || 'Could not load trainer workspace.'); } finally { setLoading(false); } };
  useEffect(() => { if (!token) { navigate('/trainer/login', { replace: true }); return; } void load(); }, [token]);
  const batches = dashboard?.batches || []; const courses = useMemo(() => new Set(batches.map((batch) => batch.course)).size, [dashboard]); const recurring = sessions.filter((session) => session.recurrence !== 'NONE' && session.status === 'SCHEDULED').length; const cancelled = sessions.filter((session) => session.status === 'CANCELLED' && new Date(session.startsAt).toDateString() === new Date().toDateString()).length; const upcoming = sessions.filter((session) => session.status === 'SCHEDULED' && new Date(session.startsAt) >= new Date()).sort((a, b) => new Date(a.startsAt) - new Date(b.startsAt))[0];
  async function createSession(e) { e.preventDefault(); setBusy(true); setFormError(''); try { await api.post('/trainer/sessions', { ...form, startsAt: new Date(form.startsAt).toISOString(), durationMinutes: Number(form.durationMinutes) }, auth()); await load(); navigate('/trainer-dashboard/recurring-sessions'); } catch (err) { setFormError(err.response?.data?.error?.message || 'Could not create the session.'); } finally { setBusy(false); } }
  async function changeSession(session, status) { setBusy(true); setError(''); try { await api.patch(`/trainer/sessions/${session.id}`, { status }, auth()); await load(); } catch (e) { setError(e.response?.data?.error?.message || 'Could not update this session.'); } finally { setBusy(false); } }
  const signOut = () => { localStorage.removeItem('trasan-token'); localStorage.removeItem('trasan-name'); localStorage.removeItem('trasan-role'); window.dispatchEvent(new Event('trasan:auth-change')); navigate('/login', { replace: true }); };
  if (!token) return <Navigate to="/trainer/login" replace/>;
  return <main className="ref-trainer-shell"><aside className={mobile ? 'ref-trainer-sidebar shown' : 'ref-trainer-sidebar'}><div className="ref-trainer-brand-row"><Link className="ref-trainer-brand" to="/"><img src="/trasan-logo-light.svg" alt="Trasan"/><span>Trainer Portal</span></Link><button onClick={() => setMobile((value) => !value)} aria-label="Toggle sidebar"><Menu size={19}/></button></div><nav aria-label="Trainer navigation">{trainerLinks.map(([label, key, Icon]) => <Link key={key} to={`/trainer-dashboard/${key}`} onClick={() => setMobile(false)} className={section === key ? 'ref-trainer-link active' : 'ref-trainer-link'}><Icon size={18}/><span>{label}</span></Link>)}</nav><div className="ref-trainer-profile"><i>{initials(name)}</i><b>{name}</b></div><button className="ref-trainer-logout" onClick={signOut}><LogOut size={16}/>Log out</button></aside>
    <section className="ref-trainer-main"><header className="ref-trainer-header"><button className="ref-trainer-menu" onClick={() => setMobile((value) => !value)} aria-label="Toggle sidebar"><Menu size={19}/></button><span>{title}</span><i>{initials(name)}</i></header><div className="ref-trainer-content"><div className="ref-trainer-heading"><div><h1>{section === 'overview' ? 'Trainer Portal' : title}</h1><p>{section === 'overview' ? 'Manage your courses, videos, and daily sessions.' : 'Manage your assigned classes and learning activity.'}</p></div><span>ACTIVE TRAINER</span></div><Notice error={error} onRetry={() => void load()}/>
      {loading ? <div className="ref-loading">Loading trainer workspace…</div> : section === 'overview' ? <><div className="ref-metric-grid"><article><BookOpen/><b>{courses}</b><span>Courses</span></article><article><CalendarDays/><b>{recurring}</b><span>Recurring sessions</span></article><article><X/><b>{cancelled}</b><span>Cancelled today</span></article><article><Clock3/><b>{timeLabel(upcoming?.startsAt)}</b><span>Next daily class</span></article></div><section className="ref-session-flow"><div className="ref-flow-heading"><div><h2>Recurring session flow</h2><p>Create a daily class for an assigned batch, share a meeting link, and pause or resume recurring sessions.</p></div><Link to="/trainer-dashboard/create-session"><Plus size={17}/>Create daily session</Link></div><div className="ref-flow-steps"><article><b>1</b><strong>Select course</strong></article><article><b>2</b><strong>Set daily time</strong></article><article><b>3</b><strong>Share meeting link</strong></article><article><b>4</b><strong>Manage exceptions</strong></article></div></section><section className="ref-assigned"><div><h2>Assigned batches</h2><span>{batches.length} batches</span></div>{batches.length ? batches.map((batch) => <article key={batch.id}><i><BookOpen size={17}/></i><span><b>{batch.name}</b><small>{batch.course}</small></span><strong>{batch.students} learners</strong></article>) : <p>No batches are assigned to your trainer account yet.</p>}</section></> : section === 'create-session' ? <section className="ref-content-card"><h2>Create daily session</h2><p>Schedule a class for one of your assigned batches.</p>{batches.length ? <form className="ref-session-form" onSubmit={createSession}><label>Assigned batch<select required value={form.batchId} onChange={(e) => setForm({ ...form, batchId: e.target.value })}><option value="">Select batch</option>{batches.map((batch) => <option key={batch.id} value={batch.id}>{batch.name} · {batch.course}</option>)}</select></label><label>Session title<input required minLength="2" maxLength="120" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. React fundamentals"/></label><div><label>Start date &amp; time<input type="datetime-local" required value={form.startsAt} onChange={(e) => setForm({ ...form, startsAt: e.target.value })}/></label><label>Duration<select value={form.durationMinutes} onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })}><option value="30">30 minutes</option><option value="60">60 minutes</option><option value="90">90 minutes</option><option value="120">2 hours</option></select></label></div><div><label>Repeat<select value={form.recurrence} onChange={(e) => setForm({ ...form, recurrence: e.target.value })}><option value="DAILY">Every day</option><option value="WEEKLY">Every week</option><option value="NONE">One time</option></select></label><label>Meeting link<input type="url" value={form.meetingUrl} onChange={(e) => setForm({ ...form, meetingUrl: e.target.value })} placeholder="https://..."/></label></div>{formError && <p className="ref-form-error" role="alert">{formError}</p>}<footer><Link to="/trainer-dashboard/overview"><ArrowRight size={16}/>Cancel</Link><button disabled={busy}><Plus size={16}/>{busy ? 'Saving…' : 'Create session'}</button></footer></form> : <p className="ref-empty">Ask an admin to assign a batch before scheduling a class.</p>}</section> : section === 'recurring-sessions' ? <section className="ref-content-card"><div className="ref-content-title"><div><h2>Recurring sessions</h2><p>Upcoming classes and scheduled sessions.</p></div><Link to="/trainer-dashboard/create-session"><Plus size={16}/>Create session</Link></div>{sessions.length ? <div className="ref-session-list">{sessions.map((session) => <article key={session.id}><i><CalendarDays size={18}/></i><span><b>{session.title}</b><small>{session.batch.name} · {session.batch.course.name} · {dateLabel(session.startsAt)} at {timeLabel(session.startsAt)}</small><small>{session.recurrence === 'DAILY' ? 'Daily' : session.recurrence === 'WEEKLY' ? 'Weekly' : 'One time'} · {session.durationMinutes} minutes</small></span>{session.meetingUrl && <a href={session.meetingUrl} target="_blank" rel="noreferrer">Join link <ArrowRight size={14}/></a>}<em className={session.status.toLowerCase()}>{session.status}</em>{session.status === 'SCHEDULED' && <button disabled={busy} onClick={() => void changeSession(session, 'PAUSED')}>Pause</button>}{session.status === 'PAUSED' && <button disabled={busy} onClick={() => void changeSession(session, 'SCHEDULED')}>Resume</button>}</article>)}</div> : <p className="ref-empty">No sessions yet. Create a daily session to get started.</p>}</section> : section === 'videos-tests' ? <section className="ref-content-card"><h2>Tridin Videos &amp; Tests</h2><p>Materials and assignments shared with your assigned batches.</p><div className="ref-resource-list">{resources.materials.map((item) => <article key={`m-${item.id}`}><i><PlayCircle size={19}/></i><span><b>{item.title}</b><small>{item.course.name}{item.batch ? ` · ${item.batch.name}` : ''}</small></span>{item.externalUrl && <a href={item.externalUrl} target="_blank" rel="noreferrer" aria-label={`Open ${item.title}`}><ArrowRight size={16}/></a>}</article>)}{resources.assignments.map((item) => <article key={`a-${item.id}`}><i><FileText size={19}/></i><span><b>{item.title}</b><small>{item.batch.name} · Due {dateLabel(item.dueAt)}</small></span><small>{item.submissions} submissions</small></article>)}</div>{!resources.materials.length && !resources.assignments.length && <p className="ref-empty">No videos, tests, or learning materials are available for your batches yet.</p>}</section> : section === 'attendance' ? <section className="ref-content-card"><h2>Attendance overview</h2><p>Attendance records for your assigned batches.</p>{resources.attendance.length ? <div className="ref-attendance">{resources.attendance.map((row) => <article key={row.batchId}><i><Users size={17}/></i><span><b>{row.batchName}</b><small>{row.course}</small></span><strong>{row.present} present</strong><small>{row.absent} absent · {row.late} late</small></article>)}</div> : <p className="ref-empty">No attendance has been recorded for your assigned batches yet.</p>}</section> : section === 'payments' ? <section className="ref-content-card"><h2>Payments</h2><p>Trainer payment records</p><p className="ref-empty">Trainer payment records are not available yet. Contact an admin for payment information.</p></section> : null}
    </div></section>
  </main>;
}
