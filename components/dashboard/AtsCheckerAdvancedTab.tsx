'use client';

import { aiFetch } from '@/lib/authenticated-fetch';
import { findResumeEvidence } from '@/lib/resume-evidence';

import React, { useDeferredValue, useMemo, useState } from 'react';
import {
  ShieldCheck,
  Search,
  Upload,
  FileText,
  AlertTriangle,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  TrendingUp,
  FileUp,
  X,
  ExternalLink,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  ResumeDocument,
  calculateAtsScore,
} from '@/lib/resume-engine';

interface AtsCheckerAdvancedTabProps {
  resumes: ResumeDocument[];
  activeResume: ResumeDocument;
  initialJobDescription: string;
  onSelectResume: (id: string) => void;
  onOpenEditorSection: (section: string) => void;
  isDark?: boolean;
}

export function AtsCheckerAdvancedTab({
  resumes,
  activeResume,
  initialJobDescription,
  onSelectResume,
  onOpenEditorSection,
  isDark,
}: AtsCheckerAdvancedTabProps) {
  // Input method states
  const [inputMode, setInputMode] = useState<'saved' | 'upload'>('saved');
  const [jobDescription, setJobDescription] = useState(initialJobDescription);

  // Upload state
  const [uploadedResume, setUploadedResume] = useState<ResumeDocument | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isParsingUpload, setIsParsingUpload] = useState(false);

  const currentTargetResume = inputMode === 'upload' && uploadedResume ? uploadedResume : activeResume;
  const hasTarget = inputMode === 'saved' || uploadedResume !== null;
  const currentJd = jobDescription.trim();
  const deferredJd = useDeferredValue(currentJd);
  const atsReport = useMemo(
    () => calculateAtsScore(currentTargetResume, deferredJd),
    [currentTargetResume, deferredJd]
  );

  const rankedEvidence = useMemo(
    () => hasTarget && deferredJd ? findResumeEvidence(currentTargetResume, deferredJd) : [],
    [currentTargetResume, deferredJd, hasTarget],
  );

  // AI Tailor State
  const [isAiTailoring, setIsAiTailoring] = useState(false);
  const [aiTailorResult, setAiTailorResult] = useState<{
    tailoredSummary: string;
    matchedKeywords: string[];
    missingKeywords: string[];
    fitScore: number;
    alignmentAdvice: string;
  } | null>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    e.target.value = '';
    setIsParsingUpload(true);
    setUploadedResume(null);
    setUploadError(null);
    setAiTailorResult(null);

    try {
      let rawText = '';
      if (file.name.toLowerCase().endsWith('.pdf')) {
        const { parsePdfResume } = await import('@/lib/parsing/pdf-parser');
        const res = await parsePdfResume(await file.arrayBuffer());
        if (!res.ok) throw new Error(res.error || 'Failed to extract text from PDF');
        rawText = res.rawText;
      } else if (file.name.toLowerCase().endsWith('.docx')) {
        const { parseDocxResume } = await import('@/lib/parsing/docx-parser');
        const res = await parseDocxResume(await file.arrayBuffer());
        if (!res.ok) throw new Error(res.error || 'Failed to extract text from DOCX');
        rawText = res.rawText;
      } else {
        rawText = await file.text();
      }

      const { parseLinkedInInput } = await import('@/lib/linkedin-parser');
      const parsed = parseLinkedInInput(rawText);
      if (parsed.ok) {
        const doc: ResumeDocument = {
          id: `upload-${Date.now()}`,
          title: `Uploaded: ${file.name}`,
          updatedAt: new Date().toISOString(),
          templateId: 'harvard-classic',
          themeColor: 'slate',
          fontFamily: 'sans',
          fontSize: 'standard',
          atsScore: 0,
          personalInfo: {
            fullName: parsed.candidate.fullName,
            jobTitle: parsed.candidate.headline,
            email: parsed.candidate.email,
            phone: parsed.candidate.phone,
            location: parsed.candidate.location,
            website: parsed.candidate.website,
            summary: parsed.candidate.summary,
          },
          skills: parsed.candidate.skills,
          experience: parsed.candidate.experience,
          education: parsed.candidate.education,
          projects: parsed.candidate.projects,
          certifications: parsed.candidate.certifications,
          languages: parsed.candidate.languages,
          volunteering: parsed.candidate.volunteering,
          awards: parsed.candidate.awards,
          strengths: [],
        };
        setUploadedResume(doc);
      } else {
        setUploadError(parsed.error || 'Could not parse resume data.');
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'File upload failed');
    } finally {
      setIsParsingUpload(false);
    }
  };

  const handleRunAiTailoring = async () => {
    setIsAiTailoring(true);
    try {
      const res = await aiFetch('/api/ai/resume', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'tailor_resume',
          resume: currentTargetResume,
          jobDescription: currentJd,
          targetRole: currentTargetResume.personalInfo.jobTitle,
          targetCompany: 'Target Employer',
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setAiTailorResult(data);
      }
    } catch (err) {
      console.error('AI Tailoring error:', err);
    } finally {
      setIsAiTailoring(false);
    }
  };

  const experienceBulletCount = currentTargetResume.experience.reduce((acc, exp) => acc + (exp.bullets ? exp.bullets.length : 0), 0);
  const checks = [
    { name: '1. Contact Details', pass: Boolean(currentTargetResume.personalInfo.email && currentTargetResume.personalInfo.phone), detail: 'Checks for an email address and phone number' },
    { name: '2. Section Completeness', pass: (currentTargetResume.experience.length > 0 || Boolean(currentTargetResume.projects?.length)) && currentTargetResume.skills.length > 0, detail: 'Checks for skills plus work or project experience' },
    { name: '3. Resume Headline', pass: Boolean(currentTargetResume.personalInfo.jobTitle), detail: currentTargetResume.personalInfo.jobTitle || 'Missing title' },
    { name: '4. Keyword Matching', pass: atsReport.matchedKeywords.length >= 3, detail: `${atsReport.matchedKeywords.length} matching keywords detected` },
    { name: '5. Technical Skills', pass: currentTargetResume.skills.length >= 5, detail: `${currentTargetResume.skills.length} categorized skills` },
    { name: '6. Work History Entries', pass: currentTargetResume.experience.length >= 2, detail: `${currentTargetResume.experience.length} career positions` },
    { name: '7. Measurable Achievements', pass: (atsReport.sectionScores?.impact ?? 0) >= 70, detail: `Metrics density: ${atsReport.sectionScores?.impact ?? 0}%` },
    { name: '8. Work Experience Bullets', pass: experienceBulletCount >= 4, detail: `${experienceBulletCount} experience bullets` },
    { name: '9. Summary Length', pass: (atsReport.sectionScores?.readability ?? 0) >= 90, detail: 'Checks whether the summary is 50–450 characters long' },
    { name: '10. Date Consistency', pass: (atsReport.sectionScores?.dateConsistency ?? 0) >= 80, detail: `Chronology score: ${atsReport.sectionScores?.dateConsistency ?? 0}%` },
    { name: '11. Core Section Completion', pass: (atsReport.sectionScores?.formatting ?? 0) >= 75, detail: `Completion score: ${atsReport.sectionScores?.formatting ?? 0}%` },
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      {/* Header bar with Independent Heuristic Disclaimer */}
      <div
        className={`p-3.5 sm:p-8 rounded-2xl border shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
          isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90'
        }`}
      >
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-[#FF5A4E] uppercase tracking-wider">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Independent Heuristic Audit</span>
          </div>
          <h1
            className={`font-serif text-2xl sm:text-3xl font-bold tracking-tight mt-1 ${
              isDark ? 'text-white' : 'text-slate-900'
            }`}
          >
            Advanced ATS Analysis & Optimization
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-2xl leading-relaxed">
            Review the workspace’s resume checks and keyword vocabulary against a target role. For uploaded files, the checks use extracted text and fields.
            <span className="block mt-1 text-[11px] text-amber-700 dark:text-amber-400 font-medium">
              * Independent diagnostic disclaimer: This tool provides transparent heuristic analysis and does not claim or guarantee passing any employer&apos;s proprietary ATS filter.
            </span>
          </p>
        </div>

        <div className="text-right self-start sm:self-auto shrink-0">
          <div className="text-[11px] font-mono text-slate-400 uppercase">
            Heuristic Score
          </div>
          <div className="font-mono font-bold text-3xl sm:text-4xl text-emerald-600">
            {hasTarget ? `${atsReport.overallScore}/100` : '—'}
          </div>
        </div>
      </div>

      {/* Input Selection Strip */}
      <div
        className={`flex flex-col gap-2.5 rounded-xl border p-3 sm:flex-row sm:items-center sm:justify-between sm:p-5 ${
          isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
        }`}
      >
        <div className="flex items-center gap-2">
          <span className="sr-only sm:not-sr-only sm:text-xs sm:font-bold sm:text-slate-500">Resume source</span>
          <div className="inline-flex flex-wrap items-center gap-0.5 rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800">
            <button
              type="button"
              aria-pressed={inputMode === 'saved'}
              onClick={() => {
                setInputMode('saved');
                setUploadedResume(null);
                setUploadError(null);
                setAiTailorResult(null);
              }}
              className={`min-h-9 rounded-lg px-2.5 py-1.5 text-sm font-semibold transition sm:text-xs ${
                inputMode === 'saved' ? 'bg-white dark:bg-slate-700 shadow-2xs text-[#FF5A4E]' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Saved Resume
            </button>
            <button
              type="button"
              onClick={() => { setInputMode('upload'); setAiTailorResult(null); }}
              aria-pressed={inputMode === 'upload'}
              className={`min-h-9 rounded-lg px-2.5 py-1.5 text-sm font-semibold transition sm:text-xs ${
                inputMode === 'upload' ? 'bg-white dark:bg-slate-700 shadow-2xs text-[#FF5A4E]' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Upload PDF, DOCX or TXT
            </button>
          </div>
        </div>

        {inputMode === 'saved' ? (
          <div className="flex items-center gap-2">
            <label htmlFor="ats-resume-select" className="sr-only">Target résumé</label>
            <select
              id="ats-resume-select"
              value={activeResume.id}
              onChange={(e) => onSelectResume(e.target.value)}
              className={`max-w-full min-h-10 rounded-lg border px-2.5 py-1.5 text-base font-semibold sm:text-xs ${
                isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'
              }`}
            >
              {resumes.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.title} ({r.templateId})
                </option>
              ))}
            </select>
          </div>
        ) : (
          <label className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shadow-2xs transition self-start sm:self-auto">
            <FileUp className="w-4 h-4 text-[#FF5A4E]" />
            <span>{isParsingUpload ? 'Parsing File...' : 'Select PDF, DOCX or TXT'}</span>
            <input
              type="file"
              accept=".pdf,.docx,.txt"
              onChange={handleFileUpload}
              disabled={isParsingUpload}
              className="sr-only"
            />
          </label>
        )}
      </div>

      {uploadError && (
        <div className="p-3.5 rounded-2xl bg-red-50 dark:bg-red-950/30 border border-red-200 text-xs text-red-700 dark:text-red-300">
          {uploadError}
        </div>
      )}

      {!hasTarget && !uploadError && <p className="text-sm text-slate-600 dark:text-slate-300" role="status">Select a resume file to see its report.</p>}
      {hasTarget && <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: 13-Point Audit Grid & Recommendations */}
        <div className="lg:col-span-7 space-y-6">
          {/* 13 Point Evaluation Matrix */}
          <div
            className={`p-3.5 sm:p-6 rounded-2xl border shadow-xs space-y-4 ${
              isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90'
            }`}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3
                className={`font-serif text-lg font-bold ${
                  isDark ? 'text-white' : 'text-slate-900'
                }`}
              >
                Resume checklist
              </h3>
              <span className="text-[11px] font-mono text-emerald-600 font-bold">
                {checks.filter((e) => e.pass).length}/{checks.length} checks met
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {checks.map((item, idx) => (
                <div
                  key={idx}
                  className={`p-3 rounded-xl border flex items-start gap-2.5 ${
                    item.pass
                      ? isDark
                        ? 'bg-emerald-950/20 border-emerald-900/60'
                        : 'bg-emerald-50/50 border-emerald-200/70'
                      : isDark
                      ? 'bg-amber-950/20 border-amber-900/60'
                      : 'bg-amber-50/50 border-amber-200/70'
                  }`}
                >
                  {item.pass ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0">
                    <div
                      className={`text-xs font-bold ${
                        item.pass ? 'text-emerald-900 dark:text-emerald-200' : 'text-amber-900 dark:text-amber-200'
                      }`}
                    >
                      {item.name}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate mt-0.5">
                      {item.detail}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Actionable Recommendations with Direct Section Jump */}
          <div
            className={`p-3.5 sm:p-6 rounded-2xl border shadow-xs space-y-4 ${
              isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90'
            }`}
          >
            <h3
              className={`font-serif text-lg font-bold ${
                isDark ? 'text-white' : 'text-slate-900'
              }`}
            >
              Prioritized Improvement Plan
            </h3>

            <div className="space-y-3">
              {atsReport.findings.map((f, i) => (
                <div
                  key={i}
                  className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    isDark ? 'bg-slate-800/60 border-slate-700' : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          f.severity === 'critical'
                            ? 'bg-red-500'
                            : f.severity === 'warning'
                            ? 'bg-amber-500'
                            : 'bg-emerald-500'
                        }`}
                      />
                      <span>{f.category}: {f.message}</span>
                    </div>
                    <p className="text-xs text-slate-500 leading-relaxed">
                      {f.recommendation}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      const lower = f.category.toLowerCase();
                      const sectionKey = lower.includes('skill')
                        ? 'skills'
                        : lower.includes('exp')
                        ? 'experience'
                        : 'summary';
                      onOpenEditorSection(sectionKey);
                    }}
                    className="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-[#FF5A4E] text-white text-xs font-semibold inline-flex items-center gap-1 transition shrink-0 self-start sm:self-auto"
                  >
                    <span>Edit Section</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Job Description Matching & AI Tailoring */}
        <div className="lg:col-span-5 space-y-6">
          <div
            className={`p-3.5 sm:p-6 rounded-2xl border shadow-xs space-y-5 ${
              isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90'
            }`}
          >
            <h3
              className={`font-serif text-lg font-bold ${
                isDark ? 'text-white' : 'text-slate-900'
              }`}
            >
              Side-by-Side Target Job Matching
            </h3>

            <div>
              <label htmlFor="workspace-job-description" className="block text-xs font-semibold text-slate-500 mb-1">
                Target job description
              </label>
              <textarea
                id="workspace-job-description"
                value={jobDescription}
                onChange={(e) => { setJobDescription(e.target.value); setAiTailorResult(null); }}
                rows={6}
                placeholder="Paste the job description or core requirements here..."
                className={`w-full p-3.5 rounded-2xl border text-xs leading-relaxed focus:outline-none focus:border-[#FF5A4E] ${
                  isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                }`}
              />
            </div>

            <section aria-labelledby="ranked-evidence" className="space-y-2 border-y border-slate-200 py-3 dark:border-slate-700">
              <h4 id="ranked-evidence" className="font-semibold">Best-matching résumé evidence</h4>
              <p className="text-xs text-slate-600 dark:text-slate-300">BM25 ranks your entries by terms from the job description.</p>
              {rankedEvidence.length ? (
                <ul className="space-y-2">
                  {rankedEvidence.map(({ label, excerpt, terms, index }) => (
                    <li key={index} className="rounded-lg bg-slate-50 p-2.5 text-sm dark:bg-slate-800">
                      <p className="break-words font-semibold">{label}</p>
                      <blockquote className="mt-0.5 break-words text-slate-600 dark:text-slate-300">{excerpt}</blockquote>
                      <p className="mt-1 break-words text-xs text-emerald-800 dark:text-emerald-300">{terms.join(' · ')}</p>
                    </li>
                  ))}
                </ul>
              ) : <p className="text-xs text-slate-600 dark:text-slate-300">No entries match the terms available in this description.</p>}
            </section>

            {/* Keyword Comparison Pill Matrix */}
            <div className="space-y-3">
              <div>
                <div className="text-xs font-bold text-emerald-600 mb-1.5">
                  Matched Keywords ({atsReport.matchedKeywords.length})
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {atsReport.matchedKeywords.map((kw, idx) => (
                    <span
                      key={idx}
                      className="px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-[11px] font-mono font-medium"
                    >
                      {kw}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-xs font-bold text-amber-600 mb-1.5">
                  Missing High-Value Keywords ({atsReport.missingKeywords.length})
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {atsReport.missingKeywords.map((kw, idx) => (
                    <span
                      key={idx}
                      className="px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-700 dark:text-amber-300 text-[11px] font-mono font-medium"
                    >
                      {kw}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* AI Assistant Tailoring Button */}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                disabled={isAiTailoring}
                onClick={handleRunAiTailoring}
                className="w-full py-2.5 rounded-xl bg-[#FF5A4E] hover:bg-[#e8483c] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 shadow-2xs transition disabled:opacity-50"
              >
                {isAiTailoring ? (
                  <>
                    <Sparkles className="w-3.5 h-3.5 animate-spin" />
                    <span>Analyzing Alignment...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>AI Keyword Alignment & Fix</span>
                  </>
                )}
              </button>
            </div>

            {/* AI Tailoring Review */}
            {aiTailorResult && (
              <div className="p-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 space-y-2 animate-in fade-in">
                <div className="text-xs font-bold text-emerald-800 dark:text-emerald-200">
                  AI Tailored Summary Proposal
                </div>
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed font-sans">
                  {aiTailorResult.tailoredSummary}
                </p>
                <div className="text-[11px] text-emerald-700 dark:text-emerald-300 font-semibold pt-1">
                  Advice: {aiTailorResult.alignmentAdvice}
                </div>
              </div>
            )}
          </div>

          {/* Score methodology */}
          <div
            className={`p-3.5 sm:p-6 rounded-2xl border shadow-xs space-y-3 ${
              isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90'
            }`}
          >
            <h3 className="font-serif text-lg font-bold">How the score is calculated</h3>
            <p className="text-sm text-slate-600 dark:text-slate-300">Keyword match contributes 30%, quantified work bullets 28%, section completion 17%, date checks 13% and summary length 12%. The keyword component compares against a fixed vocabulary and uses a default set for descriptions with fewer than three recognised terms.</p>
          </div>
        </div>
      </div>}
    </div>
  );
}
