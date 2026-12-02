import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildCareerPlan, parseCareerPlan, parseInterviewReview, practiceQuestion, reviewPracticeAnswer } from './career-coaching';

test('career paths use projects and education while keeping interests out of resume skills', () => {
  const plan = buildCareerPlan({
    education: 'Mechanical engineering',
    project: 'Modelled a clamp in SolidWorks and used 3D printing for a fit test.',
    interest: 'Python and research',
  });
  assert.equal(plan.paths[0].role, 'Engineering Design or Test Intern');
  assert.deepEqual(plan.skills.map(({ name, source }) => [name, source]), [['SolidWorks', 'Project'], ['3D printing', 'Project']]);
  assert.match(plan.skills[0].evidence, /Modelled a clamp/);
  assert.equal(buildCareerPlan({ education: 'Commerce', project: '', interest: '' }).paths[0].role, 'Finance or Accounting Assistant');
  assert.deepEqual(buildCareerPlan({ education: 'Undecided', project: '', interest: 'SQL' }).paths, []);
});

test('AI suggestions only list skills backed by a literal quote from the named source', () => {
  const result = parseCareerPlan({
    paths: [], learning: ['Document your methods.'],
    skills: [
      { name: 'Python', evidence: 'Built with Python and SQL.', source: 'Project' },
      { name: 'SQL', evidence: 'Built with Python and SQL.', source: 'Education' },
      { name: 'Java', evidence: 'Used JavaScript.', source: 'Project' },
      { name: 'Tableau', evidence: 'Built with Tableau.', source: 'Project' },
    ],
  }, { project: 'Built with Python and SQL. Used JavaScript.', education: 'Statistics', interest: '' });
  assert.deepEqual(result?.skills.map(({ name }) => name), ['Python']);
});

test('interview practice offers distinct questions, rubric feedback and a follow-up', () => {
  assert.notEqual(practiceQuestion('behavioral', 1), practiceQuestion('project', 1));
  assert.notEqual(practiceQuestion('behavioral', 1), practiceQuestion('behavioral', 2));
  const review = reviewPracticeAnswer({
    role: 'Design intern', context: '', mode: 'behavioral', round: 1,
    question: practiceQuestion('behavioral', 1), answer: 'During a course project, I built a prototype.',
  });
  assert.match(review.strengths.join(' '), /first-person/);
  assert.match(review.improvements.join(' '), /verifiable outcome/);
  assert.ok(review.followUp.endsWith('?'));
  assert.equal(parseInterviewReview({ strengths: [], improvements: ['Add the result.'], followUp: 123 }), null);
});
