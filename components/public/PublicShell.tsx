import Link from 'next/link';
import { ArrowUpRight, FileText } from 'lucide-react';
import type { ReactNode } from 'react';
import './public-workspace.css';

type PublicPage = 'home' | 'ats' | 'student' | 'workspace';

export function PublicShell({ page, children }: { page: PublicPage; children: ReactNode }) {
  return (
    <div className="rb-public">
      <a className="rb-skip" href="#main-content">Skip to content</a>
      <header className="rb-header">
        <div className="rb-width rb-header-inner">
          <Link className="rb-brand" href="/" aria-current={page === 'home' ? 'page' : undefined}>
            <span className="rb-mark"><FileText size={19} aria-hidden="true" /></span>
            <span>ResumeBuilder<span className="rb-brand-ai">AI</span></span>
          </Link>
          <nav className="rb-nav" aria-label="Main navigation">
            <Link href="/templates#templates-showcase-section" prefetch={false}>Templates</Link>
            <Link href="/ats-checker" aria-current={page === 'ats' ? 'page' : undefined}>ATS checker</Link>
            <Link href="/student-toolkit" aria-current={page === 'student' ? 'page' : undefined}>Student toolkit</Link>
          </nav>
          <Link className="rb-button rb-button-small" href="/dashboard" prefetch={false} aria-current={page === 'workspace' ? 'page' : undefined}>
            <span className="rb-workspace-label">Workspace</span>
            <ArrowUpRight size={17} aria-hidden="true" />
          </Link>
        </div>
      </header>
      <main id="main-content" tabIndex={-1}>{children}</main>
      <footer className="rb-footer">
        <div className="rb-width rb-footer-inner">
          <Link className="rb-brand" href="/"><span>ResumeBuilder<span className="rb-brand-ai">AI</span></span></Link>
          <span>Resume editing and application tools</span>
        </div>
      </footer>
    </div>
  );
}
