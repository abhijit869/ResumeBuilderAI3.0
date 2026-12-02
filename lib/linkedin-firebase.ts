import { getAdditionalUserInfo, linkWithPopup, reauthenticateWithPopup } from 'firebase/auth';
import { auth, getLinkedInProvider } from './firebase';
import { linkedinProfileFields } from './linkedin-profile';

export async function readFirebaseLinkedInProfile(expectedUid: string) {
  const user = auth.currentUser;
  if (!user || user.isAnonymous || user.uid !== expectedUid) {
    throw new Error('Sign in to your Firebase workspace to connect LinkedIn.');
  }

  const provider = getLinkedInProvider();
  const wasLinked = user.providerData.some(({ providerId }) => providerId === provider.providerId);
  try {
    const result = wasLinked
      ? await reauthenticateWithPopup(user, provider)
      : await linkWithPopup(user, provider);

    if (result.user.uid !== expectedUid || auth.currentUser?.uid !== expectedUid) {
      throw new Error('Your workspace changed. Sign in and try again.');
    }

    const linked = result.user.providerData.find(({ providerId }) => providerId === provider.providerId);
    if (!linked) throw new Error('Firebase returned no LinkedIn profile for this workspace.');

    // Firebase returns the OIDC profile on the popup result. LinkedIn access
    // tokens are not needed for the supported fields.
    const fields = linkedinProfileFields(getAdditionalUserInfo(result)?.profile, linked);
    if (!fields.fullName && !fields.email && !fields.headline) {
      throw new Error('LinkedIn did not share any importable fields. Try a profile export.');
    }
    return fields;
  } catch (error) {
    const code = (error as { code?: string })?.code;
    switch (code) {
      case 'auth/popup-closed-by-user':
      case 'auth/cancelled-popup-request':
        throw new Error('LinkedIn connection was cancelled.');
      case 'auth/popup-blocked':
        throw new Error('Allow the sign-in popup in this browser and try again.');
      case 'auth/credential-already-in-use':
      case 'auth/email-already-in-use':
      case 'auth/account-exists-with-different-credential':
        throw new Error('This LinkedIn account is connected to a different workspace. Sign in to that workspace to import it.');
      case 'auth/user-mismatch':
        throw new Error('Continue with the LinkedIn account already linked to this workspace.');
      case 'auth/operation-not-allowed':
      case 'auth/configuration-not-found':
      case 'auth/unauthorized-domain':
      case 'auth/invalid-oauth-client-id':
      case 'auth/invalid-provider-id':
        throw new Error('LinkedIn sign-in needs provider or domain setup. You can still import a profile export.');
      default:
        if (!code && error instanceof Error) throw error;
        throw new Error('Firebase could not retrieve your LinkedIn profile. Try again or import a profile export.');
    }
  }
}
