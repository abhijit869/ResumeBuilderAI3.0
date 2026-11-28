import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkRoleEvidence, composeEvidenceBullet, reviewPosting } from './application-evidence.ts';

test('role evidence matches exact terms with technical punctuation and keeps the source line', () => {
  const resume = 'Team project\r\nUsed JavaScript, C++, C#, and .NET.\r\nBuilt a React Native prototype.';
  const result = checkRoleEvidence(resume, 'Java, JavaScript\nC++\nC#\n.NET\nReact Native\nreact native\n!!!');

  assert.deepEqual(result.map(({ keyword, evidence }) => [keyword, evidence?.lineNumber ?? null]), [
    ['Java', null],
    ['JavaScript', 2],
    ['C++', 2],
    ['C#', 2],
    ['.NET', 2],
    ['React Native', 3],
  ]);
  assert.equal(result[5].evidence?.line, 'Built a React Native prototype.');
});

test('posting brief preserves source wording and leaves undisclosed fields unknown', () => {
  const brief = reviewPosting('Campus Intern\nMust graduate in 2028.\nLocation: Bengaluru\nApply by 12 March.\nSponsorship is unavailable.');
  const get = (label: string) => brief.find((item) => item.label === label)?.matches;

  assert.deepEqual(get('Graduation and enrollment'), [{ lineNumber: 2, excerpt: 'Must graduate in 2028.' }]);
  assert.deepEqual(get('Location and work arrangement'), [{ lineNumber: 3, excerpt: 'Location: Bengaluru' }]);
  assert.deepEqual(get('Application deadline'), [{ lineNumber: 4, excerpt: 'Apply by 12 March.' }]);
  assert.deepEqual(get('Work authorization and sponsorship'), [{ lineNumber: 5, excerpt: 'Sponsorship is unavailable.' }]);
  assert.deepEqual(get('Pay and benefits'), []);
});

test('project drafts use the supplied contribution and leave absent methods and results blank', () => {
  assert.equal(composeEvidenceBullet(' Built a dashboard. ', '', ''), 'Built a dashboard.');
  assert.equal(composeEvidenceBullet('', 'Python', 'Tested 120 records'), '');
  assert.equal(
    composeEvidenceBullet('Built a dashboard', 'Python and SQL.', 'Tested 120 records.'),
    'Built a dashboard using Python and SQL. Tested 120 records.'
  );
});
