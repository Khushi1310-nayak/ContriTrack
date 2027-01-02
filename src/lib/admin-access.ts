/** Platform admin is strictly the founder's verified email — never workspace Admins. */
export const FOUNDER_ADMIN_EMAIL = "khushinayak127@gmail.com";

export function isPlatformAdminToken(claims: {
  email?: string | null;
  email_verified?: boolean;
  admin?: unknown;
}): boolean {
  // Ignore custom admin claims and ADMIN_* env vars: even a misconfigured
  // deployment or a workspace Owner/Admin must never gain platform-admin access.
  void claims.admin;
  const email = claims.email?.trim().toLowerCase();
  return Boolean(email && claims.email_verified && email === FOUNDER_ADMIN_EMAIL);
}
