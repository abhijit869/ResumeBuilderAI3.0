import Link from 'next/link';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { PublicShell } from '@/components/public/PublicShell';
import { RoleEvidenceChecker } from '@/components/public/RoleEvidenceChecker';

export const metadata = {
  title: 'ATS Role Check | ResumeBuilderAI',
  description: 'Compare your resume text with keywords from a job posting and see the supporting lines in your browser.',
};

export default function AtsCheckerPage() {
  return (
    <PublicShell page="ats">
      <div className="rb-width rb-page">
        <div className="rb-page-intro">
          <h1>ATS role check</h1>
          <p>See which terms from a job posting appear in your resume and where they appear.</p>
          <div className="rb-local-note"><ShieldCheck size={17} aria-hidden="true" /> Your text stays in this tab.</div>
        </div>
        <RoleEvidenceChecker />
        <div className="rb-after-panel">
          <Link href="/dashboard?tab=ats-checker" prefetch={false}>Use saved resumes or upload a file in the workspace <ArrowRight size={17} aria-hidden="true" /></Link>
          <Link href="/student-toolkit">Build evidence from a student project <ArrowRight size={17} aria-hidden="true" /></Link>
        </div>
      </div>
    </PublicShell>
  );
}
