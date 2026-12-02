import assert from 'node:assert/strict';
import { test } from 'node:test';
import { POST as coach } from '../app/api/ai/coach/route';
import { POST as resume } from '../app/api/ai/resume/route';

test('coach generates bounded, grounded output with a verified account and protects paid generation', async (t) => {
  const key = process.env.GEMINI_API_KEY;
  process.env.GEMINI_API_KEY = 'test-key-for-mocked-provider';
  t.after(() => {
    if (key === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = key;
  });

  let geminiCalls = 0;
  const token = `header.${Buffer.from(JSON.stringify({ sub: 'coach-user', firebase: { sign_in_provider: 'password' } })).toString('base64url')}.signature`;
  const request = (body: object, authenticated = false) => new Request('http://localhost/api/ai/coach', {
    method: 'POST',
    headers: authenticated ? { Authorization: `Bearer ${token}` } : {},
    body: JSON.stringify(body),
  });

  t.mock.method(globalThis, 'fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = input instanceof Request ? input.url : String(input);
    if (url.includes('identitytoolkit.googleapis.com')) {
      assert.equal(JSON.parse(String(init?.body)).idToken, token);
      return Response.json({ users: [{ localId: 'coach-user' }] });
    }

    assert.match(url, /generativelanguage\.googleapis\.com/);
    const body = JSON.parse(String(init?.body));
    const prompt = body.contents[0].parts[0].text as string;
    const data = JSON.parse(prompt.split('Candidate data (JSON):\n').at(-1) || 'null');
    assert.equal(body.generationConfig.responseMimeType, 'application/json');
    geminiCalls += 1;
    const format = body.generationConfig.responseJsonSchema;
    const result = format.properties.paths ? {
      paths: [{ role: 'Data Analyst Intern', reason: 'Your statistics course and SQL project support this role.', nextStep: 'Publish queries with your analysis.' }],
      skills: [
        { name: 'SQL', evidence: 'Built with SQL.', source: 'Project' },
        { name: 'Python', evidence: 'Built with Python.', source: 'Project' },
      ],
      learning: ['Show how you verified the data.'],
    } : format.properties.question ? {
      question: `What did you personally own in a project relevant to ${data.role}?`,
    } : {
      strengths: ['You explain how you wrote the queries.'],
      improvements: ['Explain how you verified the result.'],
      followUp: 'How did you check for missing data?',
    };
    return Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify(result) }] } }] });
  });

  const career = { action: 'career_plan', education: 'Statistics', project: 'Built with SQL.', interest: '' };
  assert.equal((await coach(request(career))).status, 401);
  const fallback = await resume(request({ action: 'polish_summary', currentSummary: 'Practice.' }));
  assert.equal(fallback.status, 200);
  assert.equal((await fallback.json()).aiConfigured, false);
  assert.equal(geminiCalls, 0);

  const plan = await coach(request(career, true));
  assert.equal(plan.status, 200);
  assert.equal(plan.headers.get('cache-control'), 'no-store');
  assert.deepEqual((await plan.json()).result.skills.map(({ name }: { name: string }) => name), ['SQL']);

  const interview = { role: 'Data Analyst Intern', context: 'Built with SQL.', mode: 'project', round: 1, question: '', answer: '' };
  const question = await coach(request({ ...interview, action: 'interview_question' }, true));
  assert.equal(question.status, 200);
  const text = (await question.json()).result.question;
  assert.match(text, /Data Analyst Intern/);

  const feedback = await coach(request({ ...interview, action: 'interview_feedback', question: text, answer: 'I wrote the SQL queries.' }, true));
  assert.equal(feedback.status, 200);
  assert.match((await feedback.json()).result.followUp, /missing data/);
  assert.equal(geminiCalls, 3);
});
