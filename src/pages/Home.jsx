import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, BarChart3, Check, Flame, LogOut, Play, Sparkles } from 'lucide-react';
import { api } from '../lib/api.js';
import { getActiveStudent, clearActiveStudent } from '../lib/studentSession.js';
import { computeDailyStreak } from '../lib/streak.js';
import { AccessibilityMenu } from '../components/AccessibilityMenu.jsx';
import { AppHeader, HeaderButton } from '../components/AppHeader.jsx';
import { ENABLED_OPERATION_KEYS } from '../features/practice/operations.js';
import { avatarEmoji, avatarTile, strandVisual } from '../lib/strandVisuals.js';

export default function Home() {
  const student = getActiveStudent();
  const navigate = useNavigate();
  const [checkingPlacement, setCheckingPlacement] = useState(true);
  const [dailyStreak, setDailyStreak] = useState(0);
  const [strands, setStrands] = useState([]);
  const [selectedStrandId, setSelectedStrandId] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!student) {
      navigate('/profiles');
      return;
    }
    checkPlacement();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function checkPlacement() {
    try {
      const [state, curriculum] = await Promise.all([
        api.get(`/students/${student.id}/state`),
        api.get('/curriculum'),
      ]);
      if (!state.masteryCount) {
        navigate('/placement');
        return;
      }
      setDailyStreak(computeDailyStreak((state.sessions ?? []).map((r) => r.started_at)));

      // Only list a topic if it actually has a skill in ENABLED_OPERATION_KEYS.
      const enabledStrandIds = new Set(
        (curriculum.skills ?? [])
          .filter((s) => ENABLED_OPERATION_KEYS.has(s.generator_key))
          .map((s) => s.strand_id),
      );
      setStrands((curriculum.strands ?? []).filter((strand) => enabledStrandIds.has(strand.id)));
    } catch (err) {
      if (err.status === 401) navigate('/', { replace: true });
      else setError(err.message);
    } finally {
      setCheckingPlacement(false);
    }
  }

  function startPractice() {
    navigate('/practice', { state: { strandId: selectedStrandId || null } });
  }

  function signOut() {
    clearActiveStudent();
    navigate('/profiles');
  }

  if (!student || checkingPlacement) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-4 text-slate-500">
        Getting your practice space ready…
      </main>
    );
  }

  return (
    <div className="page-wrap flex min-h-screen flex-col">
      <AppHeader maxWidth="max-w-4xl">
        <AccessibilityMenu />
        <HeaderButton onClick={signOut}>
          <LogOut className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">Switch profile</span>
        </HeaderButton>
      </AppHeader>

      <main className="relative mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6 sm:py-12">
        <div className="page-blob -right-20 top-0 h-72 w-72 bg-brand-200/50" aria-hidden="true" />
        <div className="page-blob -left-24 bottom-0 h-72 w-72 bg-amber-200/40" aria-hidden="true" />

        {/* Greeting */}
        <section className="card relative flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div className="flex items-center gap-4">
            <span className={`grid h-20 w-20 shrink-0 place-items-center rounded-3xl text-4xl ${avatarTile(student.avatar)}`}>
              <span aria-hidden="true">{avatarEmoji(student.avatar)}</span>
            </span>
            <div>
              <p className="text-sm font-bold uppercase tracking-wide text-brand-500">Ready to practise?</p>
              <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900">Hi, {student.displayName}! 👋</h1>
              <p className="mt-1 text-sm text-slate-500">Grade {student.grade} · A few minutes a day makes a big difference.</p>
            </div>
          </div>
          {dailyStreak > 0 && (
            <div className="inline-flex items-center gap-2 self-start rounded-2xl bg-amber-50 px-4 py-3 text-amber-700 ring-1 ring-amber-200/70 sm:self-center">
              <Flame className="h-5 w-5" aria-hidden="true" />
              <span className="font-extrabold">
                {dailyStreak} day{dailyStreak === 1 ? '' : 's'} in a row!
              </span>
            </div>
          )}
        </section>

        {error && (
          <p role="alert" className="rounded-2xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">
            {error}
          </p>
        )}

        {/* Topic picker */}
        <section className="card relative p-6 sm:p-8">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="text-xl font-extrabold tracking-tight text-slate-900">What shall we practise?</h2>
              <p className="mt-1 text-sm text-slate-500">
                Pick a topic, or let MathPal choose the best next skill for you.
              </p>
            </div>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Practice topic">
            <button
              type="button"
              role="radio"
              aria-checked={selectedStrandId === ''}
              onClick={() => setSelectedStrandId('')}
              className={`flex items-center gap-3 rounded-2xl border p-4 text-left transition ${
                selectedStrandId === ''
                  ? 'border-brand-500 bg-brand-50 ring-2 ring-brand-200'
                  : 'border-slate-200 bg-white hover:border-brand-200 hover:bg-slate-50'
              }`}
            >
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-brand-100 text-brand-700">
                <Sparkles className="h-6 w-6" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-extrabold text-slate-900">Surprise me</span>
                <span className="block text-xs text-slate-500">Smart daily mix chosen for you</span>
              </span>
              {selectedStrandId === '' && <Check className="h-5 w-5 shrink-0 text-brand-600" aria-hidden="true" />}
            </button>

            {strands.map((strand) => {
              const visual = strandVisual(strand.name);
              const active = selectedStrandId === strand.id;
              return (
                <button
                  key={strand.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setSelectedStrandId(strand.id)}
                  className={`flex items-center gap-3 rounded-2xl border p-4 text-left transition ${
                    active
                      ? 'border-brand-500 bg-brand-50 ring-2 ring-brand-200'
                      : 'border-slate-200 bg-white hover:border-brand-200 hover:bg-slate-50'
                  }`}
                >
                  <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl text-2xl ${visual.tile}`}>
                    <span aria-hidden="true">{visual.emoji}</span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-extrabold text-slate-900">{strand.name}</span>
                    <span className="block text-xs text-slate-500">Practise skills in this topic</span>
                  </span>
                  {active && <Check className="h-5 w-5 shrink-0 text-brand-600" aria-hidden="true" />}
                </button>
              );
            })}
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
            <button type="button" onClick={startPractice} className="btn-primary px-8 py-4 text-lg shadow-soft">
              <Play className="h-5 w-5 fill-current" aria-hidden="true" /> Start practice
            </button>
            <button type="button" onClick={() => navigate('/progress')} className="btn-secondary px-6 py-4">
              <BarChart3 className="h-5 w-5" aria-hidden="true" /> See my progress
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}
