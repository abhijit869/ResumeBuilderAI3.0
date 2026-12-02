import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rankBm25, rankingTerms, scoreTfIdf } from './text-ranking';
import { findResumeEvidence } from './resume-evidence';
import { INITIAL_RESUMES } from './resume-engine';

test('TF-IDF ranks matching role vocabulary and distinguishes technical tokens', () => {
  const scores = scoreTfIdf('I wrote SQL queries and built a Power BI dashboard.', [
    'data analyst SQL Python Power BI dashboard', 'web developer JavaScript React TypeScript', 'database NoSQL migrations',
  ]);
  assert.ok(scores[0] > scores[1]);
  assert.equal(scores[2], 0);
  assert.deepEqual(rankingTerms('C++, C#, .NET and Node.js'), ['c++', 'c#', '.net', 'node.js']);
  assert.deepEqual(scoreTfIdf('', ['Python']), [0]);
});

test('BM25 finds supported terms and returns no unrelated entries', () => {
  const documents = ['Built maps using GIS and QGIS.', 'Wrote Python and SQL queries in Python.', 'Maintained a NoSQL system.'];
  const result = rankBm25('Python, SQL and GIS', documents);
  assert.deepEqual(result.map(({ index }) => index), [1, 0]);
  assert.deepEqual(result[0].terms, ['python', 'sql']);
  assert.deepEqual(rankBm25('Figma', documents), []);
});

test('workspace ATS shows a quote from the highest-ranked résumé project', () => {
  const base = INITIAL_RESUMES[0];
  const resume = {
    ...base,
    personalInfo: { ...base.personalInfo, summary: '' },
    experience: [],
    skills: [],
    education: [],
    projects: [
      { id: '1', name: 'Shuttle dashboard', role: '', period: '', description: 'Built the dashboard with Python and SQL.' },
      { id: '2', name: 'Club website', role: '', period: '', description: 'Built the website in React.' },
    ],
  };
  const evidence = findResumeEvidence(resume, 'Use Python or SQL for analysis.');
  assert.deepEqual(evidence.map(({ label }) => label), ['Shuttle dashboard']);
  assert.match(evidence[0].excerpt, /Python and SQL/);
});
