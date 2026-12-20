import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  LayoutDashboard,
  Loader2,
  LogOut,
  Plus,
  X,
} from 'lucide-react';
import { api } from '../lib/api.js';
import { setActiveStudent } from '../lib/studentSession.js';
import { AccessibilityMenu } from '../components/AccessibilityMenu.jsx';
import { AppHeader, HeaderButton } from '../components/AppHeader.jsx';
import { AVATAR_OPTIONS, avatarEmoji, avatarTile } from '../lib/strandVisuals.js';

const EMPTY_CHILD = { displayName: '', grade: 2, avatar: 'fox', pin: '' };

export default function ProfilePicker() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newChild, setNewChild] = useState(EMPTY_CHILD);
  const [addError, setAddError] = useState('');
  const [creating, setCreating] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    loadStudents();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function loadStudents() {
    try {
      const { students: rows } = await api.get('/students');
      setStudents(rows ?? []);
    } catch (err) {
      if (err.status === 401) navigate('/', { replace: true });
      else setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function pickStudent(student) {
    setSelected(student);
    setPin('');
    setError('');
  }

  async function handlePinSubmit(event) {
    event.preventDefault();
    setError('');
    if (pin.length !== 4) {
      setError('Enter your 4-digit PIN.');
      return;
    }
    setVerifying(true);
    try {
      const data = await api.post('/students/login', { studentId: selected.id, pin });
      setActiveStudent({ id: data.id, displayName: data.displayName, avatar: data.avatar, grade: data.grade });
      navigate('/home');
    } catch (err) {
      setError(err.message);
    } finally {
      setVerifying(false);
    }
  }

  function openAddForm() {
    setNewChild(EMPTY_CHILD);
    setAddError('');
    setShowAddForm(true);
  }

  async function handleAddChild(event) {
    event.preventDefault();
    setAddError('');
    if (!/^[0-9]{4}$/.test(newChild.pin)) {
      setAddError('PIN must be exactly 4 digits.');
      return;
    }
    setCreating(true);
    try {
      await api.post('/students', newChild);
      setShowAddForm(false);
      setNewChild(EMPTY_CHILD);
      await loadStudents();
    } catch (err) {
      setAddError(err.message);
    } finally {
      setCreating(false);
    }
  }

  async function signOut() {
    try {
      await api.post('/auth/logout');
    } catch {
      // Even if the request fails, send the user back to the login screen.
    }
    navigate('/');
  }

  if (selected) {
    return (
      <div className="page-wrap flex min-h-screen flex-col">
        <AppHeader maxWidth="max-w-3xl">
          <AccessibilityMenu />
        </AppHeader>
        <main className="relative flex flex-1 items-center justify-center px-4 py-10">
          <div className="page-blob left-1/2 top-10 h-72 w-72 -translate-x-1/2 bg-brand-200/50" aria-hidden="true" />
          <div className="card relative w-full max-w-sm p-8 text-center">
            <div
              className={`mx-auto grid h-24 w-24 place-items-center rounded-3xl text-5xl ${avatarTile(selected.avatar)}`}
            >
              <span aria-hidden="true">{avatarEmoji(selected.avatar)}</span>
            </div>
            <h2 className="mt-4 text-2xl font-extrabold tracking-tight text-slate-900">Hi, {selected.display_name}!</h2>
            <p className="mt-1 text-sm text-slate-500">Enter your 4-digit PIN to start practising.</p>

            <form onSubmit={handlePinSubmit} className="mt-6 flex flex-col items-center gap-4">
              <input
                type="password"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={4}
                autoFocus
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                className="field h-16 w-48 rounded-2xl text-center text-3xl font-extrabold tracking-[0.5em]"
                aria-label="4-digit PIN"
                placeholder="••••"
              />
              {error && (
                <p role="alert" className="flex items-center gap-1.5 text-sm font-semibold text-rose-600">
                  <AlertCircle className="h-4 w-4" aria-hidden="true" /> {error}
                </p>
              )}
              <div className="flex w-full gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSelected(null);
                    setPin('');
                    setError('');
                  }}
                  className="btn-secondary flex-1"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back
                </button>
                <button type="submit" disabled={verifying || pin.length !== 4} className="btn-primary flex-1">
                  {verifying ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  )}
                  Let&rsquo;s go
                </button>
              </div>
            </form>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="page-wrap flex min-h-screen flex-col">
      <AppHeader maxWidth="max-w-4xl">
        <HeaderButton onClick={() => navigate('/dashboard')}>
          <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">Parent dashboard</span>
          <span className="sm:hidden">Dashboard</span>
        </HeaderButton>
        <AccessibilityMenu />
        <HeaderButton onClick={signOut}>
          <LogOut className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">Sign out</span>
        </HeaderButton>
      </AppHeader>

      <main className="relative mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6 sm:py-14">
        <div className="page-blob -left-16 top-8 h-64 w-64 bg-brand-200/50" aria-hidden="true" />
        <div className="page-blob right-0 top-40 h-64 w-64 bg-amber-200/40" aria-hidden="true" />

        <div className="relative text-center">
          <span className="chip bg-brand-50 text-brand-700">Learner profiles</span>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            Who&rsquo;s practising today?
          </h1>
          <p className="mt-2 text-slate-500">Pick a profile and enter the 4-digit PIN to begin.</p>
        </div>

        {error && (
          <p role="alert" className="mx-auto mt-6 max-w-md rounded-xl bg-rose-50 px-4 py-3 text-center text-sm font-semibold text-rose-700">
            {error}
          </p>
        )}

        {loading ? (
          <div className="mt-12 flex items-center justify-center gap-2 text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> Loading profiles…
          </div>
        ) : (
          <div className="relative mt-10 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
            {students.map((student) => (
              <button
                key={student.id}
                type="button"
                onClick={() => pickStudent(student)}
                className="card group flex flex-col items-center gap-2 p-5 transition hover:-translate-y-1 hover:shadow-soft focus:outline-none focus-visible:ring-4 focus-visible:ring-brand-200"
              >
                <span
                  className={`grid h-20 w-20 place-items-center rounded-3xl text-4xl transition group-hover:scale-105 ${avatarTile(student.avatar)}`}
                >
                  <span aria-hidden="true">{avatarEmoji(student.avatar)}</span>
                </span>
                <span className="mt-1 font-extrabold text-slate-900">{student.display_name}</span>
                <span className="chip bg-slate-100 text-slate-500">Grade {student.grade}</span>
              </button>
            ))}

            <button
              type="button"
              onClick={openAddForm}
              className="flex min-h-[11rem] flex-col items-center justify-center gap-2 rounded-3xl border-2 border-dashed border-brand-200 bg-brand-50/40 p-5 text-brand-600 transition hover:border-brand-400 hover:bg-brand-50 focus:outline-none focus-visible:ring-4 focus-visible:ring-brand-200"
            >
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white shadow-sm">
                <Plus className="h-6 w-6" aria-hidden="true" />
              </span>
              <span className="text-sm font-extrabold">Add a child</span>
            </button>
          </div>
        )}

        {!loading && students.length === 0 && (
          <p className="relative mt-8 text-center text-sm text-slate-500">
            No learners yet — add your first child to get started.
          </p>
        )}
      </main>

      {showAddForm && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-child-title"
        >
          <form onSubmit={handleAddChild} className="card w-full max-w-md p-6 sm:p-7">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h2 id="add-child-title" className="text-xl font-extrabold text-slate-900">
                  Add a child
                </h2>
                <p className="text-sm text-slate-500">Create a PIN-protected learner profile.</p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                aria-label="Close"
                className="grid h-9 w-9 place-items-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex flex-col gap-4">
              <label className="block text-sm font-semibold text-slate-600">
                Name
                <input
                  required
                  autoFocus
                  maxLength={40}
                  value={newChild.displayName}
                  onChange={(e) => setNewChild({ ...newChild, displayName: e.target.value })}
                  placeholder="e.g. Mia"
                  className="field mt-1.5"
                />
              </label>

              <fieldset>
                <legend className="text-sm font-semibold text-slate-600">Avatar</legend>
                <div className="mt-1.5 grid grid-cols-4 gap-2">
                  {AVATAR_OPTIONS.map((avatar) => (
                    <button
                      key={avatar}
                      type="button"
                      onClick={() => setNewChild({ ...newChild, avatar })}
                      aria-pressed={newChild.avatar === avatar}
                      aria-label={avatar}
                      className={`flex flex-col items-center gap-1 rounded-2xl border px-2 py-3 capitalize transition ${
                        newChild.avatar === avatar
                          ? 'border-brand-500 bg-brand-50 ring-2 ring-brand-200'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <span className="text-3xl" aria-hidden="true">
                        {avatarEmoji(avatar)}
                      </span>
                      <span className="text-xs font-bold text-slate-600">{avatar}</span>
                    </button>
                  ))}
                </div>
              </fieldset>

              <div className="grid grid-cols-2 gap-3">
                <label className="block text-sm font-semibold text-slate-600">
                  Grade
                  <select
                    value={newChild.grade}
                    onChange={(e) => setNewChild({ ...newChild, grade: Number(e.target.value) })}
                    className="field mt-1.5"
                  >
                    {[1, 2, 3, 4, 5, 6].map((g) => (
                      <option key={g} value={g}>
                        Grade {g}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block text-sm font-semibold text-slate-600">
                  4-digit PIN
                  <input
                    required
                    inputMode="numeric"
                    maxLength={4}
                    value={newChild.pin}
                    onChange={(e) => setNewChild({ ...newChild, pin: e.target.value.replace(/\D/g, '') })}
                    placeholder="••••"
                    className="field mt-1.5 text-center tracking-[0.4em]"
                  />
                </label>
              </div>

              {addError && (
                <p role="alert" className="flex items-start gap-2 rounded-xl bg-rose-50 px-3.5 py-2.5 text-sm font-semibold text-rose-700">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> {addError}
                </p>
              )}

              <div className="mt-1 flex gap-2">
                <button type="button" onClick={() => setShowAddForm(false)} className="btn-secondary flex-1">
                  Cancel
                </button>
                <button type="submit" disabled={creating} className="btn-primary flex-1">
                  {creating && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                  Create profile
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
