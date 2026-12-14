// lib/test-email.ts
// Test email domains that bypass email verification for QA/development.
// These are intentionally NOT production email domains (gmail.com, business emails, etc.).
// Adding an email here allows instant dashboard access without email verification.
// Safe to commit — contains no real credentials or production data.

export const TEST_EMAIL_DOMAINS = [
  "contri-track.test",
  "contri-track.local",
  "qa.contri-track.com",
];

export const TEST_EMAILS = [
  "qa.test@contri-track.test",
];

export function isTestEmail(email: string): boolean {
  if (!email) return false;
  const lower = email.toLowerCase().trim();
  // Exact match test emails
  if (TEST_EMAILS.includes(lower)) return true;
  // Domain match test emails
  return TEST_EMAIL_DOMAINS.some((domain) => lower.endsWith(`@${domain}`));
}
