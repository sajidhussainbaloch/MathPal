import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, ArrowRight, CheckCircle2, CloudOff, Flag, Loader2, LogOut, Sparkles } from 'lucide-react';
import { getOperation, ENABLED_OPERATION_KEYS } from '../features/practice/operations.js';
import { selectNextSkill } from '../lib/adaptive/skillTree.js';
import { gradeToOperandRange } from '../features/placement/placementEngine.js';
import { api, invoke } from '../lib/api.js';
import { getActiveStudent } from '../lib/studentSession.js';
import { enqueueAttempt, flushOfflineQueue } from '../lib/offlineQueue.js';
import { playCorrectChime, playLevelUpChime } from '../lib/sound.js';
import { withSettingsDefaults } from '../lib/studentSettings.js';
import { Brand } from '../components/Brand.jsx';

function submitAttemptInvoke(attemptBody) {
  return invoke('/attempts', { body: attemptBody });
}

export default function Practice() {
  const student = getActiveStudent();
  const navigate = useNavigate();
  const location = useLocation();
  const requestedStrandId = location.state?.strandId ?? null; // optional, from Home's topic picker

  const [skillTree, setSkillTree] = useState(null); // { skills, prerequisitesBySkill, generatorKeyBySkillId }
  const [strandFallbackNotice, setStrandFallbackNotice] = useState(false);
  const [sessionId, setSessionId] = useState(null);
  const [question, setQuestion] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [startedAt, setStartedAt] = useState(null);
  const [setupError, setSetupError] = useState('');
  const [finishing, setFinishing] = useState(false);
  const [questionsAnswered, setQuestionsAnswered] = useState(0);
  const [pendingSyncCount, setPendingSyncCount] = useState(0); // populated by syncOfflineQueue on mount
  const [settings, setSettings] = useState(withSettingsDefaults(null));
  const askedSignatures = useRef({}); // skillId -> Set of JSON-stringified prompts, this session

  useEffect(() => {
    if (!student) {
      navigate('/profiles');
      return;
    }
    setUpSession();
    syncOfflineQueue();
    window.addEventListener('online', syncOfflineQueue);
    return () => window.removeEventListener('online', syncOfflineQueue);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function syncOfflineQueue() {
    const { remaining } = await flushOfflineQueue(submitAttemptInvoke);
    setPendingSyncCount(remaining);
  }

  async function setUpSession() {
    try {
      const [state, curriculum] = await Promise.all([
        api.get(`/students/${student.id}/state`),
        api.get('/curriculum'),
      ]);
      const resolvedSettings = withSettingsDefaults(state.settings);
      setSettings(resolvedSettings);

      const allSkillRows = (curriculum.skills ?? []).filter((s) => ENABLED_OPERATION_KEYS.has(s.generator_key));
      if (!allSkillRows.length) {
        setSetupError('No skills are enabled right now.');
        return;
      }

      const prerequisitesBySkill = {};
      for (const row of curriculum.prerequisites ?? []) {
        (prerequisitesBySkill[row.skill_id] ??= []).push(row.requires_skill_id);
      }
      const generatorKeyBySkillId = Object.fromEntries(allSkillRows.map((s) => [s.id, s.generator_key]));
      const tree = {
        skills: allSkillRows.map((s) => ({ id: s.id, sortOrder: s.sort_order, strandId: s.strand_id })),
        prerequisitesBySkill,
        generatorKeyBySkillId,
      };
      setSkillTree(tree);

      const { session } = await api.post('/sessions', { studentId: student.id, type: 'practice' });
      setSessionId(session.id);
      await loadNextQuestion(tree, session.id, resolvedSettings);
    } catch (err) {
      if (err.status === 401) {
        navigate('/', { replace: true });
        return;
      }
      setSetupError(err.message || 'Could not start a session. Please try again.');
    }
  }

  async function loadNextQuestion(tree, resolvedSessionId, effectiveSettings = settings, strandId = requestedStrandId) {
    try {
      const { mastery: masteryRows } = await api.get(`/students/${student.id}/mastery`);
      const masteryBySkill = Object.fromEntries(
        (masteryRows ?? []).map((row) => [
          row.skill_id,
          {
            masteryScore: Number(row.mastery_score),
            attemptsCount: row.attempts_count,
            correctCount: row.correct_count,
            streak: row.streak,
            nextReviewAt: row.next_review_at,
          },
        ]),
      );

      // Home's strand picker: try the chosen strand first, but fall back
      // to the full tree (with a one-time notice) if nothing in it is
      // unlocked yet.
      const strandSkills = strandId ? tree.skills.filter((s) => s.strandId === strandId) : tree.skills;
      let picked = selectNextSkill({
        skills: strandSkills,
        prerequisitesBySkill: tree.prerequisitesBySkill,
        masteryBySkill,
        now: new Date(),
      });
      if (!picked && strandId) {
        setStrandFallbackNotice(true);
        picked = selectNextSkill({
          skills: tree.skills,
          prerequisitesBySkill: tree.prerequisitesBySkill,
          masteryBySkill,
          now: new Date(),
        });
      }
      if (!picked) {
        setSetupError('No skill is unlocked yet. Has the database been seeded with prerequisites?');
        return;
      }

      const resolvedSkillId = picked.skill.id;
      const operation = getOperation(tree.generatorKeyBySkillId[resolvedSkillId]);

      // Difficulty ceiling (Parent/Teacher dashboard setting): cap the
      // operand-range grade used for question generation.
      const effectiveGrade = Math.min(student.grade, effectiveSettings.difficultyCeiling);
      const range = gradeToOperandRange(effectiveGrade);

      const askedForSkill = (askedSignatures.current[resolvedSkillId] ??= new Set());
      let generated;
      let signature;
      for (let attempt = 0; attempt < 5; attempt += 1) {
        generated = operation.generate(range);
        signature = JSON.stringify(operation.promptJson(generated));
        if (!askedForSkill.has(signature)) break;
      }
      askedForSkill.add(signature);

      const layout = operation.buildLayout(generated);
      const correctAnswers = operation.correctAnswer(generated);

      const { question: questionRow } = await api.post('/questions', {
        studentId: student.id,
        skillId: resolvedSkillId,
        sessionId: resolvedSessionId,
        inputType: operation.inputType,
        promptJson: operation.promptJson(generated),
        correctAnswer: correctAnswers,
      });

      setQuestion({
        id: questionRow.id,
        operation,
        skillId: resolvedSkillId,
        pool: picked.pool,
        generated,
        layout,
        correctAnswers,
      });
      setFeedback(null);
      setStartedAt(Date.now());
    } catch (err) {
      setSetupError(err.message || 'Could not create the next question.');
    }
  }

  async function handleSubmit({ values, allCorrect }) {
    const timeMs = Date.now() - startedAt;
    const attemptBody = {
      attemptId: crypto.randomUUID(),
      studentId: student.id,
      questionId: question.id,
      sessionId,
      skillId: question.skillId,
      submittedAnswer: values,
      timeMs,
      hintsUsed: 0,
    };

    const explanation = allCorrect ? [] : question.operation.explain(question.generated);
    if (allCorrect && settings.soundOn) playCorrectChime();

    if (!navigator.onLine) {
      setPendingSyncCount((await enqueueAttempt(attemptBody)).length);
      setFeedback({ allCorrect, serverConfirmed: null, queued: true, explanation });
      setQuestionsAnswered((n) => n + 1);
      return;
    }

    const { data, error } = await submitAttemptInvoke(attemptBody);
    if (error) {
      setPendingSyncCount((await enqueueAttempt(attemptBody)).length);
      setFeedback({ allCorrect, serverConfirmed: null, queued: true, explanation });
    } else {
      if (data?.leveledUp && settings.soundOn) playLevelUpChime();
      setFeedback({
        allCorrect,
        serverConfirmed: data?.isCorrect,
        explanation,
        leveledUp: data?.leveledUp,
        easedDown: data?.easedDown,
      });
    }
    setQuestionsAnswered((n) => n + 1);
  }

  async function handleFinishSession() {
    setFinishing(true);
    try {
      const data = await api.post(`/sessions/${sessionId}/finish`, { studentId: student.id });
      navigate('/summary', { state: { ...data, sessionId } });
    } catch (err) {
      setSetupError(err.message || 'Could not finish the session. Please try again.');
      setFinishing(false);
    }
  }

  // A student can stop a practice session at any point, even before
  // answering anything or mid-question. This closes out the session row
  // and returns straight to Home rather than the Summary screen.
  async function handleEndSession() {
    setFinishing(true);
    if (sessionId) {
      await invoke(`/sessions/${sessionId}/finish`, { body: { studentId: student.id } });
    }
    navigate('/home');
  }

  if (setupError) {
    return (
      <div className="page-wrap flex min-h-screen flex-col items-center justify-center gap-4 p-4">
        <div className="card flex max-w-md flex-col items-center gap-4 p-8 text-center">
          <AlertCircle className="h-10 w-10 text-amber-500" aria-hidden="true" />
          <p className="font-semibold text-slate-700">{setupError}</p>
          <button type="button" onClick={() => navigate('/home')} className="btn-secondary">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to Home
          </button>
        </div>
      </div>
    );
  }

  if (!question) {
    return (
      <div className="page-wrap flex min-h-screen flex-col items-center justify-center gap-4 p-4 text-slate-500">
        <Loader2 className="h-6 w-6 animate-spin text-brand-500" aria-hidden="true" />
        <p>Loading your next question…</p>
        <button
          type="button"
          onClick={handleEndSession}
          className="text-sm font-semibold text-brand-600 underline"
          disabled={finishing}
        >
          End session
        </button>
      </div>
    );
  }

  const { Component, componentProps } = question.operation;
  const goalReached = questionsAnswered >= settings.sessionLength;
  const progressPct = Math.min(100, Math.round((questionsAnswered / settings.sessionLength) * 100));

  return (
    <div className="page-wrap flex min-h-screen flex-col">
      <header className="relative z-10 border-b border-slate-200/70 bg-white/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-4 sm:px-6">
          <Brand />
          <button
            type="button"
            onClick={handleEndSession}
            disabled={finishing}
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 disabled:opacity-40"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" /> End session
          </button>
        </div>
      </header>

      <main className="relative mx-auto flex w-full max-w-3xl flex-1 flex-col items-center gap-5 px-4 py-6 sm:py-8">
        <div className="page-blob -left-20 top-10 h-64 w-64 bg-brand-200/50" aria-hidden="true" />
        <div className="page-blob -right-20 bottom-10 h-64 w-64 bg-amber-200/40" aria-hidden="true" />

        <div className="relative w-full">
          <div className="mb-2 flex items-center justify-between text-sm font-bold text-slate-500">
            <span>
              Question {Math.min(questionsAnswered + 1, settings.sessionLength)} of {settings.sessionLength}{' '}
              <span className="font-semibold text-slate-400">(today&rsquo;s goal)</span>
            </span>
            <span>{progressPct}%</span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
            <div
              className="h-full rounded-full bg-gradient-to-r from-brand-500 to-brand-600 transition-all duration-500"
              style={{ width: `${Math.max(4, progressPct)}%` }}
            />
          </div>
        </div>

        {pendingSyncCount > 0 && (
          <p
            role="status"
            className="relative flex w-full items-center justify-center gap-2 rounded-2xl bg-amber-50 px-4 py-2.5 text-sm font-semibold text-amber-700 ring-1 ring-amber-200"
          >
            <CloudOff className="h-4 w-4" aria-hidden="true" />
            {pendingSyncCount} answer{pendingSyncCount === 1 ? '' : 's'} saved offline — will sync automatically.
          </p>
        )}
        {strandFallbackNotice && (
          <p
            role="status"
            className="relative flex w-full items-center justify-center gap-2 rounded-2xl bg-brand-50 px-4 py-2.5 text-sm font-semibold text-brand-700 ring-1 ring-brand-100"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            Nothing unlocked in that topic yet — practising your usual mix instead.
          </p>
        )}
        {goalReached && (
          <p
            role="status"
            className="relative flex w-full items-center justify-center gap-2 rounded-2xl bg-green-50 px-4 py-2.5 text-sm font-semibold text-green-700 ring-1 ring-green-200"
          >
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            You&rsquo;ve reached today&rsquo;s goal of {settings.sessionLength} questions! 🎉 Keep going or finish whenever you&rsquo;re ready.
          </p>
        )}

        <section className="card relative flex w-full flex-col items-center gap-6 p-6 text-center sm:p-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-brand-500">Solve the problem</p>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              {question.operation.displayPrompt(question.generated)}
            </h1>
          </div>
          <Component
            key={question.id}
            {...componentProps(question.generated, question.layout, question.correctAnswers)}
            onSubmit={handleSubmit}
          />
        </section>

        {feedback && (
          <section
            aria-live="polite"
            className={`relative flex w-full flex-col items-center gap-3 rounded-3xl p-5 text-center ring-1 sm:p-6 ${
              feedback.allCorrect
                ? 'bg-green-50/80 text-green-800 ring-green-200'
                : 'bg-amber-50/80 text-amber-800 ring-amber-200'
            }`}
          >
            <p className="text-lg font-extrabold">
              {feedback.allCorrect ? 'Great job! 🎉' : 'Almost! Check the boxes marked in amber.'}
            </p>
            {feedback.leveledUp && (
              <p className="chip bg-white/70 text-brand-700">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> You&rsquo;ve levelled up on this skill! ⭐
              </p>
            )}
            {feedback.queued && (
              <p className="flex items-center gap-1.5 text-sm font-semibold text-amber-700">
                <CloudOff className="h-4 w-4" aria-hidden="true" /> Saved offline — this answer will sync once you&rsquo;re
                back online.
              </p>
            )}
            {feedback.explanation?.length > 0 && (
              <ul className="w-full max-w-md list-disc space-y-1.5 rounded-2xl bg-white/70 px-8 py-4 text-left text-sm text-slate-700">
                {feedback.explanation.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            )}
            <div className="mt-1 flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={() => loadNextQuestion(skillTree, sessionId)}
                className="btn-primary"
                disabled={finishing}
              >
                Next question <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={handleFinishSession}
                className="btn-secondary"
                disabled={finishing || questionsAnswered === 0 || pendingSyncCount > 0}
                title={pendingSyncCount > 0 ? 'Waiting for offline answers to sync first' : undefined}
              >
                {finishing ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Flag className="h-4 w-4" aria-hidden="true" />
                )}
                {finishing ? 'Finishing…' : 'Finish session'}
              </button>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
