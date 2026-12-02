import Link from 'next/link';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { PublicShell } from '@/components/public/PublicShell';
import { StudentToolkit } from '@/components/public/StudentToolkit';

export const metadata = {
  title: 'Student Toolkit | ResumeBuilderAI',
  description: 'Write resume bullets from coursework and projects, and review internship postings for application details.',
};

export default function StudentToolkitPage() {
  return (
    <PublicShell page="student">
      <div className="rb-width rb-page">
        <div className="rb-page-intro">
          <h1>Student toolkit</h1>
          <p>Turn coursework and projects into resume evidence, then check the details that matter before applying for an internship.</p>
          <div className="rb-local-note"><ShieldCheck size={17} aria-hidden="true" /> Your draft and pasted posting stay in this tab.</div>
          <nav className="rb-section-nav" aria-label="Student tools">
            <a href="#evidence-builder">Project bullet builder</a>
            <a href="#posting-brief">Internship posting brief</a>
          </nav>
        </div>
        <StudentToolkit />
        <div className="rb-after-panel">
          <Link href="/dashboard?tab=editor" prefetch={false}>Open the resume editor <ArrowRight size={17} aria-hidden="true" /></Link>
          <Link href="/career-planner" prefetch={false}>Find career paths from your projects <ArrowRight size={17} aria-hidden="true" /></Link>
          <Link href="/ats-checker">Check resume keywords <ArrowRight size={17} aria-hidden="true" /></Link>
        </div>
      </div>
    </PublicShell>
  );
}
