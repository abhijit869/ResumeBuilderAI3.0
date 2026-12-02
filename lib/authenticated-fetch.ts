import { auth } from './firebase';

export async function authenticatedFetch(input: string, init: RequestInit = {}) {
  const user = auth.currentUser;
  if (!user || user.isAnonymous) throw new Error('Cloud features require a Firebase sign-in.');
  const token = await user.getIdToken();
  if (auth.currentUser !== user) throw new Error('Your sign-in changed. Try again.');
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${token}`);
  return fetch(input, { ...init, headers });
}

// Device-only sessions can still use legacy drafting fallbacks. The server
// requires a verified Firebase token before invoking the provider.
export async function aiFetch(input: '/api/ai/resume', init: RequestInit = {}) {
  return auth.currentUser && !auth.currentUser.isAnonymous
    ? authenticatedFetch(input, init)
    : fetch(input, init);
}
