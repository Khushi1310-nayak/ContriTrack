import * as admin from 'firebase-admin';

function getFirebaseAdminApp(): admin.app.App {
  if (admin.apps.length > 0 && admin.apps[0]) {
    return admin.apps[0];
  }

  const projectId = process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "contritrack-app";
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');

  if (!clientEmail || !privateKey) {
    // Without service-account credentials every verifyIdToken call fails.
    // Fail loudly in production instead of silently breaking all auth;
    // in development, continue credential-less so builds don't crash.
    const message = "FIREBASE_CLIENT_EMAIL / FIREBASE_PRIVATE_KEY are not configured — Firebase Admin cannot verify ID tokens.";
    if (process.env.NODE_ENV === "production") {
      throw new Error(message);
    }
    console.warn(message);
  }

  try {
    if (clientEmail && privateKey) {
      return admin.initializeApp({
        credential: admin.credential.cert({ projectId, clientEmail, privateKey }),
      });
    }
    return admin.initializeApp({ projectId });
  } catch (error) {
    // Duplicate-app registration (hot reload / multiple imports): reuse it.
    const existing = admin.apps[0];
    if (existing) return existing;
    throw error;
  }
}

const adminApp = getFirebaseAdminApp();

export const adminAuth = admin.auth(adminApp);
export const adminDb = admin.firestore(adminApp);
