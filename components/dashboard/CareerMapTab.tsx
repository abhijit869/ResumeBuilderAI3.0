'use client';

import { useState } from 'react';
import { ArrowRight, Compass, Copy } from 'lucide-react';
import { buildCareerPlan, COACH_LIMITS, type CareerInput, type CareerPlan } from '@/lib/career-coaching';
import { CoachingMode, coachAction, coachField, coachPanel, coachSecondary, requestCoaching } from './CoachingControls';

const emptyInput: CareerInput = { education: '', project: '', interest: '' };
const example: CareerInput = {
  education: 'BSc Statistics, specialising in data analytics.',
  project: 'Built a campus shuttle dashboard using Python, SQL and Power BI. I cleaned survey data and documented how I validated missing records.',
  interest: 'Transport analytics',
};

export function CareerMapTab({ canUseAi, onOpenEditor }: { canUseAi: boolean; onOpenEditor: () => void }) {
  const [input, setInput] = useState(emptyInput);
  const [useAi, setUseAi] = useState(false);
  const [plan, setPlan] = useState<CareerPlan | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [source, setSource] = useState<'Gemini' | 'Local TF-IDF ranking'>('Local TF-IDF ranking');
  const [copyStatus, setCopyStatus] = useState('');

  function update(next: CareerInput) {
    setInput(next);
    setPlan(null);
    setNotice('');
    setCopyStatus('');
  }

  async function match() {
    if (!input.education.trim() && !input.project.trim()) return;
    setBusy(true);
    setNotice('');
    setCopyStatus('');
    try {
      if (useAi && canUseAi) {
        const result = await requestCoaching<CareerPlan>({ action: 'career_plan', ...input });
        setPlan(result);
        setSource('Gemini');
        return;
      }
    } catch {
      setNotice('Gemini couldn’t return a plan. Showing local guidance.');
    } finally {
      setBusy(false);
    }
    setPlan(buildCareerPlan(input));
    setSource('Local TF-IDF ranking');
  }

  async function copy(name: string) {
    try {
      await navigator.clipboard.writeText(name);
      setCopyStatus(`Copied ${name}.`);
    } catch {
      setCopyStatus(`Select and copy ${name} manually.`);
    }
  }

  return (
    <div className="space-y-5">
      <header className={coachPanel}>
        <Compass className="mb-2 size-6 text-emerald-700 dark:text-emerald-300" aria-hidden="true" />
        <h1 className="font-serif text-3xl font-bold tracking-tight">Career path finder</h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-600 dark:text-slate-300">Describe a project or a specialisation to explore early-career roles and find skills you can support on your resume.</p>
      </header>

      <div className="grid items-start gap-4 xl:grid-cols-2">
        <form className={coachPanel} onSubmit={(event) => { event.preventDefault(); void match(); }}>
          <fieldset disabled={busy} className="min-w-0 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-serif text-xl font-bold">Your background</h2>
              <button type="button" className={coachSecondary} onClick={() => update(example)}>Load example</button>
            </div>
            <label className="block text-sm font-semibold">
              Education or specialisation
              <textarea rows={2} maxLength={COACH_LIMITS.education} className={coachField} value={input.education}
                onChange={(event) => update({ ...input, education: event.target.value })} placeholder="BSc Statistics, specialising in data analytics" />
            </label>
            <label className="block text-sm font-semibold">
              Project or practical experience
              <textarea rows={5} maxLength={COACH_LIMITS.project} className={coachField} value={input.project}
                onChange={(event) => update({ ...input, project: event.target.value })} placeholder="What did you do, which tools did you use, and how did you check the result?" />
            </label>
            <label className="block text-sm font-semibold">
              Areas you enjoy <span className="font-normal text-slate-600 dark:text-slate-300">(optional)</span>
              <input maxLength={COACH_LIMITS.interest} className={coachField} value={input.interest}
                onChange={(event) => update({ ...input, interest: event.target.value })} placeholder="e.g. Transport or community research" />
            </label>

            <CoachingMode available={canUseAi} selected={useAi} onChange={setUseAi}
              dataDescription="If selected, the three fields above are sent to Gemini when you find paths." />
            <button className={coachAction} type="submit" disabled={!input.education.trim() && !input.project.trim()}>
              {busy ? 'Finding paths…' : 'Find career paths'} <ArrowRight size={17} aria-hidden="true" />
            </button>
          </fieldset>
        </form>

        <section className={coachPanel} aria-labelledby="career-recommendations">
          <h2 id="career-recommendations" className="font-serif text-xl font-bold">Your recommendations</h2>
          <p role="status" className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            {busy ? 'Working on your recommendations…' : notice || (plan ? `${source} · ${plan.paths.length} suggested paths` : 'Add your background to see paths and skills here.')}
          </p>
          {plan && (
            <div className="mt-4 space-y-5">
              {plan.paths.length ? (
                <ol className="space-y-2">
                  {plan.paths.map((path, index) => (
                    <li key={`${path.role}-${index}`} className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                      <h3 className="font-semibold">{path.role}</h3>
                      <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{path.reason}</p>
                      <p className="mt-2 text-sm"><strong>Try next</strong> · {path.nextStep}</p>
                    </li>
                  ))}
                </ol>
              ) : <p className="text-sm">There isn’t enough detail to suggest a role. Try adding a task and a tool you actually used.</p>}

              {plan.skills.length > 0 && (
                <div>
                  <h3 className="font-semibold">Resume skills to confirm</h3>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">Review each quote. Copy only skills you can describe using your own work.</p>
                  <ul className="mt-2 space-y-2">
                    {plan.skills.map((skill) => (
                      <li key={skill.name} className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <strong>{skill.name}</strong>
                          <button className={coachSecondary} type="button" aria-label={`Copy ${skill.name}`} onClick={() => void copy(skill.name)}>
                            <Copy size={15} aria-hidden="true" /> Copy
                          </button>
                        </div>
                        <blockquote className="mt-1 break-words text-sm text-slate-600 dark:text-slate-300">{skill.source} · “{skill.evidence}”</blockquote>
                      </li>
                    ))}
                  </ul>
                  <p role="status" className="mt-1 text-sm text-slate-600 dark:text-slate-300">{copyStatus}</p>
                </div>
              )}

              <div>
                <h3 className="font-semibold">Skills and evidence to develop</h3>
                <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-slate-600 dark:text-slate-300">
                  {plan.learning.map((item, index) => <li key={`${item}-${index}`}>{item}</li>)}
                </ul>
              </div>
              <button type="button" onClick={onOpenEditor} className="inline-flex items-center gap-2 font-semibold text-emerald-800 underline underline-offset-4 dark:text-emerald-300">
                Open the resume editor <ArrowRight size={17} aria-hidden="true" />
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
