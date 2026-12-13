import React, { useEffect, useRef, useState } from 'react';
import { Link, Navigate, Route, Routes, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowRight, ArrowUp, Code2, GraduationCap, ShieldCheck, Sparkles, Check, Menu, X, ArrowUpRight, LayoutDashboard, Users, BriefcaseBusiness, WalletCards, ClipboardCheck, BookOpen, LogOut, Bell, Search, CircleHelp, ChevronDown, TrendingUp, Mail, LockKeyhole, LogIn, Eye, EyeOff, Instagram, MapPin, Phone } from 'lucide-react';
import axios from 'axios';
import { AdminDashboardPage, AdminTrainersPage, TrainerPortal } from './Portals.jsx';
import { z } from 'zod';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || '/api', timeout: 10000 });
const INSTAGRAM_URL = 'https://www.instagram.com/trasan_it_solutions/';
function readStoredSession() {
  const token = localStorage.getItem('trasan-token');
  return token ? { token, name: localStorage.getItem('trasan-name') || 'My account', role: localStorage.getItem('trasan-role') || '' } : null;
}
function apiErrorMessage(error, fallback) {
  if (!error.response || [502, 504].includes(error.response.status)) return 'Backend API is unreachable. Start the backend and confirm it is listening on port 4000.';
  if (error.code === 'ECONNABORTED') return 'The API took too long to respond. Check that the backend and database are running, then retry.';
  if (error.response?.data?.error?.message) return error.response.data.error.message;
  if (error.response.status === 500 && typeof error.response.data !== 'object') return 'Backend API is unreachable. Start the backend and confirm it is listening on port 4000.';
  if (error.response.status === 503) return 'PostgreSQL is unavailable. Check DATABASE_URL, then run the database migrations and seed.';
  if (error.response.status >= 500) return 'The backend could not complete this request. Check the backend logs.';
  return fallback;
}
const defaults = { brandName: 'Trasan IT Solutions', tagline: 'START YOUR IT CAREER WITH CONFIDENCE', secondaryTagline: 'Code Â· Learn Â· Build Â· Grow', mission: 'Learn in-demand skills, work on real projects, and get placement guidance for opportunities in top IT companies.', vision: 'Learn Today... Lead Tomorrow...', phones: ['9066660360', '+91 7892-511055', '+91 80-72926771'], social: '/trasanit', address: '', joinMessage: 'JOIN NOW FOR 2026 BATCHES', partnerMessage: 'Your Trusted IT Learning Partner', highlights: ['Skills', 'Projects', 'Placement', 'Career Growth'], features: ['Expert Trainers', 'Placement Support', 'Live Online Classes', 'Industry Oriented Curriculum'], socialNetworks: ['Facebook', 'YouTube', 'LinkedIn'] };
const schema = z.object({ name: z.string().trim().min(2).max(100), mobile: z.string().trim().regex(/^\+?[0-9 ()-]{10,16}$/), email: z.string().trim().email().max(254), courseId: z.string().min(1), qualification: z.string().trim().max(100).optional(), learningMode: z.enum(['CLASSROOM', 'ONLINE', 'HYBRID']), message: z.string().trim().max(1200).optional() });

let coursesCache = null;
let coursesRequest = null;
let settingsCache = null;
let settingsRequest = null;
function requestCourses(force = false) {
  if (coursesRequest) return coursesRequest;
  if (!force && coursesCache) return Promise.resolve(coursesCache);
  coursesRequest = api.get('/courses').then(({ data }) => { if (!Array.isArray(data.data)) throw new Error('Unexpected courses response'); coursesCache = data.data; return coursesCache; }).finally(() => { coursesRequest = null; });
  return coursesRequest;
}
function requestSettings() {
  if (settingsCache) return Promise.resolve(settingsCache);
  if (!settingsRequest) settingsRequest = api.get('/settings/public').then(({ data }) => { settingsCache = { ...defaults, ...data.data }; return settingsCache; }).catch(() => defaults).finally(() => { settingsRequest = null; });
  return settingsRequest;
}
function useCourses() {
  const [courses, setCourses] = useState([]); const [error, setError] = useState(''); const [loading, setLoading] = useState(true);
  useEffect(() => { let active = true; setLoading(true); setError(''); requestCourses().then(data => { if (active) setCourses(data); }).catch(e => { if (active) setError(apiErrorMessage(e, 'Could not load courses.')); }).finally(() => { if (active) setLoading(false); }); return () => { active = false; }; }, []);
  const reload = () => { setLoading(true); setError(''); requestCourses(true).then(setCourses).catch(e => setError(apiErrorMessage(e, 'Could not load courses.'))).finally(() => setLoading(false)); };
  return { courses, error, loading, reload };
}
function useSettings() { const [settings, setSettings] = useState(defaults); useEffect(() => { let active = true; requestSettings().then(value => { if (active) setSettings(value); }); return () => { active = false; }; }, []); return settings; }

function Header() {
  const [open, setOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [session, setSession] = useState(readStoredSession);
  const [profileOpen, setProfileOpen] = useState(false);
  const searchInput = useRef(null);
  const navigate = useNavigate();
  const { courses } = useCourses();
  const settings = useSettings();
  const close = () => { setOpen(false); setOpenDropdown(''); };
  useEffect(() => {
    const syncSession = () => { setSession(readStoredSession()); setProfileOpen(false); };
    window.addEventListener('storage', syncSession);
    window.addEventListener('trasan:auth-change', syncSession);
    return () => { window.removeEventListener('storage', syncSession); window.removeEventListener('trasan:auth-change', syncSession); };
  }, []);
  useEffect(() => {
    if (!session?.token || session.role) return;
    api.get('/dashboard', { headers: { Authorization: `Bearer ${session.token}` } }).then(({ data }) => {
      const role = data.data.role;
      localStorage.setItem('trasan-role', role);
      setSession(readStoredSession());
    }).catch(() => {});
  }, [session?.token, session?.role]);
  const dashboardPath = session?.role === 'Student' ? '/candidate/dashboard' : session?.role === 'Admin' ? '/admin/dashboard' : session?.role === 'Trainer' ? '/trainer-dashboard/overview' : session?.role ? `/${session.role.toLowerCase().replaceAll(' ', '-')}/dashboard` : '/login';
  const signOut = () => {
    localStorage.removeItem('trasan-token');
    localStorage.removeItem('trasan-name');
    localStorage.removeItem('trasan-role');
    setSession(null);
    setProfileOpen(false);
    close();
    window.dispatchEvent(new Event('trasan:auth-change'));
  };
  useEffect(() => { if (searchOpen) searchInput.current?.focus(); }, [searchOpen]);
  function submitSearch(event) {
    event.preventDefault();
    const query = search.trim();
    navigate(query ? `/courses?search=${encodeURIComponent(query)}` : '/courses');
    setSearchOpen(false);
    close();
  }
  const courseItems = courses.slice(0, 8).map(course => ({ label: course.name, to: `/courses/${course.slug}` }));
  courseItems.push({ label: 'View all courses', to: '/courses' });
  const serviceItems = settings.features.map((feature, index) => ({ label: feature, to: `/services#service-${index}` }));
  serviceItems.push({ label: 'View all services', to: '/services' });
  return <header className="topbar">
    <Link to="/" className="brand brand-image" onClick={close}><img className="brand-logo" src="/trasan-logo.svg" alt="Trasan IT Solutions"/></Link>
    <button className="mobile-menu" onClick={() => setOpen(!open)} aria-label="Toggle navigation" aria-expanded={open}>{open ? <X/> : <Menu/>}</button>
    <nav className={open ? 'nav open' : 'nav'} aria-label="Main navigation">
      <Link to="/" onClick={close}>Home</Link>
      <Link to="/about" onClick={close}>About</Link>
      <NavDropdown label="Courses" to="/courses" items={courseItems} open={openDropdown === 'courses'} onOpen={() => setOpenDropdown('courses')} onClose={() => setOpenDropdown('')} close={close}/>
      <NavDropdown label="Services" to="/services" items={serviceItems} open={openDropdown === 'services'} onOpen={() => setOpenDropdown('services')} onClose={() => setOpenDropdown('')} close={close}/>
      <Link to="/placements" onClick={close}>Placements</Link>
      <Link to="/contact" onClick={close}>Contact</Link>
      {searchOpen ? <form className="nav-search-form" role="search" onSubmit={submitSearch}><Search size={17}/><input ref={searchInput} value={search} onChange={event => setSearch(event.target.value)} placeholder="Search courses" aria-label="Search courses"/><button type="submit" aria-label="Submit course search"><ArrowRight size={16}/></button></form> : <button type="button" className="nav-search" onClick={() => setSearchOpen(true)} aria-label="Open course search"><Search size={18}/></button>}
      {session ? <div className={`nav-profile${profileOpen ? ' open' : ''}`}>
        <button type="button" className="nav-cta nav-profile-trigger" aria-expanded={profileOpen} aria-label={`Account menu for ${session.name}`} onClick={() => setProfileOpen(value => !value)}><span className="nav-profile-avatar">{session.name.slice(0, 1).toUpperCase()}</span><span className="nav-profile-name">{session.name}</span><ChevronDown size={14}/></button>
        <div className="nav-profile-menu"><Link to={dashboardPath} onClick={() => { setProfileOpen(false); close(); }}><LayoutDashboard size={16}/>View dashboard<ArrowRight size={14}/></Link><Link to="/" onClick={() => { setProfileOpen(false); close(); }}><ArrowUpRight size={16}/>Public website<ArrowRight size={14}/></Link><button type="button" onClick={signOut}><LogOut size={16}/>Log out</button></div>
      </div> : <Link className="nav-cta" to="/student/login" onClick={close}>Login <ArrowRight size={14}/></Link>}
    </nav>
  </header>;
}

function NavDropdown({ label, to, items, open, onOpen, onClose, close }) {
  return <div className={`nav-dropdown${open ? ' open' : ''}`} onMouseEnter={onOpen} onMouseLeave={onClose}>
    <div className="nav-dropdown-trigger"><Link to={to} onClick={close}>{label}</Link><button type="button" aria-label={`Show ${label.toLowerCase()} options`} aria-expanded={open} onClick={() => open ? onClose() : onOpen()}><ChevronDown size={13}/></button></div>
    <div className="nav-dropdown-menu">{items.map(item => <Link className="nav-submenu-link" key={item.to + item.label} to={item.to} onClick={close}>{item.label}<ArrowRight size={13}/></Link>)}</div>
  </div>;
}

function CourseCards({ courses }) {
  const icons = [<Code2 key="code"/>, <GraduationCap key="learn"/>, <Sparkles key="spark"/>, <ShieldCheck key="secure"/>];
  return <div className="course-grid">{courses.map((course, index) => <article className="course-card" key={course.id}>
    <div className={`course-art art-${index % 4}`}><span className="course-icon">{icons[index % icons.length]}</span><span className="course-index">PATH {String(index + 1).padStart(2, '0')}</span><div className="art-grid"/></div>
    <div className="course-body"><span className="eyebrow">{course.level || 'CAREER PROGRAM'}</span><h3>{course.name}</h3><p>{course.description}</p>
      <div className="course-meta">{course.duration && <span>{course.duration}</span>}{course.fees && <span>₹{Number(course.fees).toLocaleString('en-IN')}</span>}</div>
      <Link to={`/courses/${course.slug}`} className="course-link">View course <ArrowRight size={15}/></Link>
    </div>
  </article>)}</div>;
}

function GlassLearningHub({ courses }) {
  const [query, setQuery] = useState('');
  const [step, setStep] = useState(1);
  const navigate = useNavigate();
  const matches = courses.filter(course => `${course.name} ${course.description || ''} ${course.level || ''}`.toLowerCase().includes(query.trim().toLowerCase())).slice(0, 4);
  const steps = ['Explore a course', 'Build practical skills', 'Grow with guidance'];
  function searchCourses(event) {
    event.preventDefault();
    navigate(query.trim() ? `/courses?search=${encodeURIComponent(query.trim())}` : '/courses');
  }
  return <section className="liquid-hub" aria-labelledby="liquid-hub-title">
    <span className="liquid-hub-orb liquid-hub-orb-one"/><span className="liquid-hub-orb liquid-hub-orb-two"/>
    <div className="liquid-hub-copy"><span className="liquid-hub-kicker"><Sparkles size={15}/> YOUR NEXT STEP</span><h2 id="liquid-hub-title">A clearer way to find your path.</h2><p>Explore Trasan courses, find a program, and choose your next learning step.</p>
      <form className="liquid-search" role="search" onSubmit={searchCourses}><span className="liquid-match-count" aria-live="polite">{query ? `${matches.length} matching courses` : 'COURSE FINDER'}</span><div className="liquid-search-shell"><Search size={20}/><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search courses" aria-label="Search Trasan courses"/><button type="submit" aria-label="Show matching courses"><ArrowRight size={18}/></button></div>
        {query && matches.length > 0 && <div className="liquid-search-results">{matches.map(course => <Link key={course.id} to={`/courses/${course.slug}`}><span>{course.name}<small>{course.level || 'Career program'}</small></span><ArrowUpRight size={16}/></Link>)}</div>}
        {query && matches.length === 0 && <div className="liquid-search-empty" role="status">No matching courses. <Link to={`/courses?search=${encodeURIComponent(query)}`}>Search all courses</Link></div>}
      </form>
    </div>
    <div className="liquid-hub-tools"><article className="liquid-tool-card"><div className="liquid-card-heading"><span className="liquid-icon"><GraduationCap size={20}/></span><span><b>Your learning path</b><small>{steps[step - 1]}</small></span></div>
      <div className="liquid-path-track"><span style={{ width: `${step * 33.333}%` }}/></div><label className="liquid-path-range">Choose a step<input type="range" min="1" max="3" step="1" value={step} aria-valuetext={steps[step - 1]} onChange={event => setStep(Number(event.target.value))}/><span><i>Explore</i><i>Build</i><i>Grow</i></span></label>
      <Link className="liquid-path-link" to={step === 1 ? '/courses' : '/contact'}>{step === 1 ? 'Browse courses' : 'Talk to our team'} <ArrowRight size={15}/></Link>
    </article><div className="liquid-glass-note"><span className="liquid-glass-dot"/><span><b>Learn by doing</b><small>Practical skills, project work, and guidance.</small></span><ArrowUpRight size={17}/></div></div>
  </section>;
}

function Footer({ settings }) {
  const phones = Array.isArray(settings.phones) ? settings.phones : defaults.phones;
  const features = Array.isArray(settings.features) ? settings.features : [];
  const instagramUrl = settings.instagramUrl || INSTAGRAM_URL;
  const instagramHandle = settings.instagramHandle || '@trasan_it_solutions';
  const links = [['Home', '/'], ['About us', '/about'], ['Courses', '/courses'], ['Services', '/services'], ['Placements', '/placements'], ['Contact', '/contact']];
  return <footer className="site-footer">
    <div className="site-footer-company">
      <Link to="/" className="site-footer-brand"><img src="/trasan-logo-light.svg" alt="Trasan IT Solutions"/></Link>
      <p className="site-footer-tagline">{settings.tagline}</p><p className="site-footer-secondary">{settings.secondaryTagline}</p>
      {settings.address && <><p className="site-footer-address"><MapPin size={17}/><span>{settings.address}</span></p><a className="site-footer-map" href={`https://maps.google.com/?q=${encodeURIComponent(settings.address)}`} target="_blank" rel="noopener noreferrer">View on Google Maps <ArrowUpRight size={14}/></a></>}
      {settings.email && <a className="site-footer-contact" href={`mailto:${settings.email}`}><Mail size={16}/>{settings.email}</a>}
      <div className="site-footer-phones">{phones.map(phone => <a className="site-footer-contact" key={phone} href={`tel:${phone.replace(/[^+\d]/g, '')}`}><Phone size={16}/>{phone}</a>)}</div>
      <a className="site-footer-instagram" href={instagramUrl} target="_blank" rel="noopener noreferrer" aria-label={`Open Trasan on Instagram (${instagramHandle})`}><Instagram size={19}/><span>Instagram</span></a>
    </div>
    <nav className="site-footer-column" aria-label="Useful links"><h2>Useful links</h2>{links.map(([label, href]) => <Link key={label} to={href}>{label}</Link>)}</nav>
    <nav className="site-footer-column" aria-label="Our services"><h2>Our services</h2>{features.map((feature, index) => <Link key={feature} to={`/services#service-${index}`}>{feature}</Link>)}<Link to="/services">Explore all services</Link></nav>
    <div className="site-footer-follow"><h2>Follow Trasan</h2><p>Updates from Trasan IT Solutions.</p><a href={instagramUrl} target="_blank" rel="noopener noreferrer" aria-label={`Follow ${instagramHandle} on Instagram`}><Instagram size={19}/><span>{instagramHandle}</span><ArrowUpRight size={15}/></a></div>
    <div className="site-footer-bottom"><span>© {new Date().getFullYear()} {settings.brandName}. All rights reserved.</span><span>{settings.partnerMessage}</span><nav className="site-footer-portals" aria-label="Staff portals"><Link to="/admin/login">Admin portal <ArrowUpRight size={13}/></Link><Link to="/trainer/login">Trainer portal <ArrowUpRight size={13}/></Link></nav></div>
  </footer>;
}
function CourseDirectory({ courses }) { return <div className="course-directory"><nav className="course-directory-nav" aria-label="Course programs">{courses.map((course,i)=><a key={course.id} href={`#home-course-${course.slug}`}><span>{String(i+1).padStart(2,'0')}</span>{course.name}<ArrowRight size={14}/></a>)}</nav><div className="course-directory-list">{courses.map((course,i)=><article className={`course-directory-item art-${i%4}`} id={`home-course-${course.slug}`} key={course.id}><div className="course-directory-marker"><span>{String(i+1).padStart(2,'0')}</span>{[<Code2/>,<GraduationCap/>,<Sparkles/>,<ShieldCheck/>][i%4]}</div><div className="course-directory-copy"><span className="eyebrow">{course.level || 'CAREER PROGRAM'}</span><h3>{course.name}</h3><p>{course.description}</p><div className="course-meta">{course.duration && <span>{course.duration}</span>}{course.fees && <span>â‚¹{Number(course.fees).toLocaleString('en-IN')}</span>}</div><Link to={`/courses/${course.slug}`} className="course-link">View course <ArrowRight size={15}/></Link></div></article>)}</div></div>; }
function CourseState({ loading, error, reload }) { if (loading) return <p className="empty-state" role="status">Loading coursesâ€¦</p>; if (error) return <div className="empty-state" role="alert">{error}<br/><button className="button button-primary" onClick={reload} style={{marginTop:12}}>Retry</button></div>; return null; }

function Enquiry({ courses, settings }) {
  const [form, setForm] = useState({ name: '', mobile: '', email: '', courseId: '', qualification: '', learningMode: 'ONLINE', message: '' }); const [state, setState] = useState({ busy: false, error: '', ref: '' });
  const update = e => setForm({ ...form, [e.target.name]: e.target.value });
  async function submit(e) { e.preventDefault(); setState({ busy: true, error: '', ref: '' }); const parsed = schema.safeParse(form); if (!parsed.success) return setState({ busy: false, error: parsed.error.issues[0].message, ref: '' }); try { const { data } = await api.post('/leads', parsed.data); setState({ busy: false, error: '', ref: data.data.referenceNumber }); setForm({ name: '', mobile: '', email: '', courseId: '', qualification: '', learningMode: 'ONLINE', message: '' }); } catch (err) { setState({ busy: false, error: apiErrorMessage(err, 'Enquiry API unavailable. Please try again later.'), ref: '' }); } }
  return <form className="enquiry-form" onSubmit={submit}><div className="form-heading"><span className="eyebrow">LET'S FIND YOUR NEXT STEP</span><h3>Talk to a course counsellor</h3><p>Tell us about your goals. Our team will get in touch.</p></div><div className="form-grid"><label>Your name<input name="name" value={form.name} onChange={update} required/></label><label>Phone number<input name="mobile" value={form.mobile} onChange={update} required/></label><label>Email address<input name="email" type="email" value={form.email} onChange={update} required/></label><label>Interested program<select name="courseId" value={form.courseId} onChange={update} required><option value="">Select a program</option>{courses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label><label>Learning mode<select name="learningMode" value={form.learningMode} onChange={update}><option value="ONLINE">Online</option><option value="CLASSROOM">Classroom</option><option value="HYBRID">Hybrid</option></select></label><label>Qualification<input name="qualification" value={form.qualification} onChange={update}/></label></div><label>Message<textarea name="message" rows="3" value={form.message} onChange={update}/></label>{state.error && <p className="form-error" role="alert">{state.error}</p>}{state.ref && <p className="form-success" role="status"><Check size={17}/> Enquiry received. Reference: {state.ref}</p>}<button className="button button-primary submit" disabled={state.busy}>{state.busy ? 'Sendingâ€¦' : 'Request a conversation'} <ArrowRight size={17}/></button><small className="privacy-note"><ShieldCheck size={14}/> Your details are used only to respond to this enquiry.</small></form>;
}

function PosterContent({ settings }) {
  const icons = { Skills: <Sparkles/>, Projects: <Code2/>, Placement: <GraduationCap/>, 'Career Growth': <ArrowUpRight/> };
  return <section className="poster-content section-wrap"><div className="poster-intro"><span className="eyebrow">{settings.partnerMessage}</span><h2>{settings.mission}</h2><p>{settings.vision}</p><Link to="/contact" className="button button-primary">{settings.joinMessage} <ArrowRight size={16}/></Link></div><div className="poster-highlights">{settings.highlights.map(item => <div key={item}>{icons[item] || <Check/>}<b>{item}</b></div>)}</div><div className="poster-features">{settings.features.map(item => <div key={item}><Check size={17}/>{item}</div>)}</div><div className="poster-social"><span>Follow us</span><b>f</b><b>â–¶</b><b>in</b><a href={`https://instagram.com/${settings.social.replace(/^\//, '')}`}>{settings.social}</a></div></section>;
}

function Home() {
  const { courses, error, loading, reload } = useCourses();
  const settings = useSettings();
  const taglineParts = settings.tagline.split(/\s+WITH\s+/i);
  const techIcons = [<Code2/>, <Code2/>, <Sparkles/>, <GraduationCap/>, <ShieldCheck/>, <TrendingUp/>];
  const journeyIcons = [<Sparkles/>, <Code2/>, <GraduationCap/>, <TrendingUp/>];
  return <><Header/><main className="home-page home-3d">
    <section className="hero home-hero">
      <div className="hero-copy">
        <div className="pill"><span/> INNOVATE <b>·</b> LEARN <b>·</b> GROW</div>
        <p className="hero-brandline">{settings.brandName}</p>
        <h1>{taglineParts.length > 1 ? <>{taglineParts[0]} <span className="hero-title-accent">WITH {taglineParts.slice(1).join(' WITH ')}</span></> : settings.tagline}</h1>
        <p className="hero-lede">Build your skills, explore opportunities, and shape a successful career with practical IT learning.</p>
        <div className="hero-actions"><Link to="/courses" className="button button-primary">Explore Courses <ArrowRight size={17}/></Link><Link to="/about" className="text-link"><span className="play-icon">▶</span> Discover Trasan</Link></div>
        <div className="hero-proof hero-proof-points">{settings.features.slice(0,3).map((feature,i)=><span key={feature}><i>{journeyIcons[i]}</i>{feature}</span>)}</div>
      </div>
      <div className="hero-scene" aria-label="3D Trasan learning studio illustration">
        <div className="scene-halo halo-one"/><div className="scene-halo halo-two"/><div className="scene-grid"/>
        <div className="tech-cube cube-0"><i>{techIcons[0]}</i><b>React</b></div><div className="tech-cube cube-1"><i>{techIcons[1]}</i><b>Node.js</b></div><div className="tech-cube cube-2"><i>{techIcons[2]}</i><b>Java</b></div><div className="tech-cube cube-3"><i>{techIcons[3]}</i><b>Python</b></div><div className="tech-cube cube-4"><i>{techIcons[4]}</i><b>Testing</b></div><div className="tech-cube cube-5"><i>{techIcons[5]}</i><b>Data</b></div>
        <div className="laptop-model"><div className="laptop-lid"><div className="laptop-screen"><img src="/trasan-logo-light.svg" alt=""/><span>{settings.secondaryTagline}</span><i>LEARNING STUDIO</i></div></div><div className="laptop-keyboard"><div className="keyboard-keys"/><div className="keyboard-trackpad"/></div></div>
        <div className="model-podium podium-back"/><div className="model-podium podium-front"/><div className="model-ring ring-one"/><div className="model-ring ring-two"/>
        <div className="scene-caption"><span className="scene-caption-dot"/><span><b>YOUR NEXT CHAPTER</b><small>Starts with a skill.</small></span></div>
      </div>
    </section>
    <GlassLearningHub courses={courses}/>
    <section className="trust-strip home-trust-strip" id="services" aria-label="Trasan learning features">{settings.features.map((feature,i)=><div id={`service-${i}`} key={feature}>{journeyIcons[i%journeyIcons.length]}<span>{feature}</span></div>)}</section>
    <section className="home-services section-wrap" id="courses"><div className="section-head"><div><span className="eyebrow">OUR COURSES</span><h2>Upgrade your skills.<br/><em>Build what’s next.</em></h2><p>Explore industry-focused programs and find a learning path that fits your goals.</p></div><Link className="text-link" to="/courses">View all courses <ArrowRight size={15}/></Link></div><CourseState loading={loading} error={error} reload={reload}/>{!loading && !error && (courses.length ? <CourseCards courses={courses}/> : <p className="empty-state">No courses are currently available.</p>)}</section>
    <section className="home-about about-3d" id="about"><div className="home-about-copy"><span className="eyebrow">ABOUT TRASAN</span><h2>Empowering learners with technology.</h2><p>{settings.mission}</p><Link to="/about" className="button button-primary">Learn more <ArrowRight size={16}/></Link></div><div className="about-model" aria-label="3D learning pathway illustration"><div className="about-model-backdrop"/><div className="about-orbit about-orbit-a"/><div className="about-orbit about-orbit-b"/><div className="about-screen"><div className="about-screen-top"><span/><span/><span/><b>CAREER PATHWAY</b></div><div className="about-screen-body"><img src="/trasan-logo.svg" alt="Trasan IT Solutions"/><strong>Learn new skills</strong><span>Code · Learn · Build · Grow</span><div className="about-progress"><i/><i/><i/><i/></div></div></div><div className="about-float float-skill">Learn new skills <ArrowUpRight size={14}/></div><div className="about-float float-build">Build real projects <Code2 size={15}/></div><div className="about-float float-grow">Grow your career <TrendingUp size={15}/></div><div className="about-platform"/></div><div className="home-about-cta"><span className="eyebrow">{settings.partnerMessage}</span><h3>{settings.joinMessage}</h3><p>{settings.vision}</p><Link to="/contact" className="button button-light">Talk to our team <ArrowRight size={16}/></Link></div></section>
    <section className="journey-section" id="placements"><div className="journey-copy"><span className="eyebrow">YOUR LEARNING JOURNEY</span><h2>Learn with purpose.<br/><em>Grow with confidence.</em></h2><p>Make progress one practical step at a time: build core skills, apply them in projects, and prepare for your next opportunity.</p><Link to="/contact" className="button button-primary">Start your journey <ArrowRight size={16}/></Link></div><div className="journey-steps">{settings.highlights.map((item,i)=><article className={'journey-step journey-step-'+i} key={item}><span className="journey-step-icon">{journeyIcons[i%journeyIcons.length]}</span><span className="journey-step-copy"><small>STEP {String(i+1).padStart(2,'0')}</small><b>{item}</b></span><ArrowUpRight size={17}/></article>)}</div></section>
    <section className="contact-section contact-3d"><div className="contact-inner"><div className="contact-copy"><span className="eyebrow">CONTACT US</span><h2>Let’s build your future together.</h2><p>Have a question? Talk to our team about courses and learning options.</p><div className="contact-model" aria-hidden="true"><div className="contact-model-orbit"/><div className="contact-envelope"><span>@</span></div><div className="contact-phone-model"><i/></div><div className="contact-pin-model"/></div></div><Enquiry courses={courses} settings={settings}/></div></section>
  </main><Footer settings={settings}/></>;
}function CoursesPage() { const { courses, error, loading, reload } = useCourses(); const settings = useSettings(); const [searchParams, setSearchParams] = useSearchParams(); const query = searchParams.get('search') || ''; const filtered = courses.filter(course => `${course.name} ${course.description} ${course.level || ''}`.toLowerCase().includes(query.trim().toLowerCase())); return <><Header/><main className="section-wrap"><span className="eyebrow">TRASAN IT SOLUTIONS</span><h1>Courses</h1><p>Explore available learning programs.</p><label className="course-page-search"><Search size={18}/><input value={query} onChange={event => setSearchParams(event.target.value ? { search: event.target.value } : {})} placeholder="Search courses" aria-label="Search courses"/></label><CourseState loading={loading} error={error} reload={reload}/>{!loading && !error && (filtered.length ? <CourseCards courses={filtered}/> : <p className="empty-state">{query ? `No courses match “${query}”.` : 'No courses are currently available.'}</p>)}</main><Footer settings={settings}/></>; }
function CourseDetailPage() { const { slug } = useParams(); const { courses, error, loading, reload } = useCourses(); const settings = useSettings(); const course = courses.find(c => c.slug === slug); return <><Header/><main className="section-wrap"><Link to="/courses" className="text-link">â† All courses</Link>{loading ? <p className="empty-state">Loading courseâ€¦</p> : error ? <CourseState error={error} reload={reload}/> : course ? <><span className="eyebrow">{course.level || 'CAREER PROGRAM'}</span><h1>{course.name}</h1><p>{course.description}</p>{course.duration && <p>Duration: {course.duration}</p>}{course.fees && <p>Fees: â‚¹{Number(course.fees).toLocaleString('en-IN')}</p>}{course.learningOutcomes?.length > 0 && <><h2>Learning outcomes</h2><ul>{course.learningOutcomes.map(x => <li key={x}>{x}</li>)}</ul></>}<Link className="button button-primary" to="/contact">Enquire about this course</Link></> : <p className="empty-state" role="alert">Course not found.</p>}</main><Footer settings={settings}/></>; }
function AboutPage() { const settings = useSettings(); return <><Header/><main className="section-wrap"><span className="eyebrow">ABOUT US | {settings.partnerMessage}</span><h1>{settings.brandName}</h1><h2>{settings.tagline}</h2><p>{settings.secondaryTagline}</p><div className="approach-grid"><article><h3>Our mission</h3><p>{settings.mission}</p></article><article><h3>Our vision</h3><p>{settings.vision}</p></article>{settings.features.map(feature => <article key={feature}><h3>{feature}</h3><p>Part of the Trasan IT Solutions learning experience.</p></article>)}</div></main><PosterContent settings={settings}/><Footer settings={settings}/></>; }
function ServicesPage() { const settings = useSettings(); const descriptions = ['Learn with experienced trainers and structured guidance.', 'Get support preparing for career opportunities.', 'Choose flexible online learning options.', 'Build practical skills through career-focused learning.']; return <><Header/><main className="section-wrap service-page"><span className="eyebrow">TRASAN IT SOLUTIONS</span><h1>Services</h1><p>Explore the learning and career support available through Trasan.</p><div className="service-overview-grid">{settings.features.map((feature,index)=><article className="service-overview-card" id={`service-${index}`} key={feature}><span className="eyebrow">SERVICE {String(index+1).padStart(2,'0')}</span><h2>{feature}</h2><p>{descriptions[index % descriptions.length]}</p><Link to={index === 0 ? '/courses' : '/contact'} className="text-link">{index === 0 ? 'Explore courses' : 'Talk to our team'} <ArrowRight size={15}/></Link></article>)}</div><PosterContent settings={settings}/></main><Footer settings={settings}/></>; }
function PlacementsPage() { const settings = useSettings(); return <><Header/><main className="section-wrap placement-page"><span className="eyebrow">CAREER PREPARATION</span><h1>Placements</h1><p>Build practical skills, work on projects, and get guidance as you prepare for career opportunities.</p><div className="placement-steps">{settings.highlights.map((item,index)=><article key={item}><span>{String(index+1).padStart(2,'0')}</span><h2>{item}</h2><p>{index === 2 ? 'Get placement guidance as you prepare to apply for opportunities.' : 'A practical part of your learning and career preparation journey.'}</p></article>)}</div><p className="placement-note">Placement guidance supports your preparation; employment outcomes depend on individual readiness and employer selection.</p><Link to="/contact" className="button button-primary">Talk to our team <ArrowRight size={16}/></Link></main><Footer settings={settings}/></>; }
function ContactPage() { const { courses, error, loading, reload } = useCourses(); const settings = useSettings(); return <><Header/><main className="contact-section"><div className="contact-inner"><div className="contact-copy"><span className="eyebrow">CONTACT</span><h2>Talk to a course counsellor.</h2>{settings.address && <p>{settings.address}</p>}<div className="contact-phone"><span>CALL OUR TEAM</span>{settings.phones.map(p => <a key={p} href={`tel:${p.replace(/[^+\d]/g, '')}`}>{p}</a>)}<a href={settings.instagramUrl || INSTAGRAM_URL} target="_blank" rel="noopener noreferrer">Instagram | @trasan_it_solutions</a></div></div><div>{loading && <p className="empty-state">Loading course options...</p>}{error && <CourseState error={error} reload={reload}/>}<Enquiry courses={courses} settings={settings}/></div></div></main><Footer settings={settings}/></>; }

function NotFound() { const settings = useSettings(); return <><Header/><main className="section-wrap"><span className="eyebrow">TRASAN IT SOLUTIONS</span><h1>Page not found</h1><p>The page you requested does not exist.</p><Link to="/" className="button button-primary">Back to home <ArrowRight size={16}/></Link></main><Footer settings={settings}/></>; }
function PageScrollEffects() { const location = useLocation(); useEffect(() => { if (location.hash) { requestAnimationFrame(() => document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView({ behavior: 'smooth', block: 'start' })); } else { window.scrollTo({ top: 0, behavior: 'instant' }); } }, [location.pathname, location.hash]); return null; }
function BackToTopButton() { const [visible, setVisible] = useState(false); useEffect(() => { const update = () => setVisible(window.scrollY > 400); update(); window.addEventListener('scroll', update, { passive: true }); return () => window.removeEventListener('scroll', update); }, []); return visible ? <button type="button" className="back-to-top" aria-label="Back to top" title="Back to top" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}><ArrowUp size={20}/></button> : null; }
function AuthPage({ signup = false, expectedRole = null, portal = null }) {
  const navigate = useNavigate(); const location = useLocation(); const [form, setForm] = useState({ name: '', email: '', mobile: '', password: '', confirmPassword: '' }); const [error, setError] = useState(''); const [notice, setNotice] = useState(''); const [busy, setBusy] = useState(false); const [forgot, setForgot] = useState(false); const [showPassword, setShowPassword] = useState(false);
  const update = e => setForm({ ...form, [e.target.name]: e.target.value });
  async function submit(e) { e.preventDefault(); setBusy(true); setError(''); setNotice(''); try { if (forgot) { const { data } = await api.post('/auth/forgot-password', { email: form.email }); setNotice(data.data.message); return; } if (signup) { await api.post('/auth/signup', form); navigate('/login', { state: { registered: true }, replace: true }); return; } const { data } = await api.post('/auth/login', { email: form.email, password: form.password }); if (expectedRole && data.data.role !== expectedRole) { setError(`This account is not registered for ${expectedRole.toLowerCase()} sign in.`); return; } localStorage.setItem('trasan-token', data.data.token); localStorage.setItem('trasan-name', data.data.name); localStorage.setItem('trasan-role', data.data.role); window.dispatchEvent(new Event('trasan:auth-change')); const landing = data.data.role === 'Student' ? '/candidate/dashboard' : data.data.role === 'Admin' ? '/admin/dashboard' : data.data.role === 'Trainer' ? '/trainer-dashboard/overview' : '/' + data.data.role.toLowerCase().replaceAll(' ','-') + '/dashboard'; navigate(landing, { replace: true }); } catch (err) { setError(apiErrorMessage(err, 'Could not complete this request.')); } finally { setBusy(false); } }
  const settings = useSettings();
  const portalName = portal || (signup || expectedRole === 'Student' || !expectedRole ? 'Candidate' : expectedRole);
  const candidatePortal = portalName === 'Candidate';
  return <main className={`auth-page auth-page-dark ${candidatePortal ? 'candidate-login' : 'staff-login'}`}><div className="auth-frame"><form className="auth-card auth-card-dark" onSubmit={submit}><Link to="/" className="auth-home-link">Back to home</Link><Link to="/" className="auth-logo auth-logo-dark"><img src={candidatePortal ? "/trasan-logo-light.svg" : "/trasan-logo.svg"} alt="Trasan IT Solutions"/></Link><span className="portal-badge">{portalName} Portal</span><h1>{forgot ? 'Reset your password' : signup ? 'Create your account' : 'Welcome Back'}</h1><p className="auth-subtitle">{forgot ? 'Enter your account email and we will send you a secure reset link.' : signup ? 'Join Trasan IT Solutions and start learning.' : candidatePortal ? 'Sign in to your candidate account to continue your learning journey.' : `Sign in to manage your ${portalName.toLowerCase()} workspace.`}</p>{location.state?.registered && <p className="auth-success" role="status">Registration complete. Sign in with your new account.</p>}<label>Email Address<span className="auth-input"><Mail size={17}/><input name="email" type="email" placeholder="name@example.com" value={form.email} onChange={update} autoComplete="email" required/></span></label>{signup && <><label>Full name<input name="name" value={form.name} onChange={update} autoComplete="name" required/></label><label>Mobile number<input name="mobile" value={form.mobile} onChange={update} autoComplete="tel" required/></label></>}{!forgot && <label className="auth-password-label"><span>Password</span>{!signup && <button type="button" className="auth-forgot-link" onClick={() => { setForgot(true); setError(''); setNotice(''); }}>Forgot password?</button>}<span className="auth-input"><LockKeyhole size={17}/><input name="password" type={showPassword ? "text" : "password"} placeholder="Enter your password" value={form.password} onChange={update} autoComplete={signup ? 'new-password' : 'current-password'} required minLength={signup ? 8 : undefined}/><button className="password-visibility" type="button" aria-label={showPassword ? "Hide password" : "Show password"} title={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword(value => !value)}>{showPassword ? <EyeOff size={18}/> : <Eye size={18}/>}</button></span></label>}{signup && <label>Confirm password<input name="confirmPassword" type="password" value={form.confirmPassword} onChange={update} autoComplete="new-password" required minLength={8}/></label>}{error && <p className="auth-error" role="alert">{error}</p>}{notice && <p className="auth-success" role="status">{notice}</p>}<button className="auth-submit" disabled={busy}>{busy ? 'Please wait...' : forgot ? 'SEND RESET LINK' : signup ? 'CREATE ACCOUNT' : <><LogIn size={17}/>SIGN IN</>}</button><p className="auth-links auth-links-dark">{forgot ? <button type="button" className="auth-forgot-link" onClick={() => { setForgot(false); setError(''); setNotice(''); }}>Back to sign in</button> : signup ? <>Already registered? <Link to="/login">Sign in</Link></> : candidatePortal ? <>New to Trasan? <Link to="/student/signup">Create an account</Link></> : <>Return to <Link to="/login">Candidate sign in</Link></>}</p></form>{!candidatePortal&&<aside className="auth-promo"><span className="auth-promo-label">TRASAN IT SOLUTIONS</span><h2>{settings.tagline}</h2><p>{settings.mission}</p><div className="auth-promo-points">{settings.features.slice(0,3).map((feature,i)=><span key={feature}><i>{String(i+1).padStart(2,'0')}</i>{feature}</span>)}</div><div className="auth-promo-foot"><img src="/trasan-logo.svg" alt=""/><span>{settings.secondaryTagline}</span></div></aside>}</div></main>;
}
function ResetPasswordPage() {
  const location = useLocation(); const [password, setPassword] = useState(''); const [confirmPassword, setConfirmPassword] = useState(''); const [error, setError] = useState(''); const [busy, setBusy] = useState(false); const [done, setDone] = useState(false);
  async function submit(e) { e.preventDefault(); setError(''); if (password !== confirmPassword) return setError('Passwords do not match.'); const token = new URLSearchParams(location.search).get('token'); if (!token) return setError('This password reset link is missing or invalid.'); setBusy(true); try { await api.post('/auth/reset-password', { token, password }); setDone(true); } catch (err) { setError(err.response?.data?.error?.message || 'Could not reset your password. Request a new link and try again.'); } finally { setBusy(false); } }
  return <main className="auth-page auth-page-dark"><form className="auth-card auth-card-dark" onSubmit={submit}><Link to="/" className="auth-home-link">â† Back to home</Link><Link to="/" className="auth-logo auth-logo-dark"><img src="/trasan-logo.svg" alt="Trasan IT Solutions"/></Link><h1>Choose a new password</h1><p className="auth-subtitle">Set a new password for your Trasan account.</p>{done ? <><p className="auth-success" role="status">Password updated. You can now sign in.</p><Link className="auth-submit auth-submit-link" to="/login">BACK TO SIGN IN</Link></> : <><label>New password<input type="password" autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)} minLength={8} required/></label><label>Confirm password<input type="password" autoComplete="new-password" value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)} minLength={8} required/></label>{error && <p className="auth-error" role="alert">{error}</p>}<button className="auth-submit" disabled={busy}>{busy ? 'Please waitâ€¦' : 'UPDATE PASSWORD'}</button></>}<p className="auth-links auth-links-dark"><Link to="/login">Back to sign in</Link></p></form></main>;
}
function Dashboard({ role }) {
  const token=localStorage.getItem('trasan-token'); const [data,setData]=useState(null); const [error,setError]=useState(false); const [mobileNav,setMobileNav]=useState(false); const navigate=useNavigate(); const rolePath=role==='Student'?'candidate':role.toLowerCase().replaceAll(' ','-'); const displayRole=role==='Student'?'Candidate':role;
  useEffect(()=>{if(!token)return;api.get('/dashboard',{headers:{Authorization:`Bearer ${token}`}}).then(({data:response})=>{if(response.data.role!==role){navigate(`/${response.data.role.toLowerCase().replaceAll(' ','-')}/dashboard`,{replace:true});return;}setData(response.data);}).catch(()=>setError(true));},[token,role,navigate]);
  if(!token)return <Navigate to="/login" replace/>;
  const signOut=()=>{localStorage.removeItem('trasan-token');localStorage.removeItem('trasan-name');localStorage.removeItem('trasan-role');window.dispatchEvent(new Event('trasan:auth-change'));navigate('/',{replace:true});};
  const labels={students:'Students',courses:'Active courses',batches:'Batches',leads:'Leads',totalLeads:'Assigned leads',newLeads:'New enquiries',pendingFollowUps:'Pending follow-ups',admissions:'Admissions',collectedAmount:'Payments collected',recordedPayments:'Recorded payments',pendingInstallments:'Pending installments',overdueInstallments:'Overdue installments',openJobs:'Open jobs',applications:'Applications',placedStudents:'Successful placements',pendingPlacements:'In progress',enrolledBatches:'My batches',accountStatus:'Account status'};
  const metrics=Object.entries(data?.metrics||(role==='Student'&&data?.student?{enrolledBatches:data.student.batches.length,accountStatus:data.student.status}:{}));const chartData=metrics.filter(([,value])=>typeof value==='number').map(([key,value])=>({label:labels[key]||key,value:Number(value)||0}));const batchRole=role==='Trainer'||role==='Student';const batches=role==='Trainer'?(data?.batches||[]):(data?.student?.batches||[]);const name=localStorage.getItem('trasan-name')||role;const RoleIcon=role==='Accounts Staff'?WalletCards:role==='Placement Officer'?BriefcaseBusiness:role==='Trainer'?BookOpen:role==='Student'?GraduationCap:role==='Counselor'?Users:LayoutDashboard;
  return <main className={`saas-dashboard ${role==='Student'?'candidate-portal':'staff-portal'}`}><aside className={`dash-sidebar ${mobileNav?'shown':''}`}><Link to="/" className="dash-logo"><img src="/trasan-logo.svg" alt="Trasan IT Solutions"/></Link><div className="dash-workspace"><span className="workspace-icon"><RoleIcon size={17}/></span><span><b>{displayRole}</b><small>Workspace</small></span><ChevronDown size={15}/></div><span className="dash-nav-label">WORKSPACE</span><Link to={`/${rolePath}/dashboard`} className="dash-nav-item active"><LayoutDashboard size={18}/>Overview</Link>{role==='Student'&&<Link to="#my-courses" className="dash-nav-item"><BookOpen size={18}/>My courses</Link>}<span className="dash-nav-hint">{role==='Admin'?'People / Learning / Finance':role==='Counselor'?'Admissions / Follow-ups':role==='Accounts Staff'?'Collections / Installments':role==='Placement Officer'?'Jobs / Applications':role==='Trainer'?'Assigned batches':'My learning'}</span><span className="dash-nav-label dash-lower">QUICK ACCESS</span><Link to="/" className="dash-nav-item"><ArrowUpRight size={18}/>Public website</Link><a href="mailto:support@trasan.in" className="dash-nav-item"><CircleHelp size={18}/>Help & support</a><div className="sidebar-profile"><span className="profile-avatar">{name.slice(0,1).toUpperCase()}</span><span><b>{name}</b><small>{displayRole}</small></span><button className="dash-signout" onClick={signOut} aria-label="Sign out"><LogOut size={17}/></button></div></aside><section className="dash-main"><header className="dash-header"><button className="dash-menu-toggle" onClick={()=>setMobileNav(!mobileNav)} aria-label="Toggle sidebar"><Menu/></button><div className="dash-crumb"><span>Workspace</span><b>/</b>Overview</div><div className="dash-header-actions"><span className="header-user"><b>{name}</b><small>{displayRole}</small></span><span className="profile-avatar">{name.slice(0,1).toUpperCase()}</span><button className="dash-signout header-out" onClick={signOut}><LogOut size={16}/> Sign out</button></div></header><div className="dash-content"><div className="dash-title-row"><div><span className="eyebrow">{displayRole.toUpperCase()} WORKSPACE</span><h1>Good to see you, {name.split(' ')[0]}.</h1><p>Your {displayRole.toLowerCase()} overview from the latest records.</p></div><span className="date-chip">{new Intl.DateTimeFormat('en-IN',{weekday:'short',day:'2-digit',month:'short',year:'numeric'}).format(new Date())}</span></div>{error?<div className="dash-alert" role="alert"><ShieldCheck/>Dashboard data could not load. Your session may have expired.<button onClick={()=>window.location.reload()}>Retry</button></div>:!data?<div className="dash-loading">{[1,2,3,4].map(x=><span key={x}/>)}</div>:<><div className="dash-metric-grid">{metrics.map(([key,value],i)=><article className="dash-metric" key={key}><div className="metric-top"><span>{labels[key]||key}</span><i className={`metric-icon metric-${i%4}`}><TrendingUp size={17}/></i></div><strong>{key==='collectedAmount'?`INR ${Number(value).toLocaleString('en-IN')}`:typeof value==='number'?Number(value).toLocaleString('en-IN'):value}</strong><small><span className="metric-live"/>Live database total</small></article>)}</div><div className="dash-panels"><article className="dash-panel chart-panel"><div className="panel-heading"><div><h2>Workspace overview</h2><p>Current records available to your role</p></div><span className="chart-tag">DATABASE</span></div>{chartData.length?<div className="metric-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={chartData} layout="vertical" margin={{top:4,right:20,bottom:2,left:10}}><CartesianGrid stroke="#edf1f7" horizontal={false}/><XAxis type="number" axisLine={false} tickLine={false} tick={{fill:'#8995aa',fontSize:10}}/><YAxis type="category" dataKey="label" width={125} axisLine={false} tickLine={false} tick={{fill:'#5d6c86',fontSize:10}}/><Tooltip cursor={{fill:'#f3f7fd'}} contentStyle={{border:'1px solid #e6ebf3',borderRadius:10,fontSize:11}}/><Bar dataKey="value" fill="#1761d2" radius={[0,6,6,0]} barSize={18}/></BarChart></ResponsiveContainer></div>:<p className="dash-empty">Overview metrics are not available.</p>}</article><article id={role==='Student'?'my-courses':undefined} className="dash-panel attention-panel"><div className="panel-heading"><div><h2>{batchRole?(role==='Trainer'?'Assigned batches':'My courses'):'At a glance'}</h2><p>{batchRole?'Your current learning activity':'Live counts from your workspace'}</p></div><span className="attention-mark"><RoleIcon size={18}/></span></div>{batchRole?(batches.length?<div className="batch-list">{batches.map(b=><div className="batch-row" key={b.id}><span className="batch-symbol"><BookOpen size={17}/></span><span className="batch-copy"><b>{b.name}</b><small>{b.course}</small></span>{role==='Trainer'&&<span className="student-count">{b.students} learners</span>}</div>)}</div>:<><p className="dash-empty">{role==='Trainer'?'No batches are assigned to your trainer account yet.':data.student?'No batches are assigned to your student account yet.':'Student profile is not linked to this account.'}</p>{role==='Student'&&<Link className="student-browse-link" to="/courses">Browse available courses <ArrowRight size={15}/></Link>}</>):<div className="quick-stats">{metrics.map(([key,value])=><div key={key}><span>{labels[key]||key}</span><b>{key==='collectedAmount'?`INR ${Number(value).toLocaleString('en-IN')}`:typeof value==='number'?Number(value).toLocaleString('en-IN'):value}</b></div>)}</div>}</article></div><div className="data-source-note"><ShieldCheck size={15}/> All figures are loaded from your PostgreSQL-backed records.</div></>}</div></section></main>;
}
export default function App() {
  const roles = ['Admin', 'Counselor', 'Accounts Staff', 'Trainer', 'Placement Officer', 'Student'];
  return <><PageScrollEffects/><BackToTopButton/><Routes>
    <Route path="/" element={<Home/>}/>
    <Route path="/courses" element={<CoursesPage/>}/>
    <Route path="/courses/:slug" element={<CourseDetailPage/>}/>
    <Route path="/about" element={<AboutPage/>}/>
    <Route path="/services" element={<ServicesPage/>}/>
    <Route path="/placements" element={<PlacementsPage/>}/>
    <Route path="/contact" element={<ContactPage/>}/>
    <Route path="/login" element={<AuthPage expectedRole="Student" portal="Candidate"/>}/>
    <Route path="/candidate/login" element={<AuthPage expectedRole="Student" portal="Candidate"/>}/>
    <Route path="/candidate/dashboard" element={<Dashboard role="Student"/>}/>
    <Route path="/reset-password" element={<ResetPasswordPage/>}/>
    <Route path="/admin/trainers" element={<AdminTrainersPage/>}/>
    <Route path="/trainer-dashboard" element={<TrainerPortal/>}/>
    <Route path="/trainer-dashboard/*" element={<TrainerPortal/>}/>
    {roles.map(role => { const path = role.toLowerCase().replaceAll(' ', '-'); return <React.Fragment key={role}><Route path={`/${path}/login`} element={<AuthPage expectedRole={role} portal={role === 'Student' ? 'Candidate' : role}/>}/><Route path={`/${path}/dashboard`} element={role === 'Admin' ? <AdminDashboardPage/> : role === 'Trainer' ? <TrainerPortal/> : <Dashboard role={role}/>}/></React.Fragment>; })}
    <Route path="/student/signup" element={<AuthPage signup portal="Candidate"/>}/>
    <Route path="*" element={<NotFound/>}/>
  </Routes></>;
}




