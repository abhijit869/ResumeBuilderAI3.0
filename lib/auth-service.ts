import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithPopup,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  updateProfile,
  type User as FirebaseUser,
  type AuthProvider,
} from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  githubProvider,
  getLinkedInProvider,
} from './firebase';
import { validatePasswordStrength } from './password-validator';
import { hashLocalPassword, verifyLocalPassword } from './local-password';
import {
  hashPasswordDeterministic,
  isValidEmailAddress,
} from './security-utils';
export { validatePasswordStrength };

export interface AppUserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  providerId?: string;
  plan: string;
  isAnonymous: boolean;
  deviceOnly?: boolean;
  createdAt?: string;
}

/**
 * Normalizes or creates the user record in Firestore under /users/{uid}
 */
async function syncUserProfileRecord(
  fbUser: FirebaseUser,
  providerLabel: string = 'password'
): Promise<AppUserProfile> {
  const userDocRef = doc(db, 'users', fbUser.uid);
  let displayName =
    fbUser.displayName ||
    fbUser.email?.split('@')[0] ||
    'Professional Candidate';
  let plan = 'ResumeBuilderAi 3.0 Pro';
  let photoURL = fbUser.photoURL || undefined;

  try {
    const snap = await getDoc(userDocRef);
    if (snap.exists()) {
      const data = snap.data();
      displayName = data.displayName || displayName;
      plan = data.plan || plan;
      photoURL = data.photoURL || photoURL;
    } else {
      // First time user: create profile entity
      const newRecord = {
        id: fbUser.uid,
        email: (fbUser.email || '').slice(0, 254),
        displayName: displayName.slice(0, 120),
        photoURL: (photoURL || '').slice(0, 500),
        providerId: providerLabel.slice(0, 64),
        plan: plan.slice(0, 64),
        createdAt: new Date().toISOString(),
      };
      await setDoc(userDocRef, newRecord);
    }
  } catch (err) {
    console.warn('Firestore user record sync notice:', err);
  }

  return {
    uid: fbUser.uid,
    email: fbUser.email || '',
    displayName,
    photoURL,
    providerId: providerLabel,
    plan,
    isAnonymous: false,
    createdAt: new Date().toISOString(),
  };
}

const LOCAL_AUTH_SESSION_KEY = 'resumebuilderai_v3_active_auth_user';
const LOCAL_AUTH_ACCOUNTS_KEY = 'resumebuilderai_v3_local_accounts';

interface LocalStoredAccount {
  uid: string;
  email: string;
  displayName: string;
  passwordHash: string;
  plan: string;
  createdAt: string;
}

const authListeners = new Set<(user: AppUserProfile | null) => void>();

function notifyAuthListeners(user: AppUserProfile | null) {
  if (typeof window !== 'undefined') {
    try {
      if (user?.deviceOnly) {
        sessionStorage.setItem(LOCAL_AUTH_SESSION_KEY, JSON.stringify(user));
      } else {
        sessionStorage.removeItem(LOCAL_AUTH_SESSION_KEY);
      }
    } catch {
      // ignore storage errors
    }
  }
  authListeners.forEach((cb) => cb(user));
}

let memoryLocalAccounts: LocalStoredAccount[] = [];

function getLocalStoredAccounts(): LocalStoredAccount[] {
  if (typeof window === 'undefined') return memoryLocalAccounts;
  try {
    const raw = localStorage.getItem(LOCAL_AUTH_ACCOUNTS_KEY);
    if (!raw) return memoryLocalAccounts;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return memoryLocalAccounts;
    return parsed
      .filter((item) => item && typeof item.email === 'string')
      .map((item) => ({
        uid: String(item.uid || ''),
        email: String(item.email || '').toLowerCase(),
        displayName: String(item.displayName || 'Candidate'),
        passwordHash:
          typeof item.passwordHash === 'string'
            ? item.passwordHash
            : typeof item.password === 'string'
            ? hashPasswordDeterministic(item.password, item.email)
            : '',
        plan: String(item.plan || 'ResumeBuilderAi 3.0 Pro'),
        createdAt: String(item.createdAt || new Date().toISOString()),
      }));
  } catch {
    return memoryLocalAccounts;
  }
}

function saveLocalStoredAccount(acc: LocalStoredAccount) {
  memoryLocalAccounts = memoryLocalAccounts.filter(
    (a) => a.email.toLowerCase() !== acc.email.toLowerCase()
  );
  memoryLocalAccounts.push({ ...acc });

  if (typeof window === 'undefined') return;
  try {
    const list = getLocalStoredAccounts().filter(
      (a) => a.email.toLowerCase() !== acc.email.toLowerCase()
    );
    list.push({
      uid: acc.uid,
      email: acc.email,
      displayName: acc.displayName,
      passwordHash: acc.passwordHash,
      plan: acc.plan,
      createdAt: acc.createdAt,
    });
    localStorage.setItem(LOCAL_AUTH_ACCOUNTS_KEY, JSON.stringify(list));
  } catch {
    // ignore
  }
}

function localProfile(account: LocalStoredAccount): AppUserProfile {
  return {
    uid: account.uid,
    email: account.email,
    displayName: account.displayName,
    providerId: 'local',
    plan: 'Device-only workspace',
    isAnonymous: false,
    deviceOnly: true,
    createdAt: account.createdAt,
  };
}

function matchingLocalAccount(email: string) {
  const accounts = getLocalStoredAccounts();
  const account = accounts.find((item) => item.email === email);
  if (!account?.uid || accounts.some((item) => item.uid === account.uid && item.email !== email)) return null;
  return account;
}

function restoreLocalSession() {
  if (typeof window === 'undefined') return null;
  try {
    const value = JSON.parse(sessionStorage.getItem(LOCAL_AUTH_SESSION_KEY) || 'null');
    if (typeof value?.email !== 'string') return null;
    const account = matchingLocalAccount(value.email);
    if (account && value.uid === account.uid) return localProfile(account);
  } catch {
    // Session storage can be disabled or contain an old record.
  }
  return null;
}

function validatedCredentials(email: string, password: string) {
  const address = email.trim().toLowerCase();
  if (!isValidEmailAddress(address)) throw new Error('Please enter a valid email address.');
  if (password.length > 1024) throw new Error('Password is too long.');
  const check = validatePasswordStrength(password);
  if (!check.valid) throw new Error(check.message);
  return address;
}

export async function signUpUser(email: string, password: string, fullName: string) {
  const address = validatedCredentials(email, password);
  const displayName = (fullName.trim() || address.split('@')[0]).slice(0, 120);
  if (process.env.NEXT_PUBLIC_FIREBASE_EMAIL_AUTH_ENABLED !== 'false') {
    const credential = await createUserWithEmailAndPassword(auth, address, password);
    await updateProfile(credential.user, { displayName }).catch(() => {});
    const profile = await syncUserProfileRecord(credential.user);
    notifyAuthListeners(profile);
    return profile;
  }

  if (getLocalStoredAccounts().some((item) => item.email === address)) {
    throw new Error('auth/email-already-in-use');
  }
  const account: LocalStoredAccount = {
    uid: `usr-${crypto.randomUUID()}`,
    email: address,
    displayName,
    passwordHash: await hashLocalPassword(password),
    plan: 'Device-only workspace',
    createdAt: new Date().toISOString(),
  };
  // Another sign-up may have completed while deriving the hash.
  if (getLocalStoredAccounts().some((item) => item.email === address)) throw new Error('auth/email-already-in-use');
  saveLocalStoredAccount(account);
  const profile = localProfile(account);
  notifyAuthListeners(profile);
  return profile;
}

export async function signInUser(email: string, password: string, deviceOnly = false) {
  const address = validatedCredentials(email, password);
  if (!deviceOnly && process.env.NEXT_PUBLIC_FIREBASE_EMAIL_AUTH_ENABLED !== 'false') {
    const credential = await signInWithEmailAndPassword(auth, address, password);
    const profile = await syncUserProfileRecord(credential.user);
    notifyAuthListeners(profile);
    return profile;
  }

  const account = matchingLocalAccount(address);
  if (!account) throw new Error('auth/invalid-credential');
  const verified = await verifyLocalPassword(password, address, account.passwordHash);
  if (!verified.valid) throw new Error('auth/invalid-credential');
  if (verified.replacement) saveLocalStoredAccount({ ...account, passwordHash: verified.replacement });
  const profile = localProfile(account);
  notifyAuthListeners(profile);
  return profile;
}

export async function sendPasswordReset(email: string) {
  const address = email.trim().toLowerCase();
  if (!isValidEmailAddress(address)) throw new Error('Please enter a valid email address.');
  if (process.env.NEXT_PUBLIC_FIREBASE_EMAIL_AUTH_ENABLED === 'false') {
    throw new Error('Email reset is unavailable for device-only accounts.');
  }
  try {
    await sendPasswordResetEmail(auth, address);
  } catch (err) {
    if ((err as { code?: string })?.code !== 'auth/user-not-found') throw err;
  }
}

async function socialSignIn(provider: AuthProvider, label: string, providerId: string) {
  try {
    const result = await signInWithPopup(auth, provider);
    const profile = await syncUserProfileRecord(result.user, providerId);
    notifyAuthListeners(profile);
    return profile;
  } catch (err) {
    const code = (err as { code?: string })?.code ?? '';
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
      throw new Error(`${label} sign-in was cancelled.`);
    }
    if (code === 'auth/account-exists-with-different-credential') {
      throw new Error('An account with this email uses another sign-in method.');
    }
    if (code === 'auth/unauthorized-domain') {
      throw new Error('auth/unauthorized-domain: This domain is not configured for Firebase sign-in.');
    }
    throw new Error(`${label} sign-in is unavailable. Try another enabled sign-in method.`);
  }
}

export const signInWithGoogle = () => socialSignIn(googleProvider, 'Google', 'google.com');
export const signInWithGithub = () => socialSignIn(githubProvider, 'GitHub', 'github.com');
export function signInWithLinkedIn() {
  const provider = getLinkedInProvider();
  return socialSignIn(provider, 'LinkedIn', provider.providerId);
}

export async function signOutUser() {
  notifyAuthListeners(null);
  await firebaseSignOut(auth);
}

export function subscribeToAuthChanges(callback: (user: AppUserProfile | null) => void) {
  authListeners.add(callback);
  const unsubscribe = onAuthStateChanged(auth, async (user) => {
    if (!user || user.isAnonymous) {
      callback(restoreLocalSession());
      return;
    }
    const profile = await syncUserProfileRecord(user, user.providerData[0]?.providerId);
    if (auth.currentUser?.uid === user.uid && authListeners.has(callback)) {
      notifyAuthListeners(profile);
    }
  });

  return () => {
    authListeners.delete(callback);
    unsubscribe();
  };
}
