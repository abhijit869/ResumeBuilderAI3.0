import type { LinkedInParseResult } from './linkedin-parser';
import type { LinkedInProfileFields } from './linkedin-profile';
import { calculateAtsScore, DEFAULT_SECTION_ORDER, RESUME_TEMPLATES, type ResumeDocument, type TemplateId } from './resume-engine';

interface LinkedInResumeOptions {
  id: string;
  fields: LinkedInProfileFields & { summary: string };
  templateId: TemplateId;
  exported?: LinkedInParseResult;
  existing?: ResumeDocument;
  acceptedPolishes: Record<string, boolean>;
}

export function buildLinkedInResume({ id, fields, templateId, exported, existing, acceptedPolishes }: LinkedInResumeOptions): ResumeDocument {
  const contact = existing?.personalInfo;
  const source = exported?.candidate;
  const fullName = fields.fullName.trim() || contact?.fullName || '';
  const jobTitle = fields.headline.trim() || contact?.jobTitle || '';
  const template = RESUME_TEMPLATES.find(({ id }) => id === templateId) ?? RESUME_TEMPLATES[0];
  const experience = source?.experience.map((item, index) => {
    const polish = exported?.aiSuggestedPolishes[index];
    const bullets = polish && acceptedPolishes[polish.id] && item.bullets.length
      ? [polish.suggestedWording, ...item.bullets.slice(1)]
      : item.bullets;
    return { ...item, bullets };
  });

  const draft: ResumeDocument = {
    ...existing,
    id,
    title: existing?.title || [fullName, jobTitle].filter(Boolean).join(' — '),
    updatedAt: new Date().toISOString(),
    templateId: existing?.templateId ?? template.id,
    themeColor: existing?.themeColor ?? template.defaultColor,
    fontFamily: existing?.fontFamily ?? template.defaultFont,
    fontSize: existing?.fontSize ?? 'standard',
    pageSize: existing?.pageSize ?? 'A4',
    sectionOrder: existing?.sectionOrder ?? DEFAULT_SECTION_ORDER,
    atsScore: 0,
    linkedInImported: true,
    personalInfo: {
      fullName,
      jobTitle,
      email: fields.email.trim() || contact?.email || '',
      phone: source?.phone || contact?.phone || '',
      location: source?.location || contact?.location || '',
      website: source?.website || contact?.website || '',
      summary: fields.summary.trim() || contact?.summary || '',
    },
    experience: experience?.length ? experience : existing?.experience ?? [],
    education: source?.education.length ? source.education : existing?.education ?? [],
    skills: source?.skills.length ? source.skills : existing?.skills ?? [],
    projects: source?.projects.length ? source.projects : existing?.projects ?? [],
    certifications: source?.certifications.length ? source.certifications : existing?.certifications ?? [],
    languages: source?.languages.length ? source.languages : existing?.languages ?? [],
    volunteering: source?.volunteering.length ? source.volunteering : existing?.volunteering ?? [],
    awards: source?.awards.length ? source.awards : existing?.awards ?? [],
    strengths: existing?.strengths ?? [],
  };
  draft.atsScore = calculateAtsScore(draft).overallScore;
  return draft;
}
