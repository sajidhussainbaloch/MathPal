import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Loader2, Sparkles, Star } from 'lucide-react';
import { api } from '../lib/api.js';
import { getActiveStudent } from '../lib/studentSession.js';
import { BADGES } from '../lib/achievements.js';
import { Brand } from '../components/Brand.jsx';

const POLL_INTERVAL_MS = 2500;
const POLL_MAX_ATTEMPTS = 12; // ~30s, then give up and show the summary without an AI message

function starsFor(accuracy) {
  if (accuracy >= 90) return 3;
  if (accuracy >= 70) return 2;
  return 1;
}

function encouragementFor(accuracy) {
  if (accuracy >= 90) return 'Outstanding work — you smashed it!';
  if (accuracy >= 70) return 'Great effort — you are building real confidence!';
  return 'Every question makes you stronger. Keep going!';
}

export default function Summary() {
  const student = getActiveStudent();
  const navigate = useNavigate();
  const location = useLocation();
  const {
    sessionId,
    accuracy = 0,
    correctCount = 0,
    totalQuestions = 0,
    skillsPracticed = [],
    newAchievements = [],
  } = location.state ?? {};

  const [childMessage, setChildMessage] = useState(null);
  const [givenUp, setGivenUp] = useState(false);
  const pollCount = useRef(0);
  const intervalRef = useRef(null);

  useEffect(() => {
    if (!student || !sessionId) {
      navigate('/home');
      return;
    }
    intervalRef.current = setInterval(pollForReport, POLL_INTERVAL_MS);
    pollForReport();
    return () => clearInterval(intervalRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function pollForReport() {
    pollCount.current += 1;
    try {
      const { reports } = await api.get(
        `/reports?studentId=${encodeURIComponent(student.id)}&sessionId=${encodeURIComponent(
          sessionId,
        )}&type=session&limit=1`,
      );
      const message = reports?.[0]?.report?.child_message;
      if (message) {
        setChildMessage(message);
        clearInterval(intervalRef.current);
        return;
      }
    } catch {
      // Keep polling until the attempt budget runs out.
    }
    if (pollCount.current >= POLL_MAX_ATTEMPTS) {
      setGivenUp(true);
      clearInterval(intervalRef.current);
    }
  }

  if (!student || !sessionId) return null;

  const stars = starsFor(accuracy);

  return (
    <div className="page-wrap flex min-h-screen flex-col items-center px-4 py-8 sm:py-12">
      <div className="page-blob -left-20 top-10 h-72 w-72 bg-amber-200/50" aria-hidden="true" />
      <div className="page-blob -right-20 bottom-10 h-72 w-72 bg-brand-200/50" aria-hidden="true" />

      <div className="relative w-full max-w-xl">
        <div className="mb-6 flex justify-center">
          <Brand />
        </div>

        <main className="card flex flex-col items-center gap-5 p-6 text-center sm:p-9">
          <span className="chip bg-green-50 text-green-700">Session complete</span>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">Session complete! 🎉</h1>

          <div className="flex items-center gap-1.5" aria-label={`${stars} out of 3 stars`}>
            {[0, 1, 2].map((index) => (
              <Star
                key={index}
                className={`h-10 w-10 ${index < stars ? 'fill-amber-400 text-amber-400' : 'fill-slate-100 text-slate-200'}`}
                aria-hidden="true"
              />
            ))}
          </div>

          <div className="grid w-full grid-cols-2 gap-3">
            <div className="rounded-2xl bg-brand-50 px-4 py-4">
              <p className="text-3xl font-extrabold text-brand-700">{accuracy}%</p>
              <p className="text-xs font-bold uppercase tracking-wide text-brand-500">Accuracy</p>
            </div>
            <div className="rounded-2xl bg-slate-50 px-4 py-4">
              <p className="text-3xl font-extrabold text-slate-900">
                {correctCount}
                <span className="text-lg font-bold text-slate-400"> / {totalQuestions}</span>
              </p>
              <p className="text-xs font-bold uppercase tracking-wide text-slate-400">Correct</p>
            </div>
          </div>

          <p className="text-slate-600">{encouragementFor(accuracy)}</p>

          {skillsPracticed.length > 0 && (
            <div className="flex flex-wrap items-center justify-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wide text-slate-400">Skills practised</span>
              {skillsPracticed.map((skill) => (
                <span key={skill} className="chip bg-slate-100 text-slate-600">
                  {skill}
                </span>
              ))}
            </div>
          )}

          {newAchievements.length > 0 && (
            <div className="flex w-full flex-col gap-2">
              {newAchievements.map((key) => {
                const badge = BADGES[key];
                if (!badge) return null;
                return (
                  <div
                    key={key}
                    className="flex items-center gap-3 rounded-2xl bg-amber-50 px-4 py-3 text-left ring-1 ring-amber-200"
                    role="status"
                  >
                    <span className="text-3xl" aria-hidden="true">
                      {badge.emoji}
                    </span>
                    <div>
                      <p className="font-extrabold text-amber-800">New badge: {badge.label}!</p>
                      <p className="text-xs text-amber-700">{badge.description}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="flex w-full items-start gap-3 rounded-2xl bg-gradient-to-br from-brand-50 to-indigo-50 p-4 text-left ring-1 ring-brand-100">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-brand-600 shadow-sm">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-h-[2.5rem] flex-1">
              <p className="text-xs font-bold uppercase tracking-wide text-brand-500">Coach&rsquo;s note</p>
              {childMessage ? (
                <p className="mt-0.5 font-semibold text-brand-900">{childMessage}</p>
              ) : givenUp ? (
                <p className="mt-0.5 text-sm text-slate-500">
                  Your coach&rsquo;s message will be ready next time you check in.
                </p>
              ) : (
                <p className="mt-0.5 flex items-center gap-2 text-sm text-slate-500">
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Your coach is thinking about your
                  session…
                </p>
              )}
            </div>
          </div>

          <button type="button" onClick={() => navigate('/home')} className="btn-primary w-full sm:w-auto sm:px-8">
            Back to home <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </main>
      </div>
    </div>
  );
}
