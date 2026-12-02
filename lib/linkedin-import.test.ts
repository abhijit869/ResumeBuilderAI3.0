import assert from 'node:assert/strict';
import { test } from 'node:test';
import { linkedinProfileFields } from './linkedin-profile';
import { buildLinkedInResume } from './linkedin-resume';
import { INITIAL_RESUMES } from './resume-engine';

test('LinkedIn reads only available OIDC fields and the linked provider record', () => {
  const result = linkedinProfileFields({
    given_name: 'Meera', family_name: 'Sen', email: 'not an email',
    headline: 'Statistics student', access_token: 'ignored', experience: ['ignored'],
  }, { displayName: 'Different name', email: 'meera@example.org' });

  assert.deepEqual(result, { fullName: 'Meera Sen', email: 'meera@example.org', headline: 'Statistics student' });
  assert.deepEqual(linkedinProfileFields(null, undefined), { fullName: '', email: '', headline: '' });
  assert.deepEqual(linkedinProfileFields(null, { displayName: 'Meera Sen' }), { fullName: 'Meera Sen', email: '', headline: '' });
});

test('LinkedIn contact import preserves active documents and creates a clean new draft', () => {
  const options = {
    id: 'new-draft', fields: { fullName: 'Meera Sen', headline: '', email: '', summary: '' },
    templateId: 'swiss-minimal' as const, acceptedPolishes: {},
  };
  const source = INITIAL_RESUMES[0];
  const updated = buildLinkedInResume({ ...options, id: source.id, existing: source });
  const fresh = buildLinkedInResume(options);

  assert.equal(updated.personalInfo.fullName, 'Meera Sen');
  assert.equal(updated.personalInfo.email, source.personalInfo.email);
  assert.equal(updated.personalInfo.jobTitle, source.personalInfo.jobTitle);
  assert.deepEqual(updated.experience, source.experience);
  assert.deepEqual(updated.education, source.education);
  assert.equal(updated.templateId, source.templateId);
  assert.equal(fresh.personalInfo.email, '');
  assert.equal(fresh.personalInfo.website, '');
  assert.equal(fresh.personalInfo.phone, '');
  assert.deepEqual(fresh.experience, []);
  assert.deepEqual(fresh.education, []);
});
