import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, LogOut, Target, ThumbsUp } from 'lucide-react';
import { api } from '../lib/api.js';
import { getActiveStudent, clearActiveStudent } from '../lib/studentSession.js';
import { masteryToColorClass } from '../lib/masteryColor.js';
import { buildSkillMasteryMap, summarizeStrengthsWeaknesses } from '../lib/skillMasteryMap.js';
import { AccessibilityMenu } from '../components/AccessibilityMenu.jsx';
import { AppHeader, HeaderButton } from '../components/AppHeader.jsx';
import { ENABLED_OPERATION_KEYS } from '../features/practice/operations.js';
import { avatarEmoji, avatarTile, strandVisual } from '../lib/strandVisuals.js';

/**
 * The kid-facing "Student progress" screen (section 12): a mastery map
 * of the skill tree, colored red-to-green, plus a plain-language
 * strengths/weaknesses list.
 */
export default function Progress() {
  const student = getActiveStudent();
  const navigate = useNavigate();
  const [strandMap, setStrandMap] = useState([]);
  const [strengths, setStrengths] = useState([]);
  const [weaknesses, setWeaknesses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!student) {
      navigate('/profiles');
      return;
    }
    loadProgress();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function loadProgress() {
    try {
      const [curriculum, mastery] = await Promise.all([
        api.get('/curriculum'),
        api.get(`/students/${student.id}/mastery`),
      ]);
      const masteryRows = mastery.mastery ?? [];

      // Only show a skill if it's in ENABLED_OPERATION_KEYS -- a disabled
      // skill can never be practiced, so it would only ever show as
      // permanently "not started yet".
      const skills = (curriculum.skills ?? [])
        .filter((s) => ENABLED_OPERATION_KEYS.has(s.generator_key))
        .map((s) => ({
          id: s.id,
          name: s.name,
          sortOrder: s.sort_order,
          strandName: s.strand_name ?? 'Other',
          strandSortOrder: s.strand_sort_order ?? 0,
        }));
      const masteryBySkill = Object.fromEntries(
        masteryRows.map((r) => [
          r.skill_id,
          { masteryScore: Number(r.mastery_score), attemptsCount: r.attempts_count },
        ]),
      );

      setStrandMap(buildSkillMasteryMap(skills, masteryBySkill));
      const { strengths: s, weaknesses: w } = summarizeStrengthsWeaknesses(skills, masteryBySkill);
      setStrengths(s);
      setWeaknesses(w);
    } catch (err) {
      if (err.status === 401) navigate('/', { replace: true });
      else setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  if (!student || loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-4 text-slate-500">
        Loading your progress…
      </main>
    );
  }

  const practisedCount = strandMap.reduce((sum, strand) => sum + strand.skills.filter((s) => s.attempted).length, 0);
  const totalCount = strandMap.reduce((sum, strand) => sum + strand.skills.length, 0);

  return (
    <div className="page-wrap min-h-screen">
      <AppHeader maxWidth="max-w-3xl">
        <HeaderButton onClick={() => navigate('/home')}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Home
        </HeaderButton>
        <AccessibilityMenu />
        <HeaderButton
          onClick={() => {
            clearActiveStudent();
            navigate('/profiles');
          }}
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">Switch profile</span>
        </HeaderButton>
      </AppHeader>

      <main className="relative mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 py-8 sm:px-6">
        <div className="page-blob -right-20 top-0 h-64 w-64 bg-brand-200/50" aria-hidden="true" />

        <section className="card relative flex flex-wrap items-center justify-between gap-4 p-6">
          <div className="flex items-center gap-4">
            <span className={`grid h-16 w-16 place-items-center rounded-2xl text-3xl ${avatarTile(student.avatar)}`}>
              <span aria-hidden="true">{avatarEmoji(student.avatar)}</span>
            </span>
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">My progress</h1>
              <p className="text-sm text-slate-500">
                {student.displayName} · {practisedCount} of {totalCount} skills practised
              </p>
            </div>
          </div>
          <span className="chip bg-brand-50 text-brand-700">Mastery map</span>
        </section>

        {error && (
          <p role="alert" className="rounded-2xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">
            {error}
          </p>
        )}

        {strandMap.length === 0 && (
          <div className="card p-8 text-center text-slate-500">
            Nothing to show yet — go and practise a bit first!
          </div>
        )}

        {strandMap.map((strand) => {
          const visual = strandVisual(strand.strandName);
          return (
            <section key={strand.strandName} className="card relative p-5 sm:p-6">
              <div className="mb-4 flex items-center gap-3">
                <span className={`grid h-10 w-10 place-items-center rounded-xl text-xl ${visual.tile}`}>
                  <span aria-hidden="true">{visual.emoji}</span>
                </span>
                <h2 className="text-lg font-extrabold text-slate-800">{strand.strandName}</h2>
              </div>
              <div className="flex flex-wrap gap-2.5">
                {strand.skills.map((skill) => (
                  <div
                    key={skill.id}
                    title={
                      skill.attempted ? `${skill.name}: ${skill.masteryScore}% mastery` : `${skill.name}: not started yet`
                    }
                    className={`flex min-w-[7.5rem] flex-1 basis-32 flex-col items-center justify-center gap-0.5 rounded-2xl px-3 py-3 text-white shadow-sm sm:flex-none ${
                      skill.attempted ? masteryToColorClass(skill.masteryScore) : 'bg-slate-300'
                    }`}
                  >
                    <span className="text-center text-xs font-bold leading-snug">{skill.name}</span>
                    <span className="text-base font-extrabold">{skill.attempted ? `${skill.masteryScore}%` : '—'}</span>
                  </div>
                ))}
              </div>
            </section>
          );
        })}

        {(strengths.length > 0 || weaknesses.length > 0) && (
          <section className="relative grid gap-4 sm:grid-cols-2">
            {strengths.length > 0 && (
              <div className="rounded-3xl bg-green-50 p-5 ring-1 ring-green-200">
                <h2 className="mb-2 flex items-center gap-2 font-extrabold text-green-800">
                  <ThumbsUp className="h-5 w-5" aria-hidden="true" /> You&rsquo;re great at
                </h2>
                <ul className="list-disc space-y-1.5 pl-5 text-sm font-semibold text-green-700">
                  {strengths.map((name) => (
                    <li key={name}>{name}</li>
                  ))}
                </ul>
              </div>
            )}
            {weaknesses.length > 0 && (
              <div className="rounded-3xl bg-amber-50 p-5 ring-1 ring-amber-200">
                <h2 className="mb-2 flex items-center gap-2 font-extrabold text-amber-800">
                  <Target className="h-5 w-5" aria-hidden="true" /> Keep practising
                </h2>
                <ul className="list-disc space-y-1.5 pl-5 text-sm font-semibold text-amber-700">
                  {weaknesses.map((name) => (
                    <li key={name}>{name}</li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
