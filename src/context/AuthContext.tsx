"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { 
  User,
  onIdTokenChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  signOut,
  sendEmailVerification,
  sendPasswordResetEmail,
  updateProfile
} from "firebase/auth";
import { doc, setDoc } from "firebase/firestore";
import { auth, db, googleProvider, githubProvider } from "@/lib/firebase";
import { isTestEmail } from "@/lib/test-email";
import { 
  syncUserProfileWithPostgres,
  restoreArchivedAccountAction,
  startFreshAction,
  fetchUserProfileAndSecurity
} from "@/app/actions/settings-actions";

export interface UserProfile {
  uid: string;
  fullName: string;
  displayName?: string | null;
  username: string;
  email: string;
  avatarUrl?: string; // compatible name
  avatar?: string;    // unified name
  university?: string;
  roleInContriTrack?: string; // compatible name
  role?: string;              // unified name
  githubUsername?: string;
  linkedinUrl?: string;       // compatible name
  linkedin?: string;          // unified name
  userType?: string;          // compatible name
  classification?: string;    // unified name
  createdAt: string;
}

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  /** True when the signed-in account has 2FA enabled but has not completed the OTP challenge yet. */
  twoFactorRequired: boolean;
  /** True when the signed-in account is a platform admin (from the server session). */
  isAdmin: boolean;
  isArchived: boolean;
  archiveEmail: string;
  archiveUserId: string;
  archiveDeletedAt: string | null;
  archiveRecoverableUntil: string | null;
  login: (email: string, password: string) => Promise<void>;
  signUp: (data: { fullName: string; email: string; password: string; university?: string; githubUsername?: string }) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  loginWithGitHub: () => Promise<void>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  resendVerification: () => Promise<void>;
  checkEmailVerifiedStatus: () => Promise<boolean>;
  restoreArchivedAccount: () => Promise<void>;
  startFresh: () => Promise<void>;
  syncProfile: (firebaseUser: User, extraData?: { fullName?: string; displayName?: string; university?: string; githubUsername?: string; avatarUrl?: string; skipPostgresSync?: boolean }) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const profileRef = React.useRef<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [twoFactorRequired, setTwoFactorRequired] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  // Recovery Interstitial States
  const [isArchived, setIsArchived] = useState(false);
  const [archiveEmail, setArchiveEmail] = useState("");
  const [archiveUserId, setArchiveUserId] = useState("");
  const [archiveDeletedAt, setArchiveDeletedAt] = useState<string | null>(null);
  const [archiveRecoverableUntil, setArchiveRecoverableUntil] = useState<string | null>(null);

  // Sync user metadata to Firestore users collection
  const syncProfile = React.useCallback(async (
    firebaseUser: User,
    extraData?: {
      fullName?: string;
      displayName?: string;
      university?: string;
      githubUsername?: string;
      avatarUrl?: string;
      skipPostgresSync?: boolean;
    }
  ) => {
    // Optimistic Client-Side State Update
    const currentProfile = profileRef.current;
    if (extraData && currentProfile) {
      const updatedProfile: UserProfile = {
        ...currentProfile,
        fullName: extraData.fullName !== undefined ? extraData.fullName : currentProfile.fullName,
        displayName: extraData.displayName !== undefined ? extraData.displayName : currentProfile.displayName,
        university: extraData.university !== undefined ? extraData.university : currentProfile.university,
        githubUsername: extraData.githubUsername !== undefined ? extraData.githubUsername : currentProfile.githubUsername,
        avatarUrl: extraData.avatarUrl !== undefined ? extraData.avatarUrl : currentProfile.avatarUrl,
        avatar: extraData.avatarUrl !== undefined ? extraData.avatarUrl : currentProfile.avatar,
      };
      profileRef.current = updatedProfile;
      setProfile(updatedProfile);

      // Perform backend operations in the background
      void (async () => {
        if (!extraData.skipPostgresSync) {
          try {
            await syncUserProfileWithPostgres(firebaseUser.uid, {
              fullName: updatedProfile.fullName,
              displayName: updatedProfile.displayName || undefined,
              email: updatedProfile.email,
              university: updatedProfile.university,
              githubUsername: updatedProfile.githubUsername
            });
          } catch (dbErr) {
            console.error("Background Postgres sync failed:", dbErr);
          }
        }

        try {
          const docRef = doc(db, "users", firebaseUser.uid);
          await setDoc(docRef, updatedProfile, { merge: true });
        } catch (fsErr) {
          console.warn("Background Firestore cache sync failed:", fsErr);
        }
      })();

      return;
    }

    // 1. Fetch profile from PostgreSQL (Source of Truth)
    const dbProfileResult = await fetchUserProfileAndSecurity(firebaseUser.uid);
    let profileData: UserProfile;

    if (dbProfileResult.success && dbProfileResult.profile) {
      const dbProfile = dbProfileResult.profile;

      // PostgreSQL exists. Construct the unified user profile.
      profileData = {
        uid: firebaseUser.uid,
        fullName: extraData?.fullName !== undefined ? extraData.fullName : dbProfile.fullName,
        displayName: extraData?.displayName !== undefined ? extraData.displayName : (dbProfile.displayName || firebaseUser.displayName || ""),
        username: firebaseUser.email?.split("@")[0] || "user",
        email: firebaseUser.email || dbProfile.email || "",
        avatarUrl: extraData?.avatarUrl || dbProfile.avatarUrl || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(dbProfile.fullName || "US")}`,
        avatar: extraData?.avatarUrl || dbProfile.avatarUrl || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(dbProfile.fullName || "US")}`,
        university: extraData?.university !== undefined ? extraData.university : (dbProfile.university || ""),
        roleInContriTrack: dbProfile.roleInContriTrack || "Student",
        role: dbProfile.roleInContriTrack || "Student",
        githubUsername: extraData?.githubUsername !== undefined ? extraData.githubUsername : (dbProfile.githubUsername || ""),
        linkedinUrl: dbProfile.linkedinUrl || "",
        linkedin: dbProfile.linkedinUrl || "",
        userType: dbProfile.userType || "Student",
        classification: dbProfile.userType || "Student",
        createdAt: dbProfile.createdAt instanceof Date ? dbProfile.createdAt.toISOString() : String(dbProfile.createdAt)
      };

      // If extraData is provided (manual settings save), update Postgres as well to keep it 100% in sync
      if (extraData && !extraData.skipPostgresSync) {
        await syncUserProfileWithPostgres(firebaseUser.uid, {
          fullName: profileData.fullName,
          displayName: profileData.displayName || undefined,
          email: profileData.email,
          university: profileData.university,
          githubUsername: profileData.githubUsername
        });
      }

      // Write/Merge into Firestore to align cache with Postgres
      try {
        const docRef = doc(db, "users", firebaseUser.uid);
        await setDoc(docRef, profileData, { merge: true });
      } catch (fsErr) {
        console.warn("Firestore cache merge deferred:", fsErr);
      }

    } else {
      // PostgreSQL profile does NOT exist yet (first signup or onboarding)
      const fallbackName = extraData?.fullName || firebaseUser.displayName || firebaseUser.email?.split("@")[0] || "User";
      const fallbackDisplayName = extraData?.displayName || firebaseUser.displayName || firebaseUser.email?.split("@")[0] || "User";
      profileData = {
        uid: firebaseUser.uid,
        fullName: fallbackName,
        displayName: fallbackDisplayName,
        username: firebaseUser.email?.split("@")[0] || "user",
        email: firebaseUser.email || "",
        avatarUrl: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(fallbackName)}`,
        avatar: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(fallbackName)}`,
        university: extraData?.university || "",
        roleInContriTrack: "Student",
        role: "Student",
        githubUsername: extraData?.githubUsername || "",
        linkedinUrl: "",
        linkedin: "",
        userType: "Student",
        classification: "Student",
        createdAt: new Date().toISOString()
      };

      // Save to Postgres
      try {
        const res = await syncUserProfileWithPostgres(firebaseUser.uid, {
          fullName: profileData.fullName,
          displayName: profileData.displayName || undefined,
          email: profileData.email,
          university: profileData.university,
          githubUsername: profileData.githubUsername
        });

        if (res.success && res.isArchived) {
          setIsArchived(true);
          setArchiveEmail(res.email || "");
          setArchiveUserId(firebaseUser.uid);
          setArchiveDeletedAt(res.deletedAt ? new Date(res.deletedAt).toISOString() : null);
          setArchiveRecoverableUntil(res.recoverableUntil ? new Date(res.recoverableUntil).toISOString() : null);
          profileRef.current = null;
          setProfile(null);
          return;
        }
      } catch (dbErr) {
        console.error("Supabase Postgres profile sync deferred:", dbErr);
      }

      // Save to Firestore
      try {
        const docRef = doc(db, "users", firebaseUser.uid);
        await setDoc(docRef, profileData);
      } catch (fsErr) {
        console.warn("Firestore user document write deferred:", fsErr);
      }
    }

    profileRef.current = profileData;
    setProfile(profileData);
  }, []);

  const signingUpRef = React.useRef(false);

  const syncSessionCookie = React.useCallback(async (firebaseUser: User | null) => {
    try {
      if (firebaseUser) {
        const idToken = await firebaseUser.getIdToken();
        const res = await fetch("/api/auth/session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ idToken }),
          signal: AbortSignal.timeout(10000),
        });
        const data = (await res.json().catch(() => null)) as { requiresTwoFactor?: boolean; isAdmin?: boolean } | null;
        // The server withholds the session cookie until the OTP challenge passes.
        setTwoFactorRequired(Boolean(data?.requiresTwoFactor));
        setIsAdmin(Boolean(data?.isAdmin));
      } else {
        setTwoFactorRequired(false);
        setIsAdmin(false);
        await fetch("/api/auth/session", {
          method: "DELETE",
          signal: AbortSignal.timeout(10000),
        });
      }
    } catch (err) {
      console.warn("Session cookie synchronization deferred:", err);
    }
  }, []);

  // Listen to Authentication session & token refresh changes
  useEffect(() => {
    const unsubscribe = onIdTokenChanged(auth, async (firebaseUser) => {
      await syncSessionCookie(firebaseUser);
      setUser(firebaseUser);
      setLoading(false);

      if (firebaseUser) {
        if (!signingUpRef.current) {
          void syncProfile(firebaseUser).catch((err) => {
            console.warn("Background profile sync notice:", err);
          });
        }
      } else {
        profileRef.current = null;
        setProfile(null);
      }
    });

    return unsubscribe;
  }, [syncProfile, syncSessionCookie]);

  // Standard email login flow
  const login = async (email: string, password: string) => {
    setLoading(true);
    try {
      const cred = await signInWithEmailAndPassword(auth, email, password);
      await syncSessionCookie(cred.user);
      void syncProfile(cred.user).catch((err) => {
        console.warn("Background profile sync notice:", err);
      });
    } finally {
      setLoading(false);
    }
  };

  // Standard email signup flow
  const signUp = async (data: { fullName: string; email: string; password: string; university?: string; githubUsername?: string }) => {
    setLoading(true);
    signingUpRef.current = true;
    try {
      const cred = await createUserWithEmailAndPassword(auth, data.email, data.password);
      
      // Update Auth Display Name
      await updateProfile(cred.user, { displayName: data.fullName });
      await syncSessionCookie(cred.user);

      // Sync PostgreSQL + Firestore profile
      void syncProfile(cred.user, {
        fullName: data.fullName,
        university: data.university,
        githubUsername: data.githubUsername
      }).catch((err) => {
        console.warn("Background profile sync notice:", err);
      });

      // Send Verification Link (strictly live) — skipped for test emails
      if (!isTestEmail(data.email)) {
        try {
          await sendEmailVerification(cred.user);
        } catch (emailErr) {
          console.warn("Email verification link dispatch deferred:", emailErr);
        }
      }
    } finally {
      signingUpRef.current = false;
      setLoading(false);
    }
  };

  // Google OAuth triggers
  const loginWithGoogle = async () => {
    setLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      await syncSessionCookie(cred.user);
      void syncProfile(cred.user).catch((err) => {
        console.warn("Background profile sync notice:", err);
      });
    } finally {
      setLoading(false);
    }
  };

  // GitHub OAuth triggers
  const loginWithGitHub = async () => {
    setLoading(true);
    try {
      const cred = await signInWithPopup(auth, githubProvider);
      await syncSessionCookie(cred.user);
      
      // Attempt to extract GitHub Username from provider details
      const githubUsername = cred.user.photoURL?.includes("githubusercontent.com")
        ? cred.user.photoURL.split("/u/")[1]?.split("?")[0] || ""
        : "";

      void syncProfile(cred.user, { githubUsername }).catch((err) => {
        console.warn("Background profile sync notice:", err);
      });
    } finally {
      setLoading(false);
    }
  };

  // Logout trigger
  const logout = async () => {
    setLoading(true);
    try {
      await signOut(auth);
      await syncSessionCookie(null);
      setUser(null);
      profileRef.current = null;
      setProfile(null);
      setIsArchived(false);
      setArchiveEmail("");
      setArchiveUserId("");
      setArchiveDeletedAt(null);
      setArchiveRecoverableUntil(null);
    } finally {
      setLoading(false);
    }
  };

  // Reset password instructions
  const resetPassword = async (email: string) => {
    await sendPasswordResetEmail(auth, email);
  };

  // Resend Verification Email
  const resendVerification = async () => {
    if (auth.currentUser) {
      await sendEmailVerification(auth.currentUser);
    }
  };

  // Verify if active email has been confirmed
  const checkEmailVerifiedStatus = async (): Promise<boolean> => {
    if (auth.currentUser) {
      await auth.currentUser.reload();
      setUser(auth.currentUser);
      return auth.currentUser.emailVerified;
    }
    return false;
  };

  // Action: Restore previous account
  const restoreArchivedAccount = async () => {
    if (!archiveUserId || !archiveEmail) return;
    setLoading(true);
    try {
      const res = await restoreArchivedAccountAction(archiveUserId, archiveEmail);
      if (res.success) {
        setIsArchived(false);
        setArchiveEmail("");
        setArchiveUserId("");
        setArchiveDeletedAt(null);
        setArchiveRecoverableUntil(null);
        if (auth.currentUser) {
          await syncProfile(auth.currentUser);
        }
      } else {
        alert(res.error || "Failed to restore account");
      }
    } finally {
      setLoading(false);
    }
  };

  // Action: Permanently erase and start fresh
  const startFresh = async () => {
    if (!archiveEmail) return;
    setLoading(true);
    try {
      const res = await startFreshAction(archiveEmail);
      if (res.success) {
        setIsArchived(false);
        setArchiveEmail("");
        setArchiveUserId("");
        setArchiveDeletedAt(null);
        setArchiveRecoverableUntil(null);
        if (auth.currentUser) {
          await syncProfile(auth.currentUser);
        }
      } else {
        alert(res.error || "Failed to start fresh");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        twoFactorRequired,
        isAdmin,
        isArchived,
        archiveEmail,
        archiveUserId,
        archiveDeletedAt,
        archiveRecoverableUntil,
        login,
        signUp,
        loginWithGoogle,
        loginWithGitHub,
        logout,
        resetPassword,
        resendVerification,
        checkEmailVerifiedStatus,
        restoreArchivedAccount,
        startFresh,
        syncProfile
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be consumed inside an AuthProvider");
  }
  return context;
}
