import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Loader2, Sparkles } from 'lucide-react';
import {
  gradeToOperandRange,
  initialPlacementState,
  operationForStep,
  recordPlacementAnswer,
  summarizeForSeeding,
} from '../features/placement/placementEngine.js';
import { api } from '../lib/api.js';
import { getActiveStudent, setActiveStudent } from '../lib/studentSession.js';
import { Brand } from '../components/Brand.jsx';

const TOTAL_QUESTIONS = 15;

export default function Placement() {
  const student = getActiveStudent();
  const navigate = useNavigate();

  const [quizState, setQuizState] = useState(() => initialPlacementState(student?.grade ?? 2));
  const [question, setQuestion] = useState(null);
  const [startedAt, setStartedAt] = useState(null);
  const [finishing, setFinishing] = useState(false);
  const [setupError, setSetupError] = useState('');
  const [flashCorrect, setFlashCorrect] = useState(null); // true | false | null (no flash shown)

  useEffect(() => {
    if (!student) {
      navigate('/profiles');
      return;
    }
    loadQuestion(quizState);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function loadQuestion(state) {
    const operation = operationForStep(state.questionsAsked);
    const range = gradeToOperandRange(state.gradeEstimate);
    const generated = operation.generate(range);
    const layout = operation.buildLayout(generated);
    const correctAnswers = operation.correctAnswer(generated);

    setQuestion({ operation, generated, layout, correctAnswers });
    setStartedAt(Date.now());
  }

  async function handleSubmit({ allCorrect }) {
    const timeMs = Date.now() - startedAt;
    const nextState = recordPlacementAnswer(quizState, {
      operationKey: question.operation.key,
      isCorrect: allCorrect,
      timeMs,
      expectedTimeSec: 25,
    });
    setFlashCorrect(allCorrect);

    setTimeout(async () => {
      setFlashCorrect(null);
      // setQuizState changes questionsAsked, which drives the next
      // Component's `key` below and forces it to remount -- it must land
      // in the same batch as loadQuestion's setQuestion, or the remount
      // happens a render early, locking in the previous question's
      // layout inside useColumnEntry's internal state while the visible
      // props have already moved on to the next question.
      setQuizState(nextState);
      if (nextState.isDone) {
        await finishPlacement(nextState);
      } else {
        loadQuestion(nextState);
      }
    }, 700);
  }

  async function finishPlacement(finalState) {
    setFinishing(true);
    try {
      const { skills } = await api.get('/curriculum');
      if (!skills?.length) {
        setSetupError('Could not load skills to save your placement results.');
        return;
      }
      const seeds = summarizeForSeeding(finalState.history);
      const score = Math.round(
        (finalState.history.filter((h) => h.isCorrect).length / finalState.history.length) * 100,
      );
      await api.post(`/students/${student.id}/placement`, {
        seeds,
        grade: finalState.gradeEstimate,
        score,
      });
      setActiveStudent({ ...student, grade: finalState.gradeEstimate });
      navigate('/home');
    } catch (err) {
      setSetupError(err.message || 'Could not save your placement results.');
    }
  }

  if (setupError) {
    return (
      <div className="page-wrap flex min-h-screen flex-col items-center justify-center gap-4 p-4">
        <div className="card flex max-w-md flex-col items-center gap-4 p-8 text-center">
          <AlertCircle className="h-10 w-10 text-amber-500" aria-hidden="true" />
          <p className="font-semibold text-slate-700">{setupError}</p>
          <button type="button" onClick={() => navigate('/home')} className="btn-secondary">
            Back to home
          </button>
        </div>
      </div>
    );
  }

  if (finishing || !question) {
    return (
      <div className="page-wrap flex min-h-screen flex-col items-center justify-center gap-3 p-4 text-slate-500">
        <Loader2 className="h-6 w-6 animate-spin text-brand-500" aria-hidden="true" />
        {finishing ? 'Saving your results…' : 'Loading…'}
      </div>
    );
  }

  const { Component, componentProps } = question.operation;
  const progressPct = Math.round((quizState.questionsAsked / TOTAL_QUESTIONS) * 100);

  return (
    <div className="page-wrap flex min-h-screen flex-col">
      <header className="relative z-10 border-b border-slate-200/70 bg-white/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-4 sm:px-6">
          <Brand />
          <span className="chip bg-brand-50 text-brand-700">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> Placement quiz
          </span>
        </div>
      </header>

      <main className="relative mx-auto flex w-full max-w-3xl flex-1 flex-col items-center gap-6 px-4 py-8 sm:py-10">
        <div className="page-blob -left-16 top-4 h-64 w-64 bg-brand-200/50" aria-hidden="true" />
        <div className="page-blob -right-16 bottom-8 h-64 w-64 bg-amber-200/40" aria-hidden="true" />

        <div className="relative w-full">
          <div className="mb-2 flex items-center justify-between text-sm font-bold text-slate-500">
            <span>
              Question {quizState.questionsAsked + 1} of {TOTAL_QUESTIONS}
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

        <div className="card relative flex w-full flex-col items-center gap-6 p-6 text-center sm:p-8">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              {question.operation.displayPrompt(question.generated)}
            </h1>
            <p className="mt-1 text-sm text-slate-500">Let&rsquo;s see what you already know — there are no wrong answers here!</p>
          </div>
          <Component
            key={quizState.questionsAsked}
            {...componentProps(question.generated, question.layout, question.correctAnswers)}
            onSubmit={handleSubmit}
          />
          <div aria-live="polite" className="min-h-[2rem]">
            {flashCorrect !== null && (
              <p
                className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-extrabold ${
                  flashCorrect ? 'bg-green-50 text-green-700' : 'bg-amber-50 text-amber-700'
                }`}
              >
                {flashCorrect && <CheckCircle2 className="h-4 w-4" aria-hidden="true" />}
                {flashCorrect ? 'Nice! 🎉' : 'Good try!'}
              </p>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
