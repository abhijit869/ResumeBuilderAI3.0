'use client';

import { useRef, useState } from 'react';
import { Check, ScanText } from 'lucide-react';
import { checkRoleEvidence, DOCUMENT_LIMIT, KEYWORD_INPUT_LIMIT } from '@/lib/application-evidence';

const exampleResume = 'Campus Shuttle Dashboard\nBuilt a Python dashboard and wrote SQL queries to visualise shuttle wait times.\nTested filters against 120 records collected across three routes.';
const exampleTerms = 'Python\nSQL\nData visualisation\nGit';

export function RoleEvidenceChecker() {
  const [resume, setResume] = useState('');
  const [keywords, setKeywords] = useState('');
  const [result, setResult] = useState<ReturnType<typeof checkRoleEvidence> | null>(null);
  const [error, setError] = useState('');
  const outputHeading = useRef<HTMLHeadingElement>(null);
  const matched = result?.filter(({ evidence }) => evidence).length ?? 0;

  function updateInputs(nextResume: string, nextKeywords: string) {
    setResume(nextResume);
    setKeywords(nextKeywords);
    setResult(null);
    setError('');
  }

  return (
    <div className="rb-work-grid">
      <form className="rb-panel" onSubmit={(event) => {
        event.preventDefault();
        if (!resume.trim()) {
          setError('Paste some resume text to check.');
          return;
        }
        const next = checkRoleEvidence(resume, keywords);
        if (!next.length) {
          setError('Enter at least one keyword or phrase made up of letters or numbers.');
          return;
        }
        setResult(next);
        outputHeading.current?.focus();
      }}>
        <div className="rb-panel-head">
          <h2>Resume and target keywords</h2>
          <button className="rb-text-button" type="button" onClick={() => updateInputs(exampleResume, exampleTerms)}>Load example</button>
        </div>
        <label htmlFor="resume-text">Resume text</label>
        <p id="resume-hint" className="rb-hint">Copy the text from your exported resume.</p>
        <textarea id="resume-text" rows={8} maxLength={DOCUMENT_LIMIT} required value={resume} aria-describedby="resume-hint" placeholder="Paste your resume text…" onChange={(event) => updateInputs(event.target.value, keywords)} />
        <label htmlFor="role-keywords">Keywords from the job posting</label>
        <p id="keyword-hint" className="rb-hint">Enter the skills or phrases you want to check, one per line or separated by commas.</p>
        <textarea id="role-keywords" rows={4} maxLength={KEYWORD_INPUT_LIMIT} required value={keywords} aria-describedby="keyword-hint" placeholder={'Python\nData visualisation\nGit'} onChange={(event) => updateInputs(resume, event.target.value)} />
        {error && <p className="rb-form-error" role="alert">{error}</p>}
        <div className="rb-actions">
          <button className="rb-button" type="submit">Check role evidence <ScanText size={18} aria-hidden="true" /></button>
          <button className="rb-text-button" type="button" onClick={() => updateInputs('', '')}>Clear</button>
        </div>
      </form>

      <section className="rb-panel rb-results" aria-labelledby="role-evidence-heading">
        <h2 id="role-evidence-heading" ref={outputHeading} tabIndex={-1}>Role evidence</h2>
        <div aria-live="polite">
          {result ? (
            <>
              <div className="rb-score"><strong>{matched}<span> / {result.length}</span></strong><span>keywords found</span></div>
              <progress value={matched} max={result.length} aria-label="Exact keyword coverage" />
              <ul className="rb-finding-list">
                {result.map(({ keyword, evidence }) => (
                  <li key={keyword}>
                    <div className="rb-finding-head"><strong>{keyword}</strong><span className={evidence ? 'rb-status rb-status-found' : 'rb-status'}>{evidence && <Check size={14} aria-hidden="true" />}{evidence ? 'Found' : 'No exact match'}</span></div>
                    {evidence && <blockquote><span>Resume line {evidence.lineNumber}</span>{evidence.line}</blockquote>}
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="rb-hint">Run the check to see the first supporting resume line for each match.</p>
          )}
        </div>
        <p className="rb-method-note">Coverage counts exact words and phrases, ignoring case. Review synonyms and related experience yourself, and add a skill only if you can support it. An employer’s ATS may parse and rank documents differently.</p>
      </section>
    </div>
  );
}
