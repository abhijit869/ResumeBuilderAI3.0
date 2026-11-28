import Link from 'next/link';
import { ArrowRight, Check, ClipboardList, FileText, GraduationCap, ScanText, ShieldCheck } from 'lucide-react';
import { PublicShell } from '@/components/public/PublicShell';

const tools = [
  { title: 'Resume editor', description: 'Choose a template, organise your sections and export a PDF with selectable text.', href: '/dashboard?tab=editor', action: 'Open the editor', icon: FileText, color: 'mint' },
  { title: 'ATS role check', description: 'Compare a resume with a job posting and see the lines that support each keyword match.', href: '/ats-checker', action: 'Check a resume', icon: ScanText, color: 'blue' },
  { title: 'Student toolkit', description: 'Turn coursework and projects into resume evidence and check what an internship posting actually says.', href: '/student-toolkit', action: 'Explore student tools', icon: GraduationCap, color: 'peach' },
] as const;

export default function HomePage() {
  return (
    <PublicShell page="home">
      <section className="rb-width rb-hero">
        <div className="rb-hero-copy">
          <div className="rb-kicker"><span /> RESUMES, INTERNSHIPS &amp; JOB APPLICATIONS</div>
          <h1>Show what<br />you can <em>do.</em></h1>
          <p>Build a resume from your real work, see how it lines up with a job posting, and know what to verify before you apply.</p>
          <div className="rb-actions">
            <Link className="rb-button" href="/dashboard?tab=editor" prefetch={false}>
              Build my resume <ArrowRight size={18} aria-hidden="true" />
            </Link>
            <Link className="rb-button rb-button-light" href="/ats-checker">
              Check a resume <ScanText size={19} aria-hidden="true" />
            </Link>
          </div>
          <div className="rb-local-note"><ShieldCheck size={17} aria-hidden="true" /> Try the checker and student tools in your browser, with no account.</div>
        </div>

        <div className="rb-preview">
          <div className="rb-preview-head"><FileText size={17} aria-hidden="true" /> Resume preview <span>Example</span></div>
          <div className="rb-preview-paper">
            <p className="rb-preview-name">Asha Mehta</p>
            <p className="rb-preview-role">Computer Science Student</p>
            <div className="rb-preview-rule" />
            <p className="rb-preview-label">PROJECT EXPERIENCE</p>
            <p className="rb-preview-project">Campus Shuttle Dashboard</p>
            <p className="rb-preview-description">Built a Python dashboard to visualise shuttle wait times. Tested the filters against 120 records collected across three routes.</p>
            <p className="rb-preview-label">SKILLS</p>
            <p className="rb-preview-description">Python · SQL · Data visualisation</p>
          </div>
          <div className="rb-preview-evidence">
            <div className="rb-preview-check"><Check size={17} aria-hidden="true" /></div>
            <div><strong>Python found in the project</strong><span>Campus Shuttle Dashboard</span></div>
            <span className="rb-preview-matched">Match</span>
          </div>
        </div>
      </section>

      <section className="rb-card-band" aria-labelledby="tools-heading">
        <div className="rb-width">
          <h2 id="tools-heading">What are you working on?</h2>
          <div className="rb-tools">
            {tools.map(({ title, description, href, action, icon: Icon, color }) => (
              <Link key={title} className="rb-tool-card" href={href} prefetch={false}>
                <span className={`rb-tool-icon rb-${color}`}><Icon size={24} aria-hidden="true" /></span>
                <h3>{title}</h3>
                <p>{description}</p>
                <span className="rb-card-link">{action} <ArrowRight size={17} aria-hidden="true" /></span>
              </Link>
            ))}
          </div>
          <div className="rb-student-note">
            <ClipboardList size={23} aria-hidden="true" />
            <div><h3>Applying for your first internship?</h3><p>Find mentions of graduation dates, availability, pay and application materials in the posting before you start tailoring.</p></div>
            <Link href="/student-toolkit#posting-brief">Open posting brief <ArrowRight size={17} aria-hidden="true" /></Link>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
