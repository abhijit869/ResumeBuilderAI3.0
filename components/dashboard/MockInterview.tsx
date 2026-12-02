'use client';

import { useState } from 'react';
import { ArrowRight, MessageSquare, RotateCcw } from 'lucide-react';
import {
  COACH_LIMITS,
  INTERVIEW_QUESTIONS,
  practiceQuestion,
  reviewPracticeAnswer,
  type InterviewInput,
  type InterviewMode,
  type InterviewReview,
} from '@/lib/career-coaching';
import { CoachingMode, coachAction, coachField, coachPanel, coachSecondary, requestCoaching } from './CoachingControls';

interface PracticeTurn {
  question: string;
  answer: string;
  review: InterviewReview;
  source: 'Gemini' | 'Local STAR check';
}

export function MockInterview({ suggestedRole, canUseAi }: { suggestedRole: string; canUseAi: boolean }) {
  const [role, setRole] = useState(suggestedRole.slice(0, COACH_LIMITS.role));
  const [context, setContext] = useState('');
  const [mode, setMode] = useState<InterviewMode>('behavioral');
  const [useAi, setUseAi] = useState(false);
  const [round, setRound] = useState(0);
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [turn, setTurn] = useState<PracticeTurn | null>(null);
  const [history, setHistory] = useState<PracticeTurn[]>([]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const complete = history.length === INTERVIEW_QUESTIONS;

  function candidate(nextRound: number, lastQuestion = '', lastAnswer = ''): InterviewInput {
    return { role, context, mode, round: nextRound, question: lastQuestion, answer: lastAnswer };
  }

  async function openQuestion(nextRound: number, previous?: PracticeTurn) {
    setBusy(true);
    setNotice('');
    let next = practiceQuestion(mode, nextRound);
    try {
      if (useAi && canUseAi) {
        const data = await requestCoaching<{ question: string }>({
          action: 'interview_question',
          ...candidate(nextRound, previous?.question, previous?.answer),
        });
        next = data.question;
      }
    } catch {
      setNotice('Gemini couldn’t generate this question. Continuing with a local practice question.');
    } finally {
      setRound(nextRound);
      setQuestion(next);
      setAnswer('');
      setTurn(null);
      setBusy(false);
    }
  }

  async function review() {
    if (!answer.trim()) return;
    setBusy(true);
    setNotice('');
    const input = candidate(round, question, answer.trim());
    let feedback = reviewPracticeAnswer(input);
    let source: PracticeTurn['source'] = 'Local STAR check';
    try {
      if (useAi && canUseAi) {
        feedback = await requestCoaching<InterviewReview>({ action: 'interview_feedback', ...input });
        source = 'Gemini';
      }
    } catch {
      setNotice('Gemini couldn’t review this answer. Showing local STAR feedback.');
    } finally {
      setTurn({ question, answer: input.answer, review: feedback, source });
      setBusy(false);
    }
  }

  function advance() {
    if (!turn) return;
    setHistory([...history, turn]);
    if (round < INTERVIEW_QUESTIONS) void openQuestion(round + 1, turn);
  }

  function reset() {
    setRound(0);
    setQuestion('');
    setAnswer('');
    setTurn(null);
    setHistory([]);
    setNotice('');
  }

  return (
    <section className={coachPanel} aria-labelledby="mock-interview-heading">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="mock-interview-heading" className="flex items-center gap-2 font-serif text-2xl font-bold">
            <MessageSquare size={22} className="shrink-0 text-emerald-700 dark:text-emerald-300" aria-hidden="true" /> Mock interview
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">Answer three questions, get targeted feedback, and revise before continuing.</p>
        </div>
        {round > 0 && <button className={coachSecondary} type="button" onClick={reset} disabled={busy}><RotateCcw size={15} aria-hidden="true" /> Start over</button>}
      </div>

      {round === 0 ? (
        <form className="mt-5" onSubmit={(event) => { event.preventDefault(); if (role.trim()) void openQuestion(1); }}>
          <fieldset disabled={busy} className="min-w-0 space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-sm font-semibold">
                Target role
                <input required value={role} maxLength={COACH_LIMITS.role} onChange={(event) => setRole(event.target.value)} className={coachField} placeholder="e.g. UX Design Intern" />
              </label>
              <label className="block text-sm font-semibold">
                Interview focus
                <select className={coachField} value={mode} onChange={(event) => setMode(event.target.value as InterviewMode)}>
                  <option value="behavioral">Behavioral · STAR</option>
                  <option value="project">Project discussion</option>
                </select>
              </label>
            </div>
            <label className="block text-sm font-semibold">
              Project or subject context <span className="font-normal text-slate-600 dark:text-slate-300">(optional)</span>
              <textarea rows={3} className={coachField} value={context} maxLength={COACH_LIMITS.project}
                onChange={(event) => setContext(event.target.value)} placeholder="e.g. I designed and tested a campus navigation prototype." />
            </label>
            <CoachingMode available={canUseAi} selected={useAi} onChange={setUseAi}
              dataDescription="If selected, your target role, context, questions, and submitted answers are sent to Gemini as you practice." />
            <button className={coachAction} type="submit" disabled={!role.trim()}>{busy ? 'Preparing question…' : 'Start practice'} <ArrowRight size={17} aria-hidden="true" /></button>
          </fieldset>
        </form>
      ) : complete ? (
        <div className="mt-5 space-y-3">
          <p role="status" className="text-lg font-bold">Practice complete · {history.length} answers reviewed</p>
          {history.map((item, index) => (
            <details key={index} className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
              <summary className="cursor-pointer font-semibold">{index + 1}. {item.question}</summary>
              <p className="mt-2 whitespace-pre-wrap break-words text-sm">{item.answer}</p>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300"><strong>Next attempt</strong> · {item.review.improvements[0]}</p>
            </details>
          ))}
        </div>
      ) : (
        <div className="mt-5 space-y-4">
          <div className="rounded-xl bg-emerald-50 p-4 dark:bg-emerald-950/45">
            <p className="text-sm font-semibold text-emerald-800 dark:text-emerald-300">Question {round} of {INTERVIEW_QUESTIONS} · {role.trim()}</p>
            <h3 className="mt-1 break-words text-lg font-bold">{question}</h3>
          </div>
          <form onSubmit={(event) => { event.preventDefault(); void review(); }}>
            <label className="block text-sm font-semibold">
              Your answer
              <textarea required readOnly={Boolean(turn) || busy} rows={5} className={coachField} value={answer} maxLength={COACH_LIMITS.answer}
                onChange={(event) => setAnswer(event.target.value)} placeholder="Describe what happened, what you did, and what you learned or delivered." />
            </label>
            {!turn && <button type="submit" className={`mt-3 ${coachAction}`} disabled={!answer.trim() || busy}>
              {busy ? 'Reviewing answer…' : 'Get feedback'}
            </button>}
          </form>

          {turn && (
            <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
              <p className="font-bold" role="status">{turn.source} feedback</p>
              {!!turn.review.strengths.length && (
                <>
                  <h4 className="mt-3 font-semibold">What worked</h4>
                  <ul className="list-disc space-y-1 pl-5 text-sm">{turn.review.strengths.map((note, index) => <li key={index}>{note}</li>)}</ul>
                </>
              )}
              <h4 className="mt-3 font-semibold">Improve your next attempt</h4>
              <ul className="list-disc space-y-1 pl-5 text-sm">{turn.review.improvements.map((note, index) => <li key={index}>{note}</li>)}</ul>
              <p className="mt-3 text-sm"><strong>Follow-up to practice</strong> · {turn.review.followUp}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button className={coachSecondary} type="button" onClick={() => { setTurn(null); setNotice(''); }} disabled={busy}>Revise answer</button>
                <button className={coachAction} type="button" onClick={advance} disabled={busy}>
                  {busy ? 'Preparing question…' : round === INTERVIEW_QUESTIONS ? 'Finish practice' : 'Next question'}
                  <ArrowRight size={17} aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
          {notice && <p role="status" className="text-sm text-slate-600 dark:text-slate-300">{notice}</p>}
        </div>
      )}
    </section>
  );
}
