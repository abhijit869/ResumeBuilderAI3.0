'use client';

import { authenticatedFetch } from '@/lib/authenticated-fetch';

export const coachPanel = 'min-w-0 rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900 sm:p-6';
export const coachField = 'mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-[16px] text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 dark:border-slate-600 dark:bg-slate-950 dark:text-slate-100';
export const coachAction = 'inline-flex min-h-10 items-center justify-center gap-1.5 sm:min-h-11 rounded-lg bg-emerald-900 px-3 py-1.5 text-sm font-semibold sm:px-4 text-white hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:opacity-60';
export const coachSecondary = 'inline-flex min-h-9 items-center gap-1.5 sm:min-h-10 rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800 disabled:opacity-60';

export function CoachingMode({
  available, selected, onChange, dataDescription,
}: {
  available: boolean;
  selected: boolean;
  onChange: (selected: boolean) => void;
  dataDescription: string;
}) {
  return (
    <div className="space-y-1 rounded-xl bg-emerald-50 p-3 text-sm text-slate-700 dark:bg-emerald-950/45 dark:text-slate-200">
      {available ? (
        <>
          <label className="flex items-center gap-2 font-semibold">
            <input type="checkbox" checked={selected} onChange={(event) => onChange(event.target.checked)} />
            Use Gemini coaching
          </label>
          <p>{dataDescription} Leave this unchecked to practice locally. Omit confidential details.</p>
        </>
      ) : <p>Local mode is available on this device. Gemini coaching requires a Firebase sign-in.</p>}
    </div>
  );
}

export async function requestCoaching<T>(payload: object): Promise<T> {
  const response = await authenticatedFetch('/api/ai/coach', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(30_000),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Gemini coaching is unavailable.');
  return data.result as T;
}
