export const OWNER_ADMIN_EMAIL = 'bansalshubham182@gmail.com';
export const DEFAULT_GITHUB_USERNAME = 'SHUBHAMBANSAL58';

export function isOwnerAdminEmail(
  email: string | null | undefined,
  emailVerified: boolean | null | undefined
): boolean {
  if (!email || emailVerified !== true) return false;
  return email.trim().toLowerCase() === OWNER_ADMIN_EMAIL.toLowerCase();
}
