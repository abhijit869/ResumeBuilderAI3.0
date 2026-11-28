'use client';

import { useRef, useState } from 'react';
import { ClipboardCheck, Copy, FileSearch } from 'lucide-react';
import { composeEvidenceBullet, DOCUMENT_LIMIT, reviewPosting } from '@/lib/application-evidence';

const examplePosting = [
  'Software Engineering Intern — sample posting',
  'Applicants must be enrolled in a degree program and graduating between May 2027 and May 2028.',
  'This 12-week internship is hybrid in Bengaluru, with three office days each week.',
  'Apply by 15 January 2027 with a resume and portfolio link.',
].join('\n');

export function StudentToolkit() {
  const [action, setAction] = useState('');
  const [method, setMethod] = useState('');
  const [outcome, setOutcome] = useState('');
  const [copyStatus, setCopyStatus] = useState('');
  const [posting, setPosting] = useState('');
  const [brief, setBrief] = useState<ReturnType<typeof reviewPosting> | null>(null);
  const briefHeading = useRef<HTMLHeadingElement>(null);
  const bullet = composeEvidenceBullet(action, method, outcome);

  function loadBulletExample() {
    setAction('Built a dashboard to visualise campus shuttle wait times');
    setMethod('Python and SQL');
    setOutcome('Tested the filters against 120 records collected across three routes');
    setCopyStatus('');
  }

  async function copyBullet() {
    try {
      await navigator.clipboard.writeText(bullet);
      setCopyStatus('Copied. Paste this into your project or experience section.');
    } catch {
      setCopyStatus('Select the draft text and copy it manually.');
    }
  }

  return (
    <>
      <section className="rb-work-grid rb-tool-section" id="evidence-builder" aria-labelledby="evidence-heading">
        <div className="rb-panel">
          <div className="rb-panel-head">
            <h2 id="evidence-heading">Project bullet builder</h2>
            <button className="rb-text-button" type="button" onClick={loadBulletExample}>Load example</button>
          </div>
          <p className="rb-hint">Use a class project, club, volunteer role, hackathon or independent project.</p>
          <label htmlFor="evidence-action">What did you personally do?</label>
          <input id="evidence-action" maxLength={240} value={action} placeholder="Built a campus shuttle dashboard" onChange={(event) => { setAction(event.target.value); setCopyStatus(''); }} />
          <label htmlFor="evidence-method">How did you do it? <span className="rb-optional">Optional</span></label>
          <input id="evidence-method" maxLength={160} value={method} placeholder="Python and SQL" onChange={(event) => { setMethod(event.target.value); setCopyStatus(''); }} />
          <label htmlFor="evidence-outcome">What can you verify? <span className="rb-optional">Optional</span></label>
          <textarea id="evidence-outcome" rows={3} maxLength={260} value={outcome} placeholder="Tested the filters against 120 records" onChange={(event) => { setOutcome(event.target.value); setCopyStatus(''); }} />
        </div>
        <div className="rb-panel rb-results">
          <h3>Your draft bullet</h3>
          <p className="rb-draft">{bullet || 'Describe what you did to start your draft.'}</p>
          <button className="rb-button rb-button-light" type="button" onClick={copyBullet} disabled={!bullet}>
            Copy bullet <Copy size={17} aria-hidden="true" />
          </button>
          <p className="rb-copy-status" role="status">{copyStatus}</p>
          <div className="rb-inline-note"><ClipboardCheck size={19} aria-hidden="true" /><p>For a team project, name your own contribution. If you have no measured result, describe the deliverable or how you checked it.</p></div>
        </div>
      </section>

      <section className="rb-work-grid rb-tool-section" id="posting-brief" aria-labelledby="posting-heading">
        <form className="rb-panel" onSubmit={(event) => {
          event.preventDefault();
          if (!posting.trim()) return;
          setBrief(reviewPosting(posting));
          briefHeading.current?.focus();
        }}>
          <div className="rb-panel-head">
            <h2 id="posting-heading">Internship posting brief</h2>
            <button className="rb-text-button" type="button" onClick={() => { setPosting(examplePosting); setBrief(null); }}>Load example</button>
          </div>
          <p className="rb-hint">Find lines to verify before you invest time tailoring your resume.</p>
          <label htmlFor="posting-text">Internship posting</label>
          <p className="rb-hint" id="posting-hint">Paste the text and keep the original line breaks.</p>
          <textarea id="posting-text" rows={11} required maxLength={DOCUMENT_LIMIT} aria-describedby="posting-hint" value={posting} placeholder="Paste the internship posting…" onChange={(event) => { setPosting(event.target.value); setBrief(null); }} />
          <div className="rb-actions">
            <button className="rb-button" type="submit" disabled={!posting.trim()}>Review posting <FileSearch size={18} aria-hidden="true" /></button>
            <button className="rb-text-button" type="button" onClick={() => { setPosting(''); setBrief(null); }}>Clear</button>
          </div>
        </form>

        <div className="rb-panel rb-results">
          <h3 ref={briefHeading} tabIndex={-1}>Details to verify</h3>
          <div aria-live="polite">
            {brief ? (
              <ul className="rb-finding-list">
                {brief.map(({ label, question, matches, more }) => (
                  <li key={label}>
                    <div className="rb-finding-head"><strong>{label}</strong><span className={matches.length ? 'rb-status rb-status-found' : 'rb-status'}>{matches.length ? 'Review lines' : 'No line detected'}</span></div>
                    {matches.map(({ lineNumber, excerpt }) => <blockquote key={lineNumber}><span>Posting line {lineNumber}</span>{excerpt}</blockquote>)}
                    {!!more && <p className="rb-hint">Found {more} more {more === 1 ? 'line' : 'lines'} in the posting.</p>}
                    <p className="rb-hint">{question}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="rb-hint">Review a posting to see supporting lines and questions to ask about eligibility, deadlines, pay and application materials.</p>
            )}
          </div>
          <p className="rb-method-note">The brief looks for common wording. Read the full posting and confirm unclear details with the employer.</p>
        </div>
      </section>
    </>
  );
}
