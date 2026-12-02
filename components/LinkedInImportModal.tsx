'use client';

import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { FileUp, X } from 'lucide-react';
import { parseLinkedInInput, SYNTHETIC_LINKEDIN_EXPORT_TEXT, type LinkedInParseResult } from '@/lib/linkedin-parser';
import { readFirebaseLinkedInProfile } from '@/lib/linkedin-firebase';
import type { LinkedInProfileFields } from '@/lib/linkedin-profile';
import { buildLinkedInResume } from '@/lib/linkedin-resume';
import { RESUME_TEMPLATES, type ResumeDocument, type TemplateId } from '@/lib/resume-engine';
import { isValidEmailAddress } from '@/lib/security-utils';

interface LinkedInImportModalProps {
  existingResume: ResumeDocument;
  firebaseUid?: string;
  onImportComplete: (resume: ResumeDocument, mode: 'create' | 'replace') => void;
  onClose: () => void;
}

const textLimit = 24_000;
const fileLimit = 8 * 1024 * 1024;
const field = 'mt-1 block w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-[16px] sm:text-sm';
const button = 'inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm font-semibold hover:bg-slate-50 disabled:opacity-50';
const primary = 'border-slate-900 bg-slate-900 text-white hover:bg-slate-800';
type Review = { fields: LinkedInProfileFields & { summary: string }; exported?: LinkedInParseResult };

export function LinkedInImportModal({ existingResume, firebaseUid, onImportComplete, onClose }: LinkedInImportModalProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const reviewHeading = useRef<HTMLHeadingElement>(null);
  const [rawText, setRawText] = useState('');
  const [review, setReview] = useState<Review | null>(null);
  const [busy, setBusy] = useState<'firebase' | 'file' | null>(null);
  const [message, setMessage] = useState('');
  const [importMode, setImportMode] = useState<'create' | 'replace'>('create');
  const [templateId, setTemplateId] = useState<TemplateId>('swiss-minimal');
  const [acceptedPolishes, setAcceptedPolishes] = useState<Record<string, boolean>>({});

  useEffect(() => { dialog.current?.showModal(); }, []);
  const reviewing = Boolean(review);
  useEffect(() => {
    if (reviewing) reviewHeading.current?.focus();
  }, [reviewing]);

  function showReview(fields: Review['fields'], exported?: LinkedInParseResult) {
    setTemplateId(exported?.recommendedTemplates[0] ?? 'swiss-minimal');
    setImportMode('create');
    setAcceptedPolishes({});
    setMessage('');
    setReview({ fields, exported });
  }

  async function connect() {
    if (!firebaseUid) return;
    setMessage('');
    setBusy('firebase');
    try {
      const fields = await readFirebaseLinkedInProfile(firebaseUid);
      showReview({ ...fields, summary: '' });
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to connect to LinkedIn.');
    } finally {
      setBusy(null);
    }
  }

  function parseText(text: string) {
    const result = parseLinkedInInput(text);
    if (!result.ok) {
      setMessage(result.error || 'Could not read the profile export.');
      return;
    }
    const { fullName, headline, email, summary } = result.candidate;
    showReview({ fullName, headline, email, summary }, result);
  }

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (file.size > fileLimit || !/\.(pdf|docx|txt)$/i.test(file.name)) {
      setMessage('Choose a PDF, DOCX or TXT file up to 8 MB.');
      return;
    }
    setMessage('');
    setBusy('file');
    try {
      let text: string;
      if (/\.pdf$/i.test(file.name)) {
        const { parsePdfResume } = await import('@/lib/parsing/pdf-parser');
        const result = await parsePdfResume(await file.arrayBuffer());
        if (!result.ok) throw new Error(result.error);
        text = result.rawText;
      } else if (/\.docx$/i.test(file.name)) {
        const { parseDocxResume } = await import('@/lib/parsing/docx-parser');
        const result = await parseDocxResume(await file.arrayBuffer());
        if (!result.ok) throw new Error(result.error);
        text = result.rawText;
      } else {
        text = await file.text();
      }
      if (text.length > textLimit) throw new Error('The export is too long. Paste the relevant sections below.');
      setRawText(text);
      parseText(text);
    } catch (error) {
      setMessage(error instanceof Error && error.message ? error.message : 'Could not read that file.');
    } finally {
      setBusy(null);
    }
  }

  function save() {
    if (!review) return;
    const email = review.fields.email.trim();
    if (email && !isValidEmailAddress(email)) {
      setMessage('Check the email address before saving.');
      return;
    }
    const existing = importMode === 'replace' ? existingResume : undefined;
    if (!existing && !review.fields.fullName.trim()) {
      setMessage('Enter a name for the new résumé.');
      return;
    }
    const resume = buildLinkedInResume({
      id: existing?.id ?? `res-li-${crypto.randomUUID()}`,
      fields: review.fields,
      exported: review.exported,
      templateId,
      existing,
      acceptedPolishes,
    });
    onImportComplete(resume, importMode);
  }

  return (
    <dialog ref={dialog} onCancel={(event) => { event.preventDefault(); onClose(); }} aria-labelledby="linkedin-import-title"
      className="fixed inset-0 mx-auto mb-0 mt-auto w-full max-w-2xl max-h-[calc(100dvh-1rem)] flex-col overflow-hidden rounded-t-2xl bg-white text-slate-900 shadow-2xl backdrop:bg-slate-950/60 open:flex sm:my-auto sm:max-h-[88dvh] sm:w-[calc(100%-2rem)] sm:rounded-2xl">
      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-200 px-4 py-2.5 sm:px-5">
        <h2 id="linkedin-import-title" className="font-serif text-lg font-bold">Import from LinkedIn</h2>
        <button type="button" onClick={onClose} aria-label="Close LinkedIn import" className="grid size-9 place-items-center rounded-lg hover:bg-slate-100">
          <X size={19} aria-hidden="true" />
        </button>
      </header>

      <div className="min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-5">
        {!review ? (
          <div className="space-y-4">
            <section className="rounded-xl border border-slate-200 p-3">
              <h3 className="font-semibold">Connect your account</h3>
              <p className="mt-1 text-sm text-slate-600">Firebase links LinkedIn to your current workspace. Review the profile fields LinkedIn shares, such as your name and email.</p>
              {firebaseUid ? (
                <button className={`mt-2 ${button} ${primary}`} type="button" onClick={() => void connect()} disabled={Boolean(busy)}>
                  {busy === 'firebase' ? 'Connecting…' : 'Connect LinkedIn'}
                </button>
              ) : <p className="mt-2 text-sm font-medium">Sign in with Firebase to connect an account.</p>}
            </section>

            <section className="space-y-2">
              <h3 className="font-semibold">Import your work and education</h3>
              <p className="text-sm text-slate-600">Upload a LinkedIn profile export (PDF, DOCX or TXT) or paste its text. Choose Load sample to try a fictional profile.</p>
              <div className="flex flex-wrap items-center gap-2">
                <label className={`${button} cursor-pointer focus-within:outline-2 focus-within:outline-offset-2`}>
                  <FileUp size={16} aria-hidden="true" />
                  {busy === 'file' ? 'Reading file…' : 'Choose file'}
                  <input type="file" accept=".pdf,.docx,.txt" disabled={Boolean(busy)} onChange={upload} className="sr-only" />
                </label>
                <button className={button} type="button" disabled={Boolean(busy)} onClick={() => { setRawText(SYNTHETIC_LINKEDIN_EXPORT_TEXT); setMessage(''); }}>Load sample</button>
              </div>
              <label className="block text-sm font-medium">Profile export text
                <textarea className={field} rows={4} maxLength={textLimit} value={rawText} disabled={Boolean(busy)} onChange={(event) => setRawText(event.target.value)} />
              </label>
              <button className={button} type="button" disabled={Boolean(busy) || !rawText.trim()} onClick={() => parseText(rawText)}>Review export</button>
            </section>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 ref={reviewHeading} tabIndex={-1} className="font-semibold">Review imported details</h3>
              <button className={button} type="button" onClick={() => { setReview(null); setMessage(''); }}>Back</button>
            </div>
            <p className="text-sm text-slate-600">
              {review.exported ? 'Review the fields extracted from your export before saving.' : 'Source: LinkedIn via Firebase. You can add work and education in the résumé editor or import a profile export.'}
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              {([['fullName', 'Full name', 120], ['headline', 'Headline', 160], ['email', 'Email', 254]] as const).map(([key, label, limit]) => (
                <label key={key} className="text-sm font-medium">{label}
                  <input type={key === 'email' ? 'email' : 'text'} className={field} maxLength={limit} value={review.fields[key]}
                    onChange={(event) => setReview({ ...review, fields: { ...review.fields, [key]: event.target.value } })} />
                </label>
              ))}
              <label className="text-sm font-medium">Save to
                <select className={field} value={importMode} onChange={(event) => setImportMode(event.target.value === 'replace' ? 'replace' : 'create')}>
                  <option value="create">New résumé</option>
                  <option value="replace">Active résumé</option>
                </select>
              </label>
              {importMode === 'create' && (
                <label className="text-sm font-medium">Template
                  <select className={field} value={templateId} onChange={(event) => setTemplateId(event.target.value as TemplateId)}>
                    {RESUME_TEMPLATES.map((template) => <option key={template.id} value={template.id}>{template.name}</option>)}
                  </select>
                </label>
              )}
            </div>
            {importMode === 'replace' && <p className="text-sm text-slate-600">Fields absent from the import keep their existing values.</p>}

            {review.exported && (
              <>
                <label className="block text-sm font-medium">Summary
                  <textarea className={field} rows={3} value={review.fields.summary} maxLength={textLimit}
                    onChange={(event) => setReview({ ...review, fields: { ...review.fields, summary: event.target.value } })} />
                </label>
                <details className="rounded-xl border border-slate-200 p-3 text-sm">
                  <summary className="cursor-pointer font-semibold">Review extracted sections and source lines</summary>
                  <p className="mt-2">{review.exported.candidate.experience.length} work entries · {review.exported.candidate.education.length} education entries · {review.exported.candidate.skills.length} skills</p>
                  <ul className="mt-2 max-h-44 space-y-1 overflow-y-auto text-slate-600">
                    {review.exported.provenance.map((item, index) => <li key={index} className="break-words">{item.field} · {item.sourceLine}{item.confidence === 'uncertain' ? ' · Check this field' : ''}</li>)}
                  </ul>
                </details>
                {review.exported.aiSuggestedPolishes.map((item) => item.suggestedWording !== item.originalFact && (
                  <label key={item.id} className="flex items-start gap-2 rounded-lg bg-slate-50 p-2.5 text-sm">
                    <input type="checkbox" className="mt-1" checked={Boolean(acceptedPolishes[item.id])}
                      onChange={(event) => setAcceptedPolishes({ ...acceptedPolishes, [item.id]: event.target.checked })} />
                    <span><strong>Use suggested wording</strong><br />{item.suggestedWording}</span>
                  </label>
                ))}
              </>
            )}
          </div>
        )}
        {message && <p role="alert" className="mt-3 rounded-lg bg-red-50 p-2 text-sm text-red-800">{message}</p>}
      </div>
      {review && (
        <footer className="flex shrink-0 flex-wrap justify-end gap-2 border-t border-slate-200 px-4 py-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] sm:px-5">
          <button className={button} type="button" onClick={onClose}>Cancel</button>
          <button className={`${button} ${primary}`} type="button" onClick={save}>Save résumé</button>
        </footer>
      )}
    </dialog>
  );
}
