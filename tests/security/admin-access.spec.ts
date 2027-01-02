import { test, expect } from "@playwright/test";
import { FOUNDER_ADMIN_EMAIL, isPlatformAdminToken } from "../../src/lib/admin-access";

test.describe("Platform admin access", () => {
  test("only grants access to the founder's verified email", () => {
    expect(isPlatformAdminToken({ email: FOUNDER_ADMIN_EMAIL, email_verified: true })).toBe(true);
    expect(isPlatformAdminToken({ email: "  KHUSHINAYAK127@GMAIL.COM ", email_verified: true })).toBe(true);
  });

  test("never grants access via custom claims, env vars, or unverified email", () => {
    expect(isPlatformAdminToken({ email: "someone@example.com", email_verified: true, admin: true })).toBe(false);
    expect(isPlatformAdminToken({ email: FOUNDER_ADMIN_EMAIL, email_verified: false, admin: true })).toBe(false);
    expect(isPlatformAdminToken({ email: null, email_verified: true, admin: true })).toBe(false);
    expect(isPlatformAdminToken({ email: "student@example.com", email_verified: true })).toBe(false);
  });
});
