import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  Eye,
  EyeOff,
  GraduationCap,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  UserRound,
} from 'lucide-react';
import { api } from '../lib/api.js';
import { Brand } from '../components/Brand.jsx';
import { AccessibilityMenu } from '../components/AccessibilityMenu.jsx';

const FLOATERS = [
  { symbol: '+', className: 'left-[6%] top-[12%] text-6xl opacity-20' },
  { symbol: '÷', className: 'right-[10%] top-[20%] text-7xl opacity-15' },
  { symbol: '×', className: 'left-[14%] bottom-[16%] text-7xl opacity-15' },
  { symbol: '−', className: 'right-[18%] bottom-[10%] text-6xl opacity-20' },
  { symbol: 'π', className: 'left-[46%] top-[6%] text-4xl opacity-10' },
  { symbol: '√', className: 'right-[38%] bottom-[30%] text-5xl opacity-10' },
];

const FEATURES = [
  { icon: Sparkles, title: 'Adaptive practice', text: 'Questions adjust to every child, from addition to fractions.' },
  { icon: BarChart3, title: 'Clear progress', text: 'See mastery by topic, streaks, badges and friendly coach notes.' },
  { icon: ShieldCheck, title: 'Safe by design', text: 'PIN-protected learner profiles and private parent accounts.' },
];

export default function Login() {
  const navigate = useNavigate();
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [role, setRole] = useState('parent');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    api
      .get('/auth/me')
      .then(() => {
        if (active) navigate('/profiles', { replace: true });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [navigate]);

  function switchMode(nextMode) {
    setMode(nextMode);
    setError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await api.post('/auth/login', { email, password });
      } else {
        await api.post('/auth/signup', { email, password, role, displayName });
      }
      navigate('/profiles', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid min-h-screen bg-slate-50 lg:grid-cols-[1.05fr_1fr]">
      {/* Hero panel */}
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-brand-700 via-brand-600 to-indigo-800 p-12 text-white lg:flex">
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-fuchsia-400/20 blur-3xl" />
        {FLOATERS.map((f) => (
          <span
            key={f.symbol}
            aria-hidden="true"
            className={`pointer-events-none absolute select-none font-extrabold text-white ${f.className}`}
          >
            {f.symbol}
          </span>
        ))}

        <div className="relative">
          <Brand size="sm" tone="light" />
        </div>

        <div className="relative max-w-lg">
          <span className="chip bg-white/15 text-white ring-1 ring-white/20">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> Grades 1–6 maths trainer
          </span>
          <h1 className="mt-5 text-4xl font-extrabold leading-tight tracking-tight xl:text-5xl">
            Maths practice that adapts to every child.
          </h1>
          <p className="mt-4 text-lg leading-relaxed text-brand-100">
            Short, confidence-building sessions with instant feedback, smart revision and clear insights for parents
            and teachers.
          </p>

          <ul className="mt-10 space-y-5">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex items-start gap-4">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-white/15 ring-1 ring-white/20">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span>
                  <span className="block font-bold">{title}</span>
                  <span className="block text-sm text-brand-100">{text}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-sm text-brand-200">Built for curious minds · Works great on tablets and phones</p>
      </aside>

      {/* Auth panel */}
      <main className="relative flex flex-col items-center justify-center px-4 py-10 sm:px-8">
        <div className="page-blob -right-16 top-10 h-64 w-64 bg-brand-200/50" aria-hidden="true" />
        <div className="page-blob -left-10 bottom-10 h-56 w-56 bg-amber-200/40" aria-hidden="true" />

        <div className="relative w-full max-w-md">
          <div className="mb-8 flex items-center justify-between lg:hidden">
            <Brand />
            <AccessibilityMenu />
          </div>
          <div className="mb-6 hidden justify-end lg:flex">
            <AccessibilityMenu />
          </div>

          <div className="card p-6 sm:p-8">
            <div className="mb-6 inline-flex rounded-2xl bg-slate-100 p-1" role="tablist" aria-label="Account access">
              {[
                ['login', 'Log in'],
                ['signup', 'Sign up'],
              ].map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  role="tab"
                  aria-selected={mode === value}
                  onClick={() => switchMode(value)}
                  className={`rounded-xl px-5 py-2 text-sm font-bold transition ${
                    mode === value ? 'bg-white text-brand-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">
              {mode === 'login' ? 'Welcome back!' : 'Create your account'}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {mode === 'login'
                ? 'Log in to manage learners and see their progress.'
                : 'For parents and teachers. You can add children right after.'}
            </p>

            <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4">
              {mode === 'signup' && (
                <>
                  <label className="block text-sm font-semibold text-slate-600">
                    Your name
                    <div className="relative mt-1.5">
                      <UserRound
                        className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                        aria-hidden="true"
                      />
                      <input
                        type="text"
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        placeholder="e.g. Alex"
                        maxLength={80}
                        className="field pl-10"
                      />
                    </div>
                  </label>

                  <fieldset>
                    <legend className="text-sm font-semibold text-slate-600">I am a</legend>
                    <div className="mt-1.5 grid grid-cols-2 gap-2">
                      {[
                        ['parent', 'Parent', UserRound],
                        ['teacher', 'Teacher', GraduationCap],
                      ].map(([value, label, Icon]) => (
                        <button
                          key={value}
                          type="button"
                          onClick={() => setRole(value)}
                          aria-pressed={role === value}
                          className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-bold transition ${
                            role === value
                              ? 'border-brand-500 bg-brand-50 text-brand-700 ring-2 ring-brand-200'
                              : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                          }`}
                        >
                          <Icon className="h-4 w-4" aria-hidden="true" /> {label}
                        </button>
                      ))}
                    </div>
                  </fieldset>
                </>
              )}

              <label className="block text-sm font-semibold text-slate-600">
                Email
                <div className="relative mt-1.5">
                  <Mail
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="field pl-10"
                  />
                </div>
              </label>

              <label className="block text-sm font-semibold text-slate-600">
                Password
                <div className="relative mt-1.5">
                  <Lock
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === 'signup' ? 'At least 6 characters' : 'Your password'}
                    className="field px-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </label>

              {error && (
                <p
                  role="alert"
                  className="flex items-start gap-2 rounded-xl bg-rose-50 px-3.5 py-2.5 text-sm font-semibold text-rose-700 ring-1 ring-rose-100"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  {error}
                </p>
              )}

              <button type="submit" disabled={submitting} className="btn-primary mt-1 w-full">
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                )}
                {mode === 'login' ? 'Log in' : 'Create account'}
              </button>
            </form>

            <p className="mt-5 text-center text-sm text-slate-500">
              {mode === 'login' ? 'New to MathPal? ' : 'Already have an account? '}
              <button
                type="button"
                onClick={() => switchMode(mode === 'login' ? 'signup' : 'login')}
                className="font-bold text-brand-600 underline-offset-2 hover:underline"
              >
                {mode === 'login' ? 'Create an account' : 'Log in instead'}
              </button>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
