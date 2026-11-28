export const DOCUMENT_LIMIT = 24_000;
export const KEYWORD_INPUT_LIMIT = 800;

const textToken = /\.?[\p{L}\p{N}]+(?:[._-][\p{L}\p{N}]+)*(?:\+\+|#)?/gu;

function tokens(text: string) {
  return text.normalize('NFKC').toLowerCase().match(textToken) ?? [];
}

export function checkRoleEvidence(resume: string, keywordInput: string) {
  const lines = resume.slice(0, DOCUMENT_LIMIT).split(/\r?\n/).map((line, index) => ({
    line: line.trim(),
    lineNumber: index + 1,
    words: tokens(line),
  }));
  const seen = new Set<string>();
  const results: Array<{ keyword: string; evidence: { line: string; lineNumber: number } | null }> = [];

  for (const entry of keywordInput.slice(0, KEYWORD_INPUT_LIMIT).split(/[,\n]/)) {
    const keyword = entry.trim();
    const phrase = tokens(keyword);
    const key = phrase.join(' ');
    if (!key || seen.has(key)) continue;
    seen.add(key);

    const match = lines.find(({ words }) =>
      words.some((word, index) =>
        word === phrase[0] && phrase.every((part, offset) => words[index + offset] === part)
      )
    );
    results.push({
      keyword,
      evidence: match ? { line: match.line, lineNumber: match.lineNumber } : null,
    });
  }

  return results;
}

const postingFields = [
  {
    label: 'Graduation and enrollment',
    pattern: /\b(?:graduat\w*|enrol(?:l)?\w*|student status|class of|pursuing (?:a|an|your) (?:degree|bachelor|master)|returning to (?:school|university|college))\b/i,
    question: 'Which graduation dates or enrollment statuses are eligible?',
  },
  {
    label: 'Work authorization and sponsorship',
    pattern: /\b(?:work authori[sz]ation|authori[sz]ed to work|right to work|sponsor(?:ship|ed|ing)?|work permit|citizenship|visa)\b/i,
    question: 'What work authorization is required, and is sponsorship available?',
  },
  {
    label: 'Dates and availability',
    pattern: /\b(?:start date|end date|internship dates|availability|duration|hours per week|hours\/week|full[ -]time|part[ -]time|\d+[- ]week|\d+[- ]month)\b/i,
    question: 'What are the start and end dates and weekly time commitment?',
  },
  {
    label: 'Location and work arrangement',
    pattern: /\b(?:work location|based in|located in|office location|remote|hybrid|on[ -]?site|relocat\w+)\b|\blocation\s*:/i,
    question: 'Where is the role based, and how often is in-person work expected?',
  },
  {
    label: 'Application deadline',
    pattern: /\b(?:deadline|closing date|applications close|apply by|applications? due|rolling basis|until filled)\b/i,
    question: 'When does the application close, including the time zone?',
  },
  {
    label: 'Pay and benefits',
    pattern: /\b(?:compensation|salary|stipend|hourly rate|paid internship|unpaid|benefits|pay range|per hour)\b|[$€£₹]\s*\d/i,
    question: 'Is the role paid, and what pay range or stipend applies?',
  },
  {
    label: 'Materials and selection steps',
    pattern: /\b(?:portfolio|transcript|writing sample|cover letter|work sample|coding assessment|take[ -]home|technical interview|references)\b/i,
    question: 'Which documents, work samples, or assessments are required?',
  },
];

export function reviewPosting(posting: string) {
  const lines = posting.slice(0, DOCUMENT_LIMIT).split(/\r?\n/).map((line, index) => ({
    line: line.trim(),
    lineNumber: index + 1,
  }));

  return postingFields.map(({ label, pattern, question }) => {
    const matches = lines.flatMap(({ line, lineNumber }) => {
      const match = pattern.exec(line);
      if (!match) return [];
      const start = Math.max(0, match.index - 75);
      const end = Math.min(line.length, Math.max(start + 220, match.index + match[0].length));
      return [{
        lineNumber,
        excerpt: `${start ? '…' : ''}${line.slice(start, end)}${end < line.length ? '…' : ''}`,
      }];
    });

    return { label, question, matches: matches.slice(0, 3), more: Math.max(0, matches.length - 3) };
  });
}

export function composeEvidenceBullet(action: string, method: string, outcome: string) {
  const clean = (value: string) => value.trim().replace(/[.!?]+$/, '');
  const work = clean(action);
  if (!work) return '';
  const how = clean(method);
  const result = clean(outcome);
  return `${work}${how ? ` using ${how}` : ''}.${result ? ` ${result}.` : ''}`;
}
