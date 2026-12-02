import { isValidEmailAddress } from './security-utils';

export interface LinkedInProfileFields {
  fullName: string;
  headline: string;
  email: string;
}

function profileText(value: unknown, limit: number) {
  return typeof value === 'string' ? value.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, limit) : '';
}

/** The fallback contains only the LinkedIn-specific Firebase provider record. */
export function linkedinProfileFields(
  profile: Record<string, unknown> | null | undefined,
  provider: { displayName?: string | null; email?: string | null } | undefined,
): LinkedInProfileFields {
  const givenNames = [profileText(profile?.given_name, 60), profileText(profile?.family_name, 60)].filter(Boolean).join(' ');
  const emails = [profileText(profile?.email, 254), profileText(provider?.email, 254)];
  return {
    fullName: profileText(profile?.name, 120) || givenNames || profileText(provider?.displayName, 120),
    headline: profileText(profile?.headline, 160),
    email: emails.find(isValidEmailAddress) ?? '',
  };
}
