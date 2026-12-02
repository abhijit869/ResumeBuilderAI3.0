import { scoreTfIdf } from './text-ranking';

export const COACH_LIMITS = { education: 600, project: 2200, interest: 200, role: 120, answer: 2500, question: 450 };
export const INTERVIEW_QUESTIONS = 3;

export interface CareerInput {
  education: string;
  project: string;
  interest: string;
}

export interface CareerPath {
  role: string;
  reason: string;
  nextStep: string;
}

export interface CareerSkill {
  name: string;
  evidence: string;
  source: 'Project' | 'Education';
}

export interface CareerPlan {
  paths: CareerPath[];
  skills: CareerSkill[];
  learning: string[];
}

const skillGroups = {
  data: ['SQL', 'Python', 'Excel', 'Power BI', 'Tableau', 'statistics', 'data visualization', 'data visualisation', 'data cleaning'],
  web: ['JavaScript', 'TypeScript', 'React', 'HTML', 'CSS', 'REST API', 'Node.js', 'Git', 'unit testing'],
  design: ['Figma', 'prototyping', 'user research', 'wireframing', 'usability testing', 'accessibility'],
  business: ['bookkeeping', 'budgeting', 'cost analysis', 'financial modelling', 'financial modeling', 'reconciliation', 'market research'],
  environment: ['GIS', 'QGIS', 'AutoCAD', 'surveying', 'spatial analysis', 'environmental monitoring', 'site planning'],
  engineering: ['CAD', 'SolidWorks', 'MATLAB', 'Arduino', '3D printing', 'circuit design', 'finite element analysis'],
  communications: ['copywriting', 'content strategy', 'SEO', 'video editing', 'social media analytics', 'campaign planning'],
  operations: ['inventory management', 'process mapping', 'project planning', 'logistics', 'quality control', 'stakeholder interviews'],
  research: ['literature review', 'survey design', 'qualitative analysis', 'experimental design', 'technical writing', 'data collection'],
} as const;

const paths = [
  { role: 'Junior Data Analyst', group: 'data', context: ['data analytics', 'data science', 'statistics', 'econometrics'], nextStep: 'Publish a short analysis with reproducible queries, a chart and an explanation of one decision.', learning: 'Practice data cleaning and write a reproducible analysis.' },
  { role: 'Junior Software Developer', group: 'web', context: ['computer science', 'computer engineering', 'software engineering', 'web development'], nextStep: 'Ship a small feature with tests, a README and a short explanation of your design choices.', learning: 'Add automated tests and document how to run the project.' },
  { role: 'UX Design Intern', group: 'design', context: ['interaction design', 'human computer interaction', 'visual design', 'product design'], nextStep: 'Create a case study showing the research, alternative designs and one change after usability testing.', learning: 'Plan and conduct a small usability test.' },
  { role: 'Finance or Accounting Assistant', group: 'business', context: ['accounting', 'finance', 'commerce', 'business administration'], nextStep: 'Build a reconciliation or budget workbook using sample data and document its checks.', learning: 'Practice building a spreadsheet with a documented audit trail.' },
  { role: 'GIS or Planning Assistant', group: 'environment', context: ['geography', 'urban planning', 'civil engineering', 'environmental science'], nextStep: 'Create a map or site assessment with a clear methodology and data limitations.', learning: 'Practice documenting your map sources and spatial assumptions.' },
  { role: 'Engineering Design or Test Intern', group: 'engineering', context: ['mechanical engineering', 'electrical engineering', 'electronics', 'mechatronics'], nextStep: 'Document a prototype, a test plan and how the observed results compare with your design requirements.', learning: 'Write a repeatable test plan and record pass criteria.' },
  { role: 'Marketing or Communications Assistant', group: 'communications', context: ['marketing', 'communications', 'journalism', 'media studies'], nextStep: 'Create a campaign brief with an intended audience, sample content and an evaluation plan.', learning: 'Practice defining audience segments and campaign measures.' },
  { role: 'Operations Coordinator Intern', group: 'operations', context: ['supply chain', 'industrial engineering', 'operations management', 'logistics'], nextStep: 'Map a real workflow and explain the bottleneck your proposal aims to address.', learning: 'Practice documenting process handoffs and bottlenecks.' },
  { role: 'Research Assistant', group: 'research', context: ['psychology', 'sociology', 'political science', 'public policy', 'education research', 'research methods'], nextStep: 'Prepare a one-page research brief with a question, evidence, methodology and limitations.', learning: 'Practice outlining a reproducible data collection or review method.' },
] as const;

const roleDocuments = paths.map((path) =>
  [path.role, ...path.context, ...skillGroups[path.group]].join(' ')
);

function literal(term: string) {
  return new RegExp(`(?<![\\p{L}\\p{N}])${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'iu');
}

function excerpt(text: string, match: RegExpMatchArray) {
  const position = match.index ?? 0;
  const lineStart = text.lastIndexOf('\n', position - 1) + 1;
  const lineEnd = text.indexOf('\n', position);
  const start = Math.max(lineStart, position - 60);
  return text.slice(start, Math.min(lineEnd === -1 ? text.length : lineEnd, start + 155)).trim();
}

export function buildCareerPlan({ education, project, interest }: CareerInput): CareerPlan {
  const fields = [{ source: 'Project', text: project }, { source: 'Education', text: education }] as const;
  const allSkills = [...new Set(Object.values(skillGroups).flat())];
  const detected: CareerSkill[] = allSkills.flatMap((name) => fields.flatMap(({ source, text }) => {
    const match = text.match(literal(name));
    return match ? [{ name, evidence: excerpt(text, match), source }] : [];
  }).slice(0, 1));

  const projectScores = scoreTfIdf(project, roleDocuments);
  const educationScores = scoreTfIdf(education, roleDocuments);
  const ranked = paths.flatMap((path, index) => {
    const skills = detected.filter(({ name }) => (skillGroups[path.group] as readonly string[]).includes(name));
    const subject = path.context.find((term) => literal(term).test(education) || literal(term).test(project));
    if (!subject && !skills.length) return [];
    const score = projectScores[index] * 0.65 + educationScores[index] * 0.35;
    const interested = literal(path.role).test(interest) || path.context.some((term) => literal(term).test(interest));
    const evidence = [...new Set([...(subject ? [subject] : []), ...skills.map(({ name }) => name)])].slice(0, 4);
    return [{ path, evidence, score: score + (interested ? 0.03 : 0) }];
  }).sort((first, second) => second.score - first.score).slice(0, 3);

  return {
    paths: ranked.map(({ path, evidence }) => ({
      role: path.role,
      reason: `Your description mentions ${evidence.join(', ')}.`,
      nextStep: path.nextStep,
    })),
    skills: detected.slice(0, 10),
    learning: ranked.length ? ranked.map(({ path }) => path.learning) : [
      'Describe a specific task you completed, a tool or method you used, and what you delivered. Add your subject or specialisation if relevant.',
    ],
  };
}

export type InterviewMode = 'behavioral' | 'project';
export interface InterviewInput {
  role: string;
  context: string;
  mode: InterviewMode;
  round: number;
  question: string;
  answer: string;
}

export interface InterviewReview {
  strengths: string[];
  improvements: string[];
  followUp: string;
}

const behavioral = [
  'Tell me about a project where you had to solve a problem with limited time or information.',
  'Describe a time you received feedback or disagreed with a teammate. How did you respond?',
  'Tell me about a setback or unexpected result. What changed in your next attempt?',
];

const projectQuestions = [
  'Walk me through a project relevant to this role. What did you personally own, and why did it matter?',
  'Describe one decision or trade-off you made in that kind of work. Which alternative did you consider?',
  'How did you check the quality of your work? What would you test or improve next?',
];

export function practiceQuestion(mode: InterviewMode, round: number) {
  return (mode === 'project' ? projectQuestions : behavioral)[round - 1];
}

export function reviewPracticeAnswer({ answer }: InterviewInput): InterviewReview {
  const checks = [
    { present: /\b(?:during|when|project|course|team|client)\b/i, strength: 'You mention a situation the interviewer can anchor on.', improve: 'Situation · Set the scene in one sentence.' },
    { present: /\b(?:goal|task|needed to|responsible for|my role)\b/i, strength: 'Your answer includes a signal about your task or goal.', improve: 'Task · State the goal and what you personally owned.' },
    { present: /\bI\s+(?:built|created|tested|chose|wrote|led|designed|changed|analysed|analyzed|organized|organised|reviewed|implemented|asked|compared|used|decided|helped)\b/i, strength: 'You describe a first-person action.', improve: 'Action · Explain what you did and why you chose that approach.' },
    { present: /\b(?:result(?:s|ed)?|learned|improved|verified|feedback|delivered|reduced|increased|measured|observed)\b/i, strength: 'You mention an outcome, feedback or a lesson.', improve: 'Result · Share a verifiable outcome or a lesson from the work.' },
  ];
  const found = checks.filter(({ present }) => present.test(answer));
  const missing = checks.filter(({ present }) => !present.test(answer));
  return {
    strengths: found.map(({ strength }) => strength),
    improvements: missing.length ? missing.map(({ improve }) => improve) : ['Tighten the setup and add one example that shows why your action helped.'],
    followUp: 'What evidence would you point to if an interviewer asked how you knew the work was successful?',
  };
}

function cleanString(value: unknown, max: number) {
  return typeof value === 'string' && value.trim().length <= max ? value.trim() : null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function textList(value: unknown, maxItems: number, maxLength: number) {
  if (!Array.isArray(value) || value.length > maxItems) return null;
  const items = value.map((item: unknown) => cleanString(item, maxLength));
  return items.every((item): item is string => Boolean(item)) ? items : null;
}

export function parseCareerPlan(value: unknown, input: CareerInput): CareerPlan | null {
  if (!isRecord(value) || !Array.isArray(value.paths) || value.paths.length > 3 ||
      !Array.isArray(value.skills) || value.skills.length > 10) return null;

  const learning = textList(value.learning, 5, 260);
  if (!learning?.length) return null;
  const validPaths: CareerPath[] = [];
  for (const path of value.paths) {
    if (!isRecord(path)) return null;
    const role = cleanString(path.role, 100);
    const reason = cleanString(path.reason, 280);
    const nextStep = cleanString(path.nextStep, 280);
    if (!role || !reason || !nextStep) return null;
    validPaths.push({ role, reason, nextStep });
  }

  const skills: CareerSkill[] = [];
  for (const skill of value.skills) {
    if (!isRecord(skill)) return null;
    const name = cleanString(skill.name, 60);
    const evidence = cleanString(skill.evidence, 190);
    const source = skill.source;
    if (!name || !evidence || (source !== 'Project' && source !== 'Education')) return null;
    const text = source === 'Project' ? input.project : input.education;
    if (text.includes(evidence) && literal(name).test(evidence) &&
        !skills.some((existing) => existing.name.toLowerCase() === name.toLowerCase())) {
      skills.push({ name, evidence, source });
    }
  }
  return { paths: validPaths, skills, learning };
}

export function parseInterviewReview(value: unknown): InterviewReview | null {
  if (!isRecord(value)) return null;
  const strengths = textList(value.strengths, 4, 220);
  const improvements = textList(value.improvements, 4, 220);
  const followUp = cleanString(value.followUp, COACH_LIMITS.question);
  return strengths && improvements?.length && followUp ? { strengths, improvements, followUp } : null;
}

export function parseInterviewQuestion(value: unknown) {
  return isRecord(value) ? cleanString(value.question, COACH_LIMITS.question) : null;
}
