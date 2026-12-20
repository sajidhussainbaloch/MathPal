import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Clock,
  Layers,
  Loader2,
  LogOut,
  Plus,
  Settings2,
  Sparkles,
  Trophy,
  UserRound,
} from 'lucide-react';
import { api } from '../lib/api.js';
import { masteryToColorClass } from '../lib/masteryColor.js';
import { buildStrandAverages } from '../lib/dashboardStats.js';
import { BADGES } from '../lib/achievements.js';
import { withSettingsDefaults } from '../lib/studentSettings.js';
import { AccessibilityMenu } from '../components/AccessibilityMenu.jsx';
import { AppHeader, HeaderButton } from '../components/AppHeader.jsx';
import { avatarEmoji, avatarTile } from '../lib/strandVisuals.js';

function formatMinutes(totalTimeMs) {
  return Math.round((totalTimeMs ?? 0) / 60000);
}

export default function Dashboard() {
  const navigate = useNavigate();
  const [role, setRole] = useState(null);
  const [students, setStudents] = useState([]);
  const [statsByStudent, setStatsByStudent] = useState({});
  const [strandAverages, setStrandAverages] = useState({});
  const [latestReportByStudent, setLatestReportByStudent] = useState({});
  const [badgesByStudent, setBadgesByStudent] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [savingSettings, setSavingSettings] = useState(null); // studentId while a save is in flight

  useEffect(() => {
    loadDashboard();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function loadDashboard() {
    try {
      const data = await api.get('/dashboard');
      setRole(data.role ?? 'parent');
      setStudents(data.students ?? []);
      setStatsByStudent(data.statsByStudent ?? {});
      setStrandAverages(buildStrandAverages(data.masteryRows ?? []));
      setLatestReportByStudent(data.latestReports ?? {});
      setBadgesByStudent(data.badgesByStudent ?? {});
    } catch (err) {
      if (err.status === 401) {
        navigate('/', { replace: true });
        return;
      }
      setError(err.message || 'Could not load the dashboard.');
    } finally {
      setLoading(false);
    }
  }

  async function updateSettings(studentId, nextSettings) {
    setSavingSettings(studentId);
    setError('');
    try {
      const { student } = await api.patch(`/students/${studentId}`, { settings: nextSettings });
      setStudents((prev) => prev.map((s) => (s.id === studentId ? { ...s, settings: student.settings } : s)));
    } catch (err) {
      setError(err.message || 'Could not save settings.');
    } finally {
      setSavingSettings(null);
    }
  }

  async function signOut() {
    try {
      await api.post('/auth/logout');
    } catch {
      // Ignore network errors while signing out.
    }
    navigate('/');
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center gap-2 bg-slate-50 p-4 text-slate-500">
        <Loader2 className="h-5 w-5 animate-spin text-brand-500" aria-hidden="true" /> Loading dashboard…
      </main>
    );
  }

  return (
    <div className="page-wrap min-h-screen">
      <AppHeader maxWidth="max-w-4xl">
        <HeaderButton onClick={() => navigate('/profiles')}>
          <UserRound className="h-4 w-4" aria-hidden="true" /> Profiles
        </HeaderButton>
        <AccessibilityMenu />
        <HeaderButton onClick={signOut}>
          <LogOut className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">Sign out</span>
        </HeaderButton>
      </AppHeader>

      <main className="relative mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-8 sm:px-6">
        <div className="page-blob -right-24 top-0 h-72 w-72 bg-brand-200/50" aria-hidden="true" />
        <div className="page-blob -left-24 bottom-20 h-72 w-72 bg-amber-200/40" aria-hidden="true" />

        <div className="relative flex flex-wrap items-end justify-between gap-3">
          <div>
            <span className="chip bg-brand-50 text-brand-700">
              {role === 'teacher' ? 'Teacher dashboard' : 'Parent dashboard'}
            </span>
            <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">
              {role === 'teacher' ? 'Your class' : 'Your children'}
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Mastery, practice time, badges and coach reports at a glance.
            </p>
          </div>
          <button type="button" onClick={() => navigate('/profiles')} className="btn-secondary px-4 py-2.5 text-sm">
            <Plus className="h-4 w-4" aria-hidden="true" /> Add a learner
          </button>
        </div>

        {error && (
          <p role="alert" className="relative rounded-2xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">
            {error}
          </p>
        )}

        {students.length === 0 && !error && (
          <div className="card relative flex flex-col items-center gap-3 p-10 text-center">
            <span className="grid h-14 w-14 place-items-center rounded-2xl bg-brand-50 text-brand-600">
              <UserRound className="h-7 w-7" aria-hidden="true" />
            </span>
            <p className="font-extrabold text-slate-800">No learners yet</p>
            <p className="max-w-sm text-sm text-slate-500">
              Add a child from the profile picker to start tracking progress and reports.
            </p>
            <button type="button" onClick={() => navigate('/profiles')} className="btn-primary mt-1">
              <Plus className="h-4 w-4" aria-hidden="true" /> Go to profiles
            </button>
          </div>
        )}

        {students.map((student) => {
          const stats = statsByStudent[student.id];
          const strands = strandAverages[student.id] ?? {};
          const report = latestReportByStudent[student.id];
          const badges = badgesByStudent[student.id] ?? [];
          const settings = withSettingsDefaults(student.settings);

          return (
            <section key={student.id} className="card relative flex flex-col gap-5 p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span
                    className={`grid h-14 w-14 place-items-center rounded-2xl text-2xl ${avatarTile(student.avatar)}`}
                  >
                    <span aria-hidden="true">{avatarEmoji(student.avatar)}</span>
                  </span>
                  <div>
                    <h2 className="text-xl font-extrabold text-slate-900">{student.display_name}</h2>
                    <span className="chip mt-1 bg-slate-100 text-slate-500">Grade {student.grade}</span>
                  </div>
                </div>
                <div className="flex gap-2">
                  <div className="flex items-center gap-2 rounded-2xl bg-slate-50 px-3.5 py-2.5 ring-1 ring-slate-200/70">
                    <Clock className="h-4 w-4 text-brand-500" aria-hidden="true" />
                    <div>
                      <p className="text-sm font-extrabold leading-none text-slate-900">
                        {formatMinutes(stats?.total_time_ms)} min
                      </p>
                      <p className="mt-0.5 text-[11px] font-semibold uppercase tracking-wide text-slate-400">Practised</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 rounded-2xl bg-slate-50 px-3.5 py-2.5 ring-1 ring-slate-200/70">
                    <Layers className="h-4 w-4 text-brand-500" aria-hidden="true" />
                    <div>
                      <p className="text-sm font-extrabold leading-none text-slate-900">
                        {stats?.sessions_with_attempts ?? 0}
                      </p>
                      <p className="mt-0.5 text-[11px] font-semibold uppercase tracking-wide text-slate-400">Sessions</p>
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-400">Mastery by topic</h3>
                {Object.keys(strands).length === 0 ? (
                  <p className="text-sm text-slate-400">No practice data yet.</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {Object.entries(strands)
                      .sort((a, b) => b[1] - a[1])
                      .map(([strandName, avg]) => (
                        <div
                          key={strandName}
                          className={`flex items-center gap-2 rounded-xl px-3 py-2 text-white shadow-sm ${masteryToColorClass(avg)}`}
                          title={`${strandName}: ${avg}% average mastery`}
                        >
                          <span className="text-xs font-bold">{strandName}</span>
                          <span className="rounded-md bg-black/10 px-1.5 py-0.5 text-xs font-extrabold">{avg}%</span>
                        </div>
                      ))}
                  </div>
                )}
              </div>

              {badges.length > 0 && (
                <div>
                  <h3 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-400">
                    <Trophy className="h-3.5 w-3.5" aria-hidden="true" /> Badges earned
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {badges.map((key) => {
                      const badge = BADGES[key];
                      if (!badge) return null;
                      return (
                        <span
                          key={key}
                          title={badge.description}
                          className="chip bg-amber-50 text-amber-800 ring-1 ring-amber-200/70"
                        >
                          <span aria-hidden="true">{badge.emoji}</span> {badge.label}
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}

              {report?.parent_report && (
                <div className="flex items-start gap-3 rounded-2xl bg-gradient-to-br from-brand-50 to-indigo-50 p-4 ring-1 ring-brand-100">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white text-brand-600 shadow-sm">
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wide text-brand-500">Latest coach report</h3>
                    <p className="mt-1 text-sm leading-relaxed text-slate-700">{report.parent_report}</p>
                  </div>
                </div>
              )}

              <details className="group rounded-2xl bg-slate-50 px-4 py-3 ring-1 ring-slate-200/70">
                <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-extrabold text-slate-700">
                  <Settings2 className="h-4 w-4 text-brand-500" aria-hidden="true" /> Practice settings
                  <span className="ml-auto text-xs font-semibold text-slate-400 group-open:hidden">Show</span>
                </summary>
                <div className="mt-4 flex flex-col gap-4 border-t border-slate-200 pt-4 sm:flex-row sm:flex-wrap sm:items-end">
                  <label className="flex flex-col gap-1.5 text-sm font-semibold text-slate-600">
                    Difficulty ceiling (max grade)
                    <select
                      value={settings.difficultyCeiling}
                      disabled={savingSettings === student.id}
                      onChange={(e) =>
                        updateSettings(student.id, { ...settings, difficultyCeiling: Number(e.target.value) })
                      }
                      className="field py-2.5"
                    >
                      {[1, 2, 3, 4, 5, 6].map((g) => (
                        <option key={g} value={g}>
                          Grade {g}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="flex flex-col gap-1.5 text-sm font-semibold text-slate-600">
                    Session length (questions)
                    <input
                      type="number"
                      min={5}
                      max={50}
                      value={settings.sessionLength}
                      disabled={savingSettings === student.id}
                      onChange={(e) =>
                        updateSettings(student.id, { ...settings, sessionLength: Number(e.target.value) })
                      }
                      className="field w-28 py-2.5"
                    />
                  </label>
                  <label className="flex cursor-pointer items-center gap-2.5 rounded-xl bg-white px-3.5 py-3 text-sm font-semibold text-slate-600 ring-1 ring-slate-200">
                    <input
                      type="checkbox"
                      checked={settings.soundOn}
                      disabled={savingSettings === student.id}
                      onChange={(e) => updateSettings(student.id, { ...settings, soundOn: e.target.checked })}
                      className="h-4 w-4 accent-brand-600"
                    />
                    Sound on
                  </label>
                  {savingSettings === student.id && (
                    <span className="flex items-center gap-1.5 text-sm text-slate-400">
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Saving…
                    </span>
                  )}
                </div>
              </details>
            </section>
          );
        })}
      </main>
    </div>
  );
}
