import type { ResumeDocument } from './resume-engine';
import { rankBm25, rankingTerms } from './text-ranking';

export function findResumeEvidence(resume: ResumeDocument, jobDescription: string) {
  const entries = [
    { label: 'Summary', text: resume.personalInfo.summary },
    ...resume.experience.flatMap((entry) => entry.bullets.map((text) => ({
      label: entry.role || entry.company || 'Experience',
      text,
    }))),
    ...(resume.projects ?? []).map(({ name, description }) => ({
      label: name || 'Project', text: description,
    })),
    ...resume.education.map(({ degree, details }) => ({
      label: degree || 'Education', text: details || degree,
    })),
    { label: 'Skills', text: resume.skills.map(({ name }) => name).join(', ') },
  ].filter(({ text }) => text.trim()).slice(0, 200).map((entry) => ({ ...entry, text: entry.text.slice(0, 1600) }));

  return rankBm25(jobDescription.slice(0, 24_000), entries.map(({ text }) => text)).slice(0, 4)
    .map(({ index, terms }) => {
      const entry = entries[index];
      const topTerm = terms[0];
      const fragments = entry.text.split(/\n|(?<=[.!?])\s+/);
      const fragment = fragments.find((part) => rankingTerms(part).includes(topTerm)) ?? entry.text;
      const offset = Math.max(0, fragment.toLowerCase().indexOf(topTerm) - 60);
      const excerpt = fragment.slice(offset, offset + 260).trim();
      return {
        label: entry.label,
        terms: terms.slice(0, 6),
        excerpt: `${offset ? '…' : ''}${excerpt}${offset + 260 < fragment.length ? '…' : ''}`,
        index,
      };
    });
}
